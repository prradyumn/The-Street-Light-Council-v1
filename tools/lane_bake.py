"""Bake the lane: one albedo atlas + six light layers, then export the mesh.
  python3 tools/lane_bake.py [pack|albedo|sky|bare|hood|dusk|dawn|house|export ...]"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh, numpy as np
import lane_lights as LL
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAW = ROOT+'/raw'
steps = sys.argv[1:]
def setup(src):
    bpy.ops.wm.open_mainfile(filepath=src); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 4; return s
if 'pack' in steps:
    s = setup(RAW+'/lane.blend')
    glow = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('glow')]
    stat = [o for o in bpy.data.objects if o.type == 'MESH' and o not in glow]
    def join(objs, name):
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = o.data.name = name
        bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); return o
    lane = join(stat, 'lane')
    byw = {}
    for o in glow: byw.setdefault(o.data.materials[0].name, []).append(o)
    for n, objs in byw.items(): join(objs, n)
    bpy.ops.object.select_all(action='DESELECT'); lane.select_set(True); bpy.context.view_layer.objects.active = lane
    if not lane.data.uv_layers: lane.data.uv_layers.new(name='UVMap')
    while len(lane.data.uv_layers) > 1: lane.data.uv_layers.remove(lane.data.uv_layers[-1])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    me = lane.data; d = np.empty(len(me.polygons)); me.attributes['dens'].data.foreach_get('value', d)
    lt = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', lt); f = np.repeat(d, lt)
    uv = np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)*f[:, None]; me.uv_layers[0].data.foreach_set('uv', uv.ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    t = time.time(); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0012, shape_method='AABB'); print('packed', time.time()-t, flush=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    kinds = np.array([m.get('kind', 0) for m in me.materials]); mi = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', mi)
    k = np.repeat(kinds[mi], lt)/4.0; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); c = np.ones((len(me.loops), 4)); c[:, 0] = k; c[:, 1] = 0; c[:, 2] = 0; ca.data.foreach_set('color_srgb', c.ravel())
    me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
    uvl = me.uv_layers[0]; me.calc_loop_triangles(); print('tris', len(me.loop_triangles), 'uv max', np.array([l.uv[:] for l in uvl.data]).max(), flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=RAW+'/lane_packed.blend')
todo = [x for x in steps if x in ('albedo', 'sky', 'bare', 'hood', 'dusk', 'dawn', 'house')]
if todo:
    s = setup(RAW+'/lane_packed.blend'); lane = bpy.data.objects['lane']
    bpy.ops.object.select_all(action='DESELECT'); lane.select_set(True); bpy.context.view_layer.objects.active = lane
    for n in ('glow_win', 'glow_bulb'): bpy.data.objects[n].hide_render = True
    for x in todo:
        t = time.time(); size = 3072 if x == 'albedo' else 2048 if x in ('bare', 'hood') else 1024; spp = 4 if x == 'albedo' else 40 if size == 2048 else 72
        img = bpy.data.images.new(x, size, size, alpha=False, float_buffer=x != 'albedo')
        for m in lane.data.materials:
            nt = m.node_tree; n = nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'BK'; n.image = img
            for q in nt.nodes: q.select = False
            n.select = True; nt.nodes.active = n
        s.cycles.samples = spp; s.render.bake.margin = 4 if size > 1024 else 2
        if x == 'albedo': LL.rig('sky'); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}); img.filepath_raw = RAW+'/albedo.png'; img.file_format = 'PNG'; img.save()
        else: LL.rig(x); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); a = np.empty(size*size*4, np.float32); img.pixels.foreach_get(a); np.save(RAW+f'/lm_{x}.npy', a.reshape(size, size, 4)[::-1, :, 0].astype(np.float16))
        print('baked', x, size, int(time.time()-t), 's', flush=True)
if 'export' in steps:
    setup(RAW+'/lane_packed.blend')
    bpy.ops.export_scene.gltf(filepath=RAW+'/lane_raw.glb', export_format='GLB', export_texcoords=True, export_normals=True, export_materials='EXPORT', export_image_format='NONE', export_yup=True, export_vertex_color='ACTIVE')
    print('exported', os.path.getsize(RAW+'/lane_raw.glb'))
