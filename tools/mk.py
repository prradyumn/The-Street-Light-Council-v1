"""Shared Blender helpers for the game's hard-surface props (crane, magnet, bench).

Units cm, glTF axes (y up). Each slot() call joins the parts made since the last call into one named object
whose origin is the glTF origin. bake_and_export() bakes ambient occlusion and writes a MASK vertex colour:
  R = ambient occlusion, G = convex edges (paint wear), B = cavities (grime), A = 1
The game's wear shader reads those masks, so props get chipped edges and dirty creases with no textures.
"""
import math
import os

import bpy  # must come before bmesh with the pip build
import bmesh
from mathutils import Vector

MATS = {}
PARTS = []


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    PARTS.clear()


def B(x, y, z):
    return Vector((x, -z, y))


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def material(name, hexc, metal=0.0, rough=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*srgb(hexc), 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    MATS[name] = m


def _finish(o, mat, bevel=0.0, seg=1, angle=30):
    o.data.materials.append(MATS[mat])
    if bevel > 0:
        mod = o.modifiers.new('bev', 'BEVEL')
        mod.width = bevel
        mod.segments = seg
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(angle)
        mod.harden_normals = False
    PARTS.append(o)
    return o


def box(c, s, mat, bevel=0.0, seg=1, rx=0.0, ry=0.0, rz=0.0):
    """c centre, s size (x, y, z), rotations in degrees about glTF axes."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=B(*c))
    o = bpy.context.active_object
    o.scale = (s[0], s[2], s[1])
    o.rotation_euler = (math.radians(rx), math.radians(-rz), math.radians(ry))
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return _finish(o, mat, bevel, seg)


def cyl(c, r, length, axis, mat, verts=24, bevel=0.0, seg=1, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=length, location=B(*c))
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=length, location=B(*c))
    o = bpy.context.active_object
    if axis == 'x':
        o.rotation_euler = (0, math.radians(90), 0)
    elif axis == 'z':
        o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return _finish(o, mat, bevel, seg)


def tube(c, r_out, r_in, length, axis, mat, verts=32, bevel=0.0):
    """A hollow cylinder (ring) along an axis."""
    bm = bmesh.new()
    h = length / 2
    rings = []
    for (r, y) in ((r_out, -h), (r_out, h), (r_in, h), (r_in, -h)):
        rings.append([bm.verts.new((math.cos(i / verts * math.tau) * r, math.sin(i / verts * math.tau) * r, y)) for i in range(verts)])
    for k in range(4):
        a, b2 = rings[k], rings[(k + 1) % 4]
        for i in range(verts):
            j = (i + 1) % verts
            bm.faces.new((a[i], a[j], b2[j], b2[i]))
    me = bpy.data.meshes.new('tube')
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('tube', me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.location = B(*c)
    if axis == 'x':
        o.rotation_euler = (0, math.radians(90), 0)
    elif axis == 'y':
        o.rotation_euler = (0, 0, 0)
    elif axis == 'z':
        o.rotation_euler = (math.radians(90), 0, 0)
    # mesh above was built along blender z = glTF y
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    me.update()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    return _finish(o, mat, bevel)


def rod(a, b, r, mat, verts=8):
    va, vb = B(*a), B(*b)
    d = vb - va
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(va + vb) / 2)
    o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return _finish(o, mat)


def torus(c, R, r, axis, mat, maj=32, mnr=8, rot=0.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=maj, minor_segments=mnr, location=B(*c))
    o = bpy.context.active_object
    if axis == 'x':
        o.rotation_euler = (math.radians(rot), math.radians(90), 0)
    elif axis == 'z':
        o.rotation_euler = (math.radians(90), math.radians(rot), 0)
    elif axis == 'y':
        o.rotation_euler = (0, 0, math.radians(rot))
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return _finish(o, mat)


def link(c, axis_dir, mat, length=9.0, width=5.4, wire=1.1, turn=0.0):
    """One oval chain link centred at c, long axis along axis_dir (glTF vector), rotated `turn` degrees about it."""
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=False, radius=1, segments=24)
    me = bpy.data.meshes.new('link')
    # build as a torus-like sweep: stadium path
    pts = []
    straight = max(0.0, length - width)
    rr = width / 2 - wire
    for i in range(24):
        t = i / 24 * math.tau
        x = math.cos(t) * rr
        y = math.sin(t) * rr + (straight / 2 if math.sin(t) >= 0 else -straight / 2)
        pts.append((x, y))
    bm.free()
    bm = bmesh.new()
    rings = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        nx, ny = pts[(i + 1) % n][0] - pts[i - 1][0], pts[(i + 1) % n][1] - pts[i - 1][1]
        L = math.hypot(nx, ny) or 1
        tx, ty = nx / L, ny / L
        px, py = ty, -tx                     # outward-ish normal in the plane
        ring = []
        for k in range(6):
            a = k / 6 * math.tau
            ring.append(bm.verts.new((x + (px * math.cos(a)) * wire, y + (py * math.cos(a)) * wire, math.sin(a) * wire)))
        rings.append(ring)
    for i in range(n):
        a, b2 = rings[i], rings[(i + 1) % n]
        for k in range(6):
            bm.faces.new((a[k], a[(k + 1) % 6], b2[(k + 1) % 6], b2[k]))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('link', me)
    bpy.context.collection.objects.link(o)
    d = B(*axis_dir).normalized()
    q = d.to_track_quat('Y', 'Z')
    o.rotation_mode = 'QUATERNION'
    from mathutils import Quaternion
    o.rotation_quaternion = q @ Quaternion((0, 1, 0), math.radians(turn))
    o.location = B(*c)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return _finish(o, mat)


def chain(a, b, mat, link_len=9.0, width=5.4, wire=1.1):
    va, vb = Vector(a), Vector(b)
    d = vb - va
    n = max(1, int(d.length / (link_len - 2 * wire)))
    for i in range(n):
        c = va + d * ((i + 0.5) / n)
        link(tuple(c), tuple(d), mat, link_len, width, wire, turn=90 * (i % 2))


def bolt_ring(c, R, n, axis, mat, r=1.6, h=1.6, phase=0.0):
    for i in range(n):
        a = i / n * math.tau + phase
        if axis == 'y':
            p = (c[0] + math.cos(a) * R, c[1], c[2] + math.sin(a) * R)
        elif axis == 'x':
            p = (c[0], c[1] + math.cos(a) * R, c[2] + math.sin(a) * R)
        else:
            p = (c[0] + math.cos(a) * R, c[1] + math.sin(a) * R, c[2])
        cyl(p, r, h, axis, mat, verts=6, bevel=0.25)


def slot(name, smooth=40):
    global PARTS
    for o in PARTS:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action='DESELECT')
    for o in PARTS:
        o.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0]
    if len(PARTS) > 1:
        bpy.ops.object.join()
    o = bpy.context.active_object
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    o.name = name
    o.data.name = name
    bpy.ops.object.shade_auto_smooth(angle=math.radians(smooth))
    PARTS.clear()
    return o


def _masks(o):
    """MASK per face corner = (AO, edge wear, crease grime, 1).
    Edge wear lives only on thin bevel faces that turn a convex corner onto a larger face, so big flat panels
    never smear; grime fades out of concave creases on smallish faces. AO comes from the Cycles bake."""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()

    def ss(a, b, x):
        t = max(0.0, min(1.0, (x - a) / (b - a)))
        return t * t * (3 - 2 * t)

    area = [f.calc_area() for f in bm.faces]
    inr = [2 * area[f.index] / max(1e-6, f.calc_perimeter()) for f in bm.faces]
    ao = me.color_attributes.get('AO')
    mask = me.color_attributes.get('MASK') or me.color_attributes.new('MASK', 'BYTE_COLOR', 'CORNER')
    for f in bm.faces:
        edge, crease = 0.0, {}
        for e in f.edges:
            if len(e.link_faces) != 2:
                continue
            g = e.link_faces[0] if e.link_faces[1] is f else e.link_faces[1]
            ang = e.calc_face_angle_signed(0.0)
            if ang > 0.3 and inr[f.index] < 1.2 and area[g.index] > 3 * area[f.index]:
                edge = max(edge, ss(0.3, 0.9, ang))
            if ang < -0.3 and inr[f.index] < 4.0:
                for v in e.verts:
                    crease[v.index] = max(crease.get(v.index, 0.0), ss(0.3, 0.9, -ang))
        for k, loop in enumerate(f.loops):
            li = me.polygons[f.index].loop_start + k
            a = ao.data[li].color[0] if ao else 1.0
            mask.data[li].color = (a, edge, crease.get(loop.vert.index, 0.0), 1.0)
    bm.free()
    if ao:
        me.color_attributes.remove(ao)
    me.color_attributes.active_color = me.color_attributes['MASK']
    idx = list(me.color_attributes).index(me.color_attributes['MASK'])
    me.color_attributes.active_color_index = idx
    me.color_attributes.render_color_index = idx


def bake_and_export(out, samples=24, bake=True):
    scene = bpy.context.scene
    objs = [o for o in bpy.data.objects if o.type == 'MESH']
    print('slots', len(objs), 'tris', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs), flush=True)
    if bake:
        scene.render.engine = 'CYCLES'
        scene.cycles.device = 'CPU'
        scene.cycles.samples = samples
        scene.world = bpy.data.worlds.new('w')
        for o in objs:
            for other in objs:
                other.hide_render = other is not o
            if not o.data.color_attributes.get('AO'):
                o.data.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER')
            o.data.color_attributes.active_color = o.data.color_attributes['AO']
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        for o in objs:
            o.hide_render = False
    for o in objs:
        _masks(o)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(out), export_format='GLB', use_selection=False,
        export_apply=True, export_texcoords=False, export_normals=True,
        export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_yup=True, export_materials='EXPORT')
    print('wrote', os.path.abspath(out), os.path.getsize(out), flush=True)
