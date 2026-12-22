"""Light rigs for the lane. Each is baked alone; the game mixes them."""
import math, bpy
from mathutils import Vector
def B(x, y, z): return Vector((x, -z, y))
LAMP = (0.95, 5.02, -10.0)
def clear():
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    w = bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (0, 0, 0, 1); bg.inputs[1].default_value = 0; return bg
def light(t, p, e, col=(1, 1, 1), **k):
    d = bpy.data.lights.new(t, t); d.energy = e; d.color = col
    for a, v in k.items(): setattr(d, a, v)
    o = bpy.data.objects.new(t, d); o.location = B(*p); bpy.context.scene.collection.objects.link(o); return o
def aim(o, d): o.rotation_euler = Vector((d[0], -d[2], d[1])).to_track_quat('-Z', 'Y').to_euler(); return o
def rig(name, e=1.):
    bg = clear()
    if name == 'sky': bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1*e
    if name == 'bare':
        aim(light('SPOT', LAMP, 420*e, spot_size=math.radians(176), spot_blend=.35, shadow_soft_size=.05), (0, -1, 0))
        light('POINT', (LAMP[0], LAMP[1]-.03, LAMP[2]), 60*e, shadow_soft_size=.05)
    if name == 'hood': aim(light('SPOT', LAMP, 420*e, spot_size=math.radians(112), spot_blend=.28, shadow_soft_size=.06), (0, -1, 0))
    if name == 'dusk': aim(light('SUN', (0, 9, 0), 4*e, angle=math.radians(3)), (.62, -.42, -.75))
    if name == 'dawn': aim(light('SUN', (0, 9, 0), 4*e, angle=math.radians(3)), (.30, -.24, .92))
    if name == 'house':
        light('POINT', (3.05, 2.12, -3), 26*e, shadow_soft_size=.05)
        for (x, y, z, s) in ((-2.35, 1.7, -1.05, 1), (-2.35, 1.7, -11.3, 1), (-2.35, 4.4, -7.8, 1), (-2.35, 1.65, -18.15, 1), (2.35, 1.65, -17.05, -1), (2.55, 4.1, -26.5, -1)):
            o = light('AREA', (x+s*.02, y, z), 9*e, shape='RECTANGLE', size=1.0, size_y=1.0); aim(o, (s, -.25, 0))
