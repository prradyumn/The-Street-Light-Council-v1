import sys, os, math; sys.path.insert(0, os.path.dirname(__file__))
import bpy; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=ROOT+'/raw/lane.blend')
import lane_lights as LL
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True; s.render.resolution_x = 640; s.render.resolution_y = 360; s.view_settings.view_transform = 'AgX'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam
def shot(n, pos, look, fov, rig, exp, sky=None):
    LL.rig(rig[0], rig[1])
    if sky: bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (*sky[0], 1); bg.inputs[1].default_value = sky[1]
    cam.location = LL.B(*pos); cam.data.angle = math.radians(fov); LL.aim(cam, [look[i]-pos[i] for i in range(3)]); s.view_settings.exposure = exp; s.render.filepath = f'/tmp/lk_{n}.png'; bpy.ops.render.render(write_still=True)
shot(0, (-.6, 1.6, 4.5), (.1, 2.0, -10), 55, ('dusk', 1), 0, ((.35, .5, .8), .7))
shot(1, (-.4, .9, .5), (.3, 2.3, -10), 58, ('bare', 1), 2.6, ((.12, .2, .45), .05))
shot(2, (.4, 6.6, 1.0), (-.6, 1.6, -11), 55, ('hood', 1), 2.6, ((.12, .2, .45), .05))
shot(3, (-5.2, 4.55, -9.6), (.95, 4.2, -10.1), 62, ('bare', 1), 2.6, ((.12, .2, .45), .05))
shot(4, (1.2, 1.5, -5.5), (-2.4, 1.9, -9.6), 60, ('dusk', 1), 0, ((.35, .5, .8), .7))
shot(5, (.9, 1.5, .5), (2.9, 1.5, -3.6), 60, ('house', 1), 2.2, ((.12, .2, .45), .05))
