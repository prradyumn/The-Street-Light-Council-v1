"""The lane: a winter village lane in metres. Game axes: x across, y up, z toward the camera (lane runs to -z).
   python3 tools/lane_build.py  ->  raw/lane.blend   (then tools/lane_bake.py)"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector
random.seed(7)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)

def B(x, y, z): return Vector((x, -z, y))
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return (*[v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in c], 1)

# ------------------------------------------------------------------ materials (albedo only; light is baked apart)
M = {}
class N:
    def __init__(s, name, kind, rough=.85):
        m = bpy.data.materials.new(name); m.use_nodes = True; m['kind'] = kind
        s.m, s.nt = m, m.node_tree; s.p = s.nt.nodes['Principled BSDF']; s.p.inputs['Roughness'].default_value = rough
        s.pos = s.new('ShaderNodeNewGeometry').outputs['Position']; M[name] = m
    def new(s, t, **k):
        n = s.nt.nodes.new(t)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def link(s, a, b): s.nt.links.new(a, b)
    def scale(s, v, sc):
        n = s.new('ShaderNodeVectorMath', operation='MULTIPLY'); s.link(v, n.inputs[0]); n.inputs[1].default_value = sc; return n.outputs[0]
    def noise(s, sc, detail=6, vec=None, rough=.6):
        n = s.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        s.link(vec or s.pos, n.inputs['Vector']); return n.outputs['Fac']
    def ramp(s, f, a, b, lo=0., hi=1.):
        n = s.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.link(f, n.inputs[0])
        n.inputs[1].default_value = a; n.inputs[2].default_value = b; n.inputs[3].default_value = lo; n.inputs[4].default_value = hi; return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        if hasattr(f, 'links') or not isinstance(f, (int, float)): s.link(f, n.inputs[0])
        else: n.inputs[0].default_value = f
        for i, v in ((6, a), (7, b)):
            if isinstance(v, str): n.inputs[i].default_value = srgb(v)
            else: s.link(v, n.inputs[i])
        return n.outputs[2]
    def math(s, op, a, b):
        n = s.new('ShaderNodeMath', operation=op)
        for i, v in ((0, a), (1, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: s.link(v, n.inputs[i])
        return n.outputs[0]
    def sep(s):
        n = s.new('ShaderNodeSeparateXYZ'); s.link(s.pos, n.inputs[0]); return n.outputs
    def bricks(s, wall, c1, c2, mortar, w=.23, hh=.075, off=.5):
        o = s.sep(); cb = s.new('ShaderNodeCombineXYZ')
        if wall: s.link(s.math('ADD', o[0], o[1]), cb.inputs[0]); s.link(o[2], cb.inputs[1])
        else: s.link(o[0], cb.inputs[0]); s.link(o[1], cb.inputs[1])
        wob = s.new('ShaderNodeTexNoise'); wob.inputs['Scale'].default_value = 9; s.link(cb.outputs[0], wob.inputs['Vector'])
        v = s.new('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); s.link(wob.outputs['Color'], v.inputs[0]); v.inputs[1].default_value = (.012,)*3; s.link(cb.outputs[0], v.inputs[2])
        b = s.new('ShaderNodeTexBrick', offset=off); s.link(v.outputs[0], b.inputs['Vector'])
        b.inputs['Color1'].default_value = srgb(c1); b.inputs['Color2'].default_value = srgb(c2); b.inputs['Mortar'].default_value = srgb(mortar)
        b.inputs['Scale'].default_value = 1; b.inputs['Mortar Size'].default_value = .008; b.inputs['Mortar Smooth'].default_value = .4
        b.inputs['Brick Width'].default_value = w; b.inputs['Row Height'].default_value = hh; return b.outputs['Color'], b.outputs['Fac']
    def out(s, c): s.link(c, s.p.inputs['Base Color'])

def flat(name, h, kind=1, h2=None, sc=3, rough=.85):
    n = N(name, kind, rough); n.out(n.mix(n.ramp(n.noise(sc), .35, .68), h, h2 or h)); return name

def plaster(name, a, b, bare=.62, damp='#4d463c'):
    """Lime wash over brick: blotches, rising damp, streaks under the parapet, fallen patches showing brick."""
    n = N(name, 1); o = n.sep()
    c = n.mix(n.ramp(n.noise(1.3), .3, .7), a, b)
    c = n.mix(n.ramp(n.noise(14, 4), .45, .8, 0, .35), c, '#ffffff', 'MULTIPLY')
    st = n.noise(1, 5, n.scale(n.pos, (7, 7, .35)))
    c = n.mix(n.ramp(st, .52, .75, 0, .55), c, damp)
    h = n.math('ADD', o[2], n.math('MULTIPLY', n.noise(2.2), -1.5))
    c = n.mix(n.ramp(h, .15, -.75, 0, .85), c, damp)
    br, _ = n.bricks(True, '#8d4a33', '#a9623f', '#7a6a58')
    f = n.math('ADD', n.noise(.9, 7), n.ramp(o[2], 1.6, 0, 0, .12))
    c = n.mix(n.ramp(f, bare-.012, bare-.004, 0, .8), c, '#c9bfae')
    c = n.mix(n.ramp(f, bare, bare+.008), c, br); n.out(c); return name

def brickwall(name, c1='#8a4630', c2='#a55c3c'):
    n = N(name, 1); br, _ = n.bricks(True, c1, c2, '#8b7d6b')
    c = n.mix(n.ramp(n.noise(1.4), .4, .75, 0, .5), br, '#4b3a30'); n.out(n.mix(n.ramp(n.noise(5), .5, .8, 0, .35), c, '#c8b8a0')); return name

def lane_mat():
    n = N('lane', 2); o = n.sep(); br, _ = n.bricks(False, '#8f5a45', '#a87259', '#5d5145', .22, .11)
    c = n.mix(n.ramp(n.noise(.8, 7), .42, .7, 0, .85), br, '#75675a')
    c = n.mix(n.ramp(n.noise(6, 5), .5, .75, 0, .5), c, '#4a4038')
    ax = n.new('ShaderNodeMath', operation='ABSOLUTE'); n.link(o[0], ax.inputs[0])
    e = n.math('ADD', ax.outputs[0], n.math('MULTIPLY', n.noise(1.7, 6), .9))
    n.out(n.mix(n.ramp(e, 1.85, 2.3), c, '#7a6a57')); return 'lane'

def wood(name, a, b, chip='#6b4a30'):
    n = N(name, 3, .6); g = n.noise(1, 6, n.scale(n.pos, (38, 38, 2)))
    c = n.mix(n.ramp(g, .35, .7), a, b); n.out(n.mix(n.ramp(n.noise(8, 8), .62, .66), c, chip)); return name

plaster('wash_cream', '#d8c7a2', '#c4ac80', .63); plaster('wash_blue', '#7fa3b5', '#5f8aa3', .61); plaster('wash_green', '#93ad8c', '#7a9875', .62)
plaster('wash_ochre', '#c99a55', '#b2803f', .60); plaster('wash_white', '#dcd8cc', '#c2bcab', .64); plaster('room', '#cfd6cf', '#bcc6bd', .9, '#a9aa9c')
brickwall('brick'); lane_mat()
flat('mud', '#76644f', 2, '#5b4c3c', 1.2); flat('conc', '#8b877f', 2, '#66625b', 2.5); flat('conc_dk', '#4c4a46', 2, '#34322f', 3)
flat('drain', '#23241f', 2, '#15160f', 3); flat('field', '#5f6b35', 2, '#7e7a3c', .6)
wood('door_blue', '#2f6f8f', '#27607c'); wood('door_green', '#3c7a55', '#2f6546'); wood('door_red', '#8e3b2b', '#742f22'); wood('timber', '#7a5434', '#54371f', '#3b2616')
flat('shutter', '#7d8b8f', 3, '#5e6b6f', 4); flat('iron', '#39342f', 3, '#54402e', 9); flat('tank', '#17181a', 3, '#232427', 3); flat('tin', '#8d9294', 3, '#6d5a49', 1.6)
flat('leaf', '#3f5524', 0, '#5d6a30', 5); flat('bark', '#5a4837', 2, '#3a2f25', 6); flat('straw', '#b89b56', 2, '#94793e', 14); flat('clay', '#a4583a', 1, '#7f4029', 6)
flat('cloth_a', '#b0372c', 3, '#92291f', 5); flat('cloth_b', '#d9a63a', 3, '#c08f2b', 5); flat('cloth_c', '#e6e1d4', 3, '#cdc6b5', 5); flat('cloth_d', '#3a5a8c', 3, '#2d4870', 5)
flat('steel', '#9aa0a3', 3, '#7b8184', 5); flat('dung', '#5d4a33', 2, '#47371f', 9); flat('sign', '#27517a', 3, '#1f4263', 4); flat('bed', '#b8574a', 3, '#a34a3f', 4); flat('net', '#efe9dc', 3)

# ------------------------------------------------------------------ geometry
OB = []
def fin(o, mat, dens=1., bevel=0., smooth=False, seg=1):
    o.data.materials.clear(); o.data.materials.append(M[mat] if mat in M else GL[mat])
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b')
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    a = o.data.attributes.new('dens', 'FLOAT', 'FACE'); a.data.foreach_set('value', [dens]*len(o.data.polygons)); OB.append(o); return o
def box(c, s, mat, dens=1., bevel=0., rx=0, ry=0, rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=B(*c)); o = bpy.context.active_object
    o.scale = (s[0], s[2], s[1]); o.rotation_euler = (math.radians(rx), math.radians(-rz), math.radians(ry))
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); return fin(o, mat, dens, bevel)
def cyl(a, b, r, mat, dens=1., v=12, r2=None):
    va, vb = B(*a), B(*b); d = vb-va
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(va+vb)/2); o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); o = fin(o, mat, dens)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def lathe(c, prof, mat, dens=1., v=20):
    bm = bmesh.new(); rings = []
    for r, y in prof: rings.append([bm.verts.new((math.cos(i/v*math.tau)*r, math.sin(i/v*math.tau)*r, y)) for i in range(v)])
    for a, b in zip(rings, rings[1:]):
        for i in range(v): bm.faces.new((a[i], a[(i+1) % v], b[(i+1) % v], b[i]))
    me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); o.location = B(*c)
    return fin(o, mat, dens, smooth=True)
def quads(vs, fs, mat, dens=1., smooth=False):
    me = bpy.data.meshes.new('q'); me.from_pydata([B(*v) for v in vs], [], fs); me.update(); o = bpy.data.objects.new('q', me); bpy.context.collection.objects.link(o); return fin(o, mat, dens, smooth=smooth)
def grid(x0, x1, z0, z1, nx, nz, hf, mat, dens=1.):
    vs = [(x0+(x1-x0)*i/nx, hf(x0+(x1-x0)*i/nx, z0+(z1-z0)*j/nz), z0+(z1-z0)*j/nz) for j in range(nz+1) for i in range(nx+1)]
    fs = [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)]
    if z1 < z0: fs = [f[::1] for f in fs]
    else: fs = [f[::-1] for f in fs]
    return quads(vs, fs, mat, dens, True)

GL = {}
def glowmat(name, h):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = srgb(h)
    p.inputs['Emission Color'].default_value = (1, 1, 1, 1); p.inputs['Emission Strength'].default_value = 0; GL[name] = m
glowmat('glow_win', '#ffb35c'); glowmat('glow_bulb', '#ffd9a0')

def wall(side, x, z0, z1, y0, y1, mat, holes=(), dep=.22, dens=1., facing=None):
    """A wall in the plane x=const facing the lane, with real openings and reveals. side=+1 faces +x, -1 faces -x."""
    zs = sorted({z0, z1, *[h[0] for h in holes], *[h[1] for h in holes]}); ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
    vs, fs = [], []
    def q(a, b, c, d):
        n = len(vs); vs.extend([a, b, c, d]); fs.append((n, n+1, n+2, n+3))
    for za, zb in zip(zs, zs[1:]):
        for ya, yb in zip(ys, ys[1:]):
            if any(h[0] <= za and zb <= h[1] and h[2] <= ya and yb <= h[3] for h in holes): continue
            p = [(x, ya, za), (x, ya, zb), (x, yb, zb), (x, yb, za)]
            q(*(p if side < 0 else p[::-1]))
    xi = x - side*dep
    for a, b, c, d in holes:
        for p in ([(x, c, a), (xi, c, a), (xi, d, a), (x, d, a)], [(x, c, b), (x, d, b), (xi, d, b), (xi, c, b)], [(x, c, a), (x, c, b), (xi, c, b), (xi, c, a)], [(x, d, a), (xi, d, a), (xi, d, b), (x, d, b)]):
            q(*(p if side < 0 else p[::-1]))
    o = quads(vs, fs, mat, dens); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(o.data); bm.free(); return o

def window(side, x, zc, yc, w, hgt, shut='door_blue', lit=True, grille=True, sill=True):
    xi = x - side*.17; t = .05
    for s in (-1, 1): box((xi, yc, zc+s*(w/2-t/2)), (.07, hgt, t), shut)
    for s in (-1, 1): box((xi, yc+s*(hgt/2-t/2), zc), (.07, t, w), shut)
    box((xi, yc, zc), (.05, hgt, .035), shut)
    if grille:
        for i in range(1, 9): z = zc-w/2+w*i/9; cyl((x-side*.05, yc-hgt/2, z), (x-side*.05, yc+hgt/2, z), .008, 'iron', .6, 6)
        for f in (-.2, .2): box((x-side*.05, yc+f*hgt, zc), (.012, .02, w), 'iron', .6)
    if sill:
        box((x+side*.05, yc-hgt/2-.04, zc), (.2, .07, w+.24), 'conc', 1, .01); box((x+side*.16, yc+hgt/2+.12, zc), (.5, .06, w+.4), 'conc', 1, .01)
    if not lit: box((x-side*.26, yc, zc), (.04, hgt+.1, w+.1), 'conc_dk', .3)
    if lit: quads([(xi-side*.02, yc-hgt/2, zc-w/2), (xi-side*.02, yc-hgt/2, zc+w/2), (xi-side*.02, yc+hgt/2, zc+w/2), (xi-side*.02, yc+hgt/2, zc-w/2)], [(0, 1, 2, 3) if side < 0 else (3, 2, 1, 0)], 'glow_win')
def door(side, x, zc, w, hgt, mat, ajar=0, y=.18):
    xi = x - side*.12
    box((x-side*.26, y+hgt/2, zc), (.04, hgt+.1, w+.1), 'conc_dk', .3)
    for s in (-1, 1): box((xi, y+hgt/2, zc+s*(w/2-.04)), (.12, hgt, .08), 'timber', 1, .008)
    box((xi, y+hgt-.04, zc), (.12, .08, w), 'timber', 1, .008)
    for s in (-1, 1):
        lz = zc+s*w/4; box((xi-side*.02, y+hgt/2-.04, lz), (.045, hgt-.1, w/2-.06), mat, 1.2, .006)
        for (cy, ph) in ((.28, .36), (.72, .38)): box((xi+side*.012, y+hgt*cy, lz), (.03, hgt*ph, w/2-.2), mat, 1.2, .02)
        cyl((xi+side*.02, y+hgt*.5, lz-s*w*.17), (xi+side*.07, y+hgt*.5, lz-s*w*.17), .022, 'steel', .8, 10)
    for i in range(2): box((x+side*(.16+.24*(1-i)), y*(.25+.5*i), zc), (.32+.0*i, y*.5, w+.5-.15*i), 'conc', 1, .012)

def house(side, x, z0, z1, hgt, mat, holes, floors=1, back=6., parapet=.75):
    wall(side, x, z0, z1, 0, hgt+parapet, mat, holes)
    xb = x-side*back; s = side
    for z, flip in ((z1, 1), (z0, -1)):
        f = (0, 1, 2, 3) if (s*flip > 0) else (3, 2, 1, 0)
        quads([(xb, 0, z), (x, 0, z), (x, hgt+parapet, z), (xb, hgt+parapet, z)], [f], mat, .7)
    quads([(xb, hgt, z0), (xb, hgt, z1), (x, hgt, z1), (x, hgt, z0)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], 'conc', .35)
    quads([(xb, 0, z0), (xb, 0, z1), (xb, hgt+parapet, z1), (xb, hgt+parapet, z0)], [(0, 1, 2, 3)], mat, .1)
    quads([(x-side*.16, hgt, z0), (x-side*.16, hgt, z1), (x-side*.16, hgt+parapet, z1), (x-side*.16, hgt+parapet, z0)], [(3, 2, 1, 0) if s < 0 else (0, 1, 2, 3)], mat, .4)
    box((x-side*.08, hgt+parapet+.03, (z0+z1)/2), (.26, .07, abs(z1-z0)+.06), 'conc', .8, .012)
    box((x+side*.03, hgt-.02, (z0+z1)/2), (.1, .12, abs(z1-z0)), 'conc', .8, .012)
    box((x+side*.035, .2, (z0+z1)/2), (.09, .4, abs(z1-z0)), 'conc_dk', .8, .02)

L, R = -2.35, 2.35
gh = lambda x, z: .035*math.cos(min(1, abs(x)/2.0)*math.pi/2) + .012*math.sin(z*1.7+x*2)*math.sin(x*3.1)
grid(-1.98, 1.98, 5, -30, 14, 60, gh, 'lane', 1.5)
for s in (-1, 1):
    # open drain with a lip, a few slabs over it
    x = s*2.0; quads([(x, .02, 5), (x, .02, -30), (x, -.16, -30), (x, -.16, 5)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], 'conc_dk', .5)
    quads([(x, -.16, 5), (x, -.16, -30), (x+s*.24, -.16, -30), (x+s*.24, -.16, 5)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'drain', .5)
    quads([(x+s*.24, -.16, 5), (x+s*.24, -.16, -30), (x+s*.24, .05, -30), (x+s*.24, .05, 5)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'conc_dk', .5)
    quads([(x+s*.24, .05, 5), (x+s*.24, .05, -30), (x+s*4, .05, -30), (x+s*4, .05, 5)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'mud', .5)
    for z in range(4, -29, -3): box((x+s*.12, .03, z+random.uniform(-.8, .8)), (.36, .05, random.uniform(.5, .9)), 'conc', 1, .012, ry=random.uniform(-3, 3))

# LEFT: Sushila-ji (cream, blue door) / the Vermas (two storeys, bedroom facing the lamp) / Farida (green)
house(1, L, -6.2, 5, 3.1, 'wash_cream', [(-4.1, -3.0, .18, 2.3), (-1.6, -.5, 1.15, 2.25), (1.4, 2.5, 1.15, 2.25)])
door(1, L, -3.55, 1.1, 2.12, 'door_blue'); window(1, L, -1.05, 1.7, 1.1, 1.1); window(1, L, 1.95, 1.7, 1.1, 1.1, lit=False)
BW = (-10.75, -9.25, 3.75, 5.05)   # the bedroom window: z0, z1, y0, y1
house(1, L, -13.6, -6.35, 6.0, 'wash_blue', [(-8.5, -7.3, .18, 2.35), (-11.9, -10.7, 1.1, 2.3), BW, (-8.3, -7.3, 3.85, 4.95)], back=5)
door(1, L, -7.9, 1.2, 2.17, 'door_red'); window(1, L, -11.3, 1.7, 1.2, 1.2, 'door_red'); window(1, L, -7.8, 4.4, 1.0, 1.1, 'door_red')
box((L+.32, 3.18, -10), (.72, .12, 5.0), 'conc', 1, .02)       # balcony lip under the bedroom window
for i in range(24): z = -12.4+i*.21; cyl((L+.64, 3.24, z), (L+.64, 3.62, z), .01, 'iron', .5, 6)
box((L+.64, 3.63, -10), (.04, .035, 4.9), 'iron', .8, .006)
house(1, L, -21, -13.75, 3.2, 'wash_green', [(-16.2, -15.1, .18, 2.3), (-18.7, -17.6, 1.1, 2.2)])
door(1, L, -15.65, 1.1, 2.12, 'door_green'); window(1, L, -18.15, 1.65, 1.1, 1.1, 'door_green')
house(1, L-.3, -30, -21.4, 2.8, 'brick', [(-25.5, -24.5, .18, 2.2)], parapet=.5); door(1, L-.3, -25, 1.0, 2.0, 'timber')
# RIGHT: Kamal's shop / neem tree yard with the pole / ochre house / white house
house(-1, R, -5.4, 5, 3.2, 'wash_ochre', [(-4.4, -1.6, .35, 2.5), (.6, 1.7, 1.1, 2.2)]); window(-1, R, 1.15, 1.65, 1.1, 1.1, 'timber', lit=False)
xi = R+.5                                               # shop interior: half-raised shutter, shelves, bulb
quads([(xi+1.2, .35, -4.4), (xi+1.2, .35, -1.6), (xi+1.2, 2.5, -1.6), (xi+1.2, 2.5, -4.4)], [(0, 1, 2, 3)], 'wash_white', 1)
quads([(R, .35, -4.4), (xi+1.2, .35, -4.4), (xi+1.2, .35, -1.6), (R, .35, -1.6)], [(0, 1, 2, 3)], 'conc', .8)
for z, f in ((-4.4, (0, 1, 2, 3)), (-1.6, (3, 2, 1, 0))): quads([(R+.2, .35, z), (xi+1.2, .35, z), (xi+1.2, 2.5, z), (R+.2, 2.5, z)], [f[::-1]], 'wash_white', .8)
quads([(R+.2, 2.5, -4.4), (R+.2, 2.5, -1.6), (xi+1.2, 2.5, -1.6), (xi+1.2, 2.5, -4.4)], [(3, 2, 1, 0)], 'wash_white', .5)
for k, y in enumerate((.95, 1.4, 1.85)):
    box((xi+1.05, y, -3), (.3, .03, 2.7), 'timber')
    for i in range(17):
        w = random.uniform(.08, .13); z = -4.2+i*.15; hh = random.uniform(.14, .3); m = random.choice(['cloth_a', 'cloth_b', 'cloth_c', 'cloth_d', 'steel', 'clay', 'tin'])
        (box((xi+1.0, y+.015+hh/2, z), (.12, hh, w), m, .8) if random.random() < .6 else cyl((xi+1.0, y+.015, z), (xi+1.0, y+.015+hh, z), w*.5, m, .8))
box((R+.35, .8, -3.0), (.5, .9, 2.4), 'timber', 1, .015)
for i in range(6): lathe((R+.32, 1.25, -4+i*.36), [(.0, 0), (.085, 0), (.095, .05), (.095, .2), (.07, .24), (.075, .27), (0, .27)], random.choice(['clay', 'steel', 'cloth_b', 'cloth_a']), 1, 14)
for i in range(6): box((R+.04, 2.44-i*.075, -3), (.035+.01*(i % 2), .07, 2.76), 'shutter', 1, .008)
box((R-.08, 2.95, -3), (.05, .5, 2.9), 'sign', 1.5, .01)
cyl((R+.7, 2.5, -3), (R+.7, 2.2, -3), .006, 'iron', .5, 6)
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.045, location=B(R+.7, 2.17, -3)); fin(bpy.context.active_object, 'glow_bulb')
# tin awning over the shop
vs, fs = [], []; n = 60
for i in range(n+1): z = -4.75+3.5*i/n; dy = .022*math.sin(i*math.pi/1.5); vs += [(R-.02, 2.72+dy, z), (R-1.0, 2.42+dy, z)]
for i in range(n): fs.append((2*i, 2*i+1, 2*i+3, 2*i+2))
quads(vs, fs, 'tin', 1, True); quads([(a, b-.012, c) for a, b, c in vs], [f[::-1] for f in fs], 'tin', .4, True)
for z in (-4.6, -1.4): cyl((R, 1.95, z), (R-.92, 2.42, z), .014, 'iron', .6, 8)
# yard wall behind the pole
wall(-1, R+.35, -12.2, -5.5, 0, 1.25, 'brick'); box((R+.45, 1.28, -8.85), (.24, .07, 6.7), 'conc', 1, .012); quads([(R+4, .05, -12.2), (R+4, .05, -5.5), (R+4, 3, -5.5), (R+4, 3, -12.2)], [(0, 1, 2, 3)], 'brick', .3)
house(-1, R, -20, -12.4, 3.3, 'wash_white', [(-14.6, -13.5, .18, 2.3), (-17.6, -16.5, 1.1, 2.2)]); door(-1, R, -14.05, 1.1, 2.12, 'door_green'); window(-1, R, -17.05, 1.65, 1.1, 1.1, 'door_blue')
house(-1, R+.2, -30, -20.3, 5.6, 'wash_cream', [(-24, -23, .18, 2.2), (-27, -26, 3.6, 4.6)]); door(-1, R+.2, -23.5, 1.0, 2.0, 'door_red'); window(-1, R+.2, -26.5, 4.1, 1.0, 1.0, 'timber')

# the Vermas' bedroom: a real room behind that window, so the lamp truly spills onto the cot
z0, z1, y0, y1 = -12.4, -7.0+.6, 3.12, 5.95; z1 = -8.9+0; z0, z1 = -11.7, -8.55; xb = L-3.3; xf = L-.22
quads([(xb, y0, z0), (xf, y0, z0), (xf, y0, z1), (xb, y0, z1)], [(3, 2, 1, 0)], 'conc', 1)
quads([(xb, y1, z0), (xf, y1, z0), (xf, y1, z1), (xb, y1, z1)], [(0, 1, 2, 3)], 'room', .5)
quads([(xb, y0, z0), (xb, y0, z1), (xb, y1, z1), (xb, y1, z0)], [(3, 2, 1, 0)], 'room', 1)
quads([(xb, y0, z0), (xf, y0, z0), (xf, y1, z0), (xb, y1, z0)], [(0, 1, 2, 3)], 'room', 1); quads([(xb, y0, z1), (xf, y0, z1), (xf, y1, z1), (xb, y1, z1)], [(3, 2, 1, 0)], 'room', 1)
wall(-1, xf, z0, z1, y0, y1, 'room', [BW], dep=0.0, dens=1.6)
for s in (-1, 1): box((L-.12, 4.4, -10+s*.72), (.1, 1.3, .07), 'door_red', 1.4, .008)
for s in (-1, 1): box((L-.12, 4.4+s*.62, -10), (.1, .07, 1.5), 'door_red', 1.4, .008)
box((L-.12, 4.4, -10), (.06, 1.3, .04), 'door_red', 1.4)
for i in range(1, 11): z = -10.72+1.44*i/11; cyl((L-.06, 3.75, z), (L-.06, 5.05, z), .009, 'iron', 1, 8)
box((xf-.12, 3.7, -10), (.3, .05, 1.8), 'conc', 1.4, .012)
def curtain(zc, w, seed):
    vs, fs = [], []; nx, ny = 26, 8
    for j in range(ny+1):
        for i in range(nx+1):
            u = i/nx; v = j/ny; vs.append((xf-.14+.045*math.sin(u*22+seed)*(1-.5*v)+.02*math.sin(u*9+v*3), 3.35+1.95*v, zc+(u-.5)*w*(1-.12*math.sin(v*2.4))))
    for j in range(ny):
        for i in range(nx): a = j*(nx+1)+i; fs.append((a, a+1, a+nx+2, a+nx+1))
    quads(vs, fs, 'cloth_b', 1.2, True); quads(vs, [f[::-1] for f in fs], 'cloth_b', .7, True)
curtain(-11.05, .62, 0); curtain(-8.93, .62, 2); cyl((xf-.14, 5.32, -11.45), (xf-.14, 5.32, -8.65), .014, 'steel', 1, 8)
# cot with a quilt, a hanging toy
cx, cz = L-1.55, -10.0
for dx in (-.55, .55):
    for dz in (-.36, .36): cyl((cx+dx, y0, cz+dz), (cx+dx, y0+.95, cz+dz), .025, 'timber', 1.4, 8)
for dz in (-.36, .36):
    for yy in (.45, .92): box((cx, y0+yy, cz+dz), (1.12, .035, .03), 'timber', 1.4)
    for i in range(1, 11): cyl((cx-.55+.1*i, y0+.45, cz+dz), (cx-.55+.1*i, y0+.92, cz+dz), .008, 'timber', 1.2, 6)
for dx in (-.55, .55):
    for yy in (.45, .92): box((cx+dx, y0+yy, cz), (.03, .035, .72), 'timber', 1.4)
box((cx, y0+.5, cz), (1.06, .1, .68), 'cloth_c', 1.4, .03)
vs, fs = [], []; nx, nz = 22, 16
for j in range(nz+1):
    for i in range(nx+1):
        u, v = i/nx*2-1, j/nz*2-1; bump = math.exp(-((u+.05)**2/.32+v*v/.22)); vs.append((cx+u*.5, y0+.555+.14*bump+.008*math.sin(u*17)*math.cos(v*13), cz+v*.32))
for j in range(nz):
    for i in range(nx): a = j*(nx+1)+i; fs.append((a, a+nx+1, a+nx+2, a+1))
quads(vs, fs, 'bed', 1.6, True)

# ---------------------------------------------------------------- things people leave in a lane
def pot(c, r, m='clay'): lathe(c, [(0, 0), (r*.55, 0), (r*.95, r*.5), (r, r*.85), (r*.8, r*1.3), (r*.45, r*1.55), (r*.5, r*1.72), (r*.42, r*1.7), (r*.38, r*1.5)], m, 1, 18)
def bucket(c, m='steel'): lathe(c, [(0, .01), (.12, .01), (.15, .3), (.16, .3), (.145, .28), (.115, .03), (0, .03)], m, 1, 16)
def charpai(x, z, ry):
    o0 = len(OB); w, l, hh = .85, 1.8, .42
    for a in (-1, 1):
        for b in (-1, 1): lathe((x+a*w/2, 0.05, z+b*l/2), [(0, 0), (.03, 0), (.045, .12), (.03, .2), (.05, .34), (.035, .47), (0, .48)], 'timber', 1, 10)
        cyl((x+a*w/2, hh, z-l/2), (x+a*w/2, hh, z+l/2), .028, 'timber', 1, 8); cyl((x-w/2, hh, z+a*l/2), (x+w/2, hh, z+a*l/2), .028, 'timber', 1, 8)
    for i in range(26): t = -l/2+.05+(l-.1)*i/25; box((x, hh+.012-.02*math.cos(t/l*math.pi), z+t), (w, .008, .035), 'straw', .8)
    for i in range(12): t = -w/2+.05+(w-.1)*i/11; box((x+t, hh+.017-.02*math.cos(t/w*math.pi), z), (.03, .008, l), 'straw', .8)
charpai(-1.55, -4.9+3.1, 0)
pot((L+.32, .05, -4.6), .19); pot((L+.62, .05, -4.95), .14); bucket((L+.35, .05, -5.4)); bucket((R-.35, .05, .4), 'cloth_d')
for i in range(7):                                                     # marigold tins on the balcony
    z = -12.1+i*.42
    if -10.9 < z < -9.1: continue
    cyl((L+.35, 3.24, z), (L+.35, 3.44, z), .08, 'tin', 1, 12)
    for k in range(26): a = random.random()*math.tau; r = random.random()*.13; h0 = 3.46+random.random()*.24; s = .03; quads([(L+.35+math.cos(a)*r-s, h0, z+math.sin(a)*r), (L+.35+math.cos(a)*r+s, h0+.02, z+math.sin(a)*r-s), (L+.35+math.cos(a)*r+s, h0+.05, z+math.sin(a)*r+s)], [(0, 1, 2)], 'leaf' if k < 19 else 'cloth_b', .5)
for (x, y, z) in ((L-2.2, 6.0, -8.5), (L-1.6, 3.1, 2.4), (R+1.7, 3.3, -16), (R+2.0, 5.6, -24)):   # roof tanks
    lathe((x, y, z), [(0, 0), (.55, 0), (.55, .3), (.57, .32), (.55, .34), (.55, .62), (.57, .64), (.55, .66), (.55, .95), (.4, 1.12), (.18, 1.17), (.18, 1.23), (0, 1.23)], 'tank', .5, 20)
def cloth(x, y, z, w, hh, m, along='z'):
    vs, fs = [], []; nx, ny = 12, 6; sd = random.random()*9
    for j in range(ny+1):
        for i in range(nx+1): u = i/nx; v = j/ny; d = .05*math.sin(u*11+sd)*v+.03*math.sin(v*4+sd); vs.append((x+d, y-hh*v-.03*math.sin(u*math.pi)*(1-v), z+(u-.5)*w))
    for j in range(ny):
        for i in range(nx): a = j*(nx+1)+i; fs.append((a, a+1, a+nx+2, a+nx+1))
    quads(vs, fs, m, .8, True); quads(vs, [f[::-1] for f in fs], m, .8, True)
for z, w, m in ((-19.8, .8, 'cloth_a'), (-18.9, .5, 'cloth_c'), (-18.2, .7, 'cloth_b'), (-17.2, 1.0, 'cloth_d')): cloth(L+.12, 4.75, z, w, .85, m)
cyl((L+.12, 4.76, -20.6), (L+.12, 4.76, -16.4), .006, 'straw', .4, 5)
for z in (-20.6, -16.4): cyl((L+.12, 3.9, z), (L+.12, 4.8, z), .02, 'timber', .6, 8)
for r in range(5):                                                     # stacked cow-dung cakes, a winter fuel pile
    for i in range(9-r): cyl((R-.12-.02*r, .14+r*.17, -18.9+i*.2+r*.1), (R-.05-.02*r, .15+r*.17, -18.9+i*.2+r*.1), .095, 'dung', .7, 10)
lathe((R+1.6, 0.05, -10.8), [(0, 0), (1.0, 0), (1.15, .6), (.95, 1.3), (.5, 1.9), (.08, 2.3), (0, 2.3)], 'straw', .6, 18)
# hand pump on a slab, left of the lane, far
hx, hz = -1.75, -22.6
box((hx, .08, hz), (.9, .1, 1.0), 'conc', 1, .02); cyl((hx, .1, hz), (hx, 1.0, hz), .07, 'steel', 1, 14); lathe((hx, 1.0, hz), [(.07, 0), (.12, .02), (.12, .24), (.1, .28), (0, .29)], 'steel', 1, 14)
cyl((hx+.08, .98, hz), (hx+.34, .86, hz), .03, 'steel', 1, 10); cyl((hx-.1, 1.2, hz), (hx-.75, .92, hz), .02, 'iron', 1, 8)
# neem tree in the yard
ENDS = []
def branch(a, d, r, ln, lev):
    b = [a[i]+d[i]*ln for i in range(3)]; cyl(tuple(a), tuple(b), r, 'bark', .8 if lev < 2 else .4, 10 if lev == 0 else 6, r*.68)
    if lev >= 2: ENDS.append([round(v, 2) for v in b])
    if lev >= 2:
        for _ in range(70 if lev >= 3 else 30):
            p = [b[i]+random.gauss(0, .36) for i in range(3)]; s = random.uniform(.06, .12); a1 = random.random()*math.tau; e = random.uniform(-.6, .6)
            u = (math.cos(a1)*s*1.6, e*s, math.sin(a1)*s*1.6); w = (-math.sin(a1)*s*.55, .3*s, math.cos(a1)*s*.55)
            quads([tuple(p[i]-u[i]-w[i]*.2 for i in range(3)), tuple(p[i]+w[i] for i in range(3)), tuple(p[i]+u[i] for i in range(3)), tuple(p[i]-w[i] for i in range(3))], [(0, 1, 2, 3)], 'leaf', .3)
    if lev >= 3 or r < .012: return
    for k in range(3 if lev < 2 else 2):
        a1 = k/3*math.tau+random.random()*1.2; sp = .75 if lev else .62; nd = [d[0]+math.cos(a1)*sp, d[1]*.8+.18, d[2]+math.sin(a1)*sp]; l2 = math.sqrt(sum(v*v for v in nd)); branch(b, [v/l2 for v in nd], r*.66, ln*random.uniform(.62, .8), lev+1)
branch([R+1.75, 0, -7.4], [.06, .99, -.05], .19, 2.3, 0)
# wires, old electric poles
def wire(a, b, sag, r=.007):
    p = [tuple(a[k]+(b[k]-a[k])*i/14-(sag*4*(i/14)*(1-i/14) if k == 1 else 0) for k in range(3)) for i in range(15)]
    for u, v in zip(p, p[1:]): cyl(u, v, r, 'iron', .25, 4)
for z in (-20.8,): cyl((R-.2, 0, z), (R-.2, 7.2, z), .09, 'conc', .6, 8, .065); box((R-.2, 6.9, z), (1.1, .07, .07), 'iron', .6)
wire((R-.2, 6.95, -20.8), (L+.05, 6.6, -9), .5); wire((R-.2, 6.95, -20.8), (R+.1, 3.7, -4.9), .7); wire((R+.2, 6.95, -20.8), (R+.6, 7.2, -30), .3); wire((L, 5.4, -13.3), (R, 3.6, -12.9), .35); wire((L+.02, 6.3, -6.6), (L+.02, 3.5, 4.8), .5)
# beyond the lane: fields, far huts and trees
quads([(-60, -.05, -30), (60, -.05, -30), (60, -.05, -110), (-60, -.05, -110)], [(0, 1, 2, 3)], 'field', .06); quads([(-1.9, .0, -30), (1.9, .0, -30), (1.2, .0, -75), (-1.2, .0, -75)], [(0, 1, 2, 3)], 'mud', .35)
for x, z, w, hh in ((-9, -48, 6, 2.8), (8, -56, 5, 3), (-4, -78, 5, 3), (17, -70, 8, 3), (-22, -66, 7, 3)): box((x, hh/2, z), (w, hh, 5), 'brick', .15); box((x, hh+.1, z), (w+.6, .2, 5.6), 'straw', .1)
for x, z, s in ((-6.5, -40, 1.2), (6, -44, 1.5), (12, -52, 1.7), (-14, -58, 1.8), (3.4, -70, 1.6), (-9, -84, 2.2), (15, -88, 2.4), (24, -80, 2), (-26, -86, 2.4), (8, -98, 2.4)):
    cyl((x, 0, z), (x, 2.4*s, z), .16*s, 'bark', .15, 6)
    for k in range(5):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(.8, 1.3)*s, location=B(x+random.gauss(0, .7)*s, (2.7+random.random()*1.3)*s, z+random.gauss(0, .6)*s)); o = bpy.context.active_object
        for v in o.data.vertices: v.co *= random.uniform(.82, 1.14)
        fin(o, 'leaf', .12, smooth=True)
import json; json.dump(ENDS, open(os.path.join(ROOT, 'src/assets/leaves.json'), 'w')); print('ends', len(ENDS))
print('objects', len(OB), 'tris', sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in OB), flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'raw', 'lane.blend'))
