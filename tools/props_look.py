import bpy, math, sys, os; sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='raw/props_raw.glb')
import lane_lights as LL; s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.render.resolution_x = 640; s.render.resolution_y = 480
bg = LL.clear(); bg.inputs[0].default_value = (.5, .6, .8, 1); bg.inputs[1].default_value = .7
LL.aim(LL.light('SUN', (0, 0, 0), 3, angle=.05), (-.5, -.8, -.4)); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.clip_end = 5000
O = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
def view(i, names, off, pos, look, fov):
    for n, o in O.items(): o.hide_render = n not in names
    for n in names: o = O[n]; o.location = LL.B(*off.get(n, (0, 0, 0)))
    cam.location = LL.B(*pos); LL.aim(cam, [look[k]-pos[k] for k in range(3)]); cam.data.angle = math.radians(fov); s.render.filepath = f'/tmp/pp_{i}.png'; bpy.ops.render.render(write_still=True)
view(0, ['pole', 'panel', 'lamp', 'lamp_hood'], {'lamp': (-110, 522, 0), 'lamp_hood': (-110, 522, 0)}, (-330, 420, 420), (-40, 480, 0), 40)
kit = [n for n in O if n.startswith('k_') and n not in ('k_hood', 'k_foil')]
view(1, kit, {'k_led': (32, 21, -4)}, (-40, 190, 230), (-25, 5, 0), 45)
view(2, ['su_shawl', 'su_saree', 'su_foot', 'su_stick'], {'su_stick': (31, 0, -12), 'su_foot': (9, 0, 8)}, (90, 170, 320), (0, 80, 0), 38)
view(3, ['kid_a', 'kid_leg_a', 'k_hood'], {'kid_leg_a': (8, 54, 0), 'k_hood': (60, 60, 0)}, (60, 120, 260), (10, 65, 0), 36)
