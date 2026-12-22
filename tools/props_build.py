"""Hero props. Pole and people in cm (game scale .01); kit in 0.1 mm-ish units, 10 per cm (game scale .001)."""
import math, os, sys, random; sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
from mathutils import Vector
import mk
from mk import reset, material, box, cyl, tube, rod, torus, bolt_ring, slot, bake_and_export, B, _finish
random.seed(3); reset()
for n, h, m, r in [('galv', '#9aa1a6', 1, .45), ('alu', '#b9bec2', 1, .35), ('housing', '#4d545a', .6, .45), ('white', '#e8e8e4', 0, .4), ('black', '#141416', 0, .5), ('box', '#6f7f78', .2, .5), ('conc', '#8b877f', 0, .9),
    ('tabletop', '#7a5434', 0, .6), ('board', '#ece8dc', 0, .5), ('green', '#2f7a4a', 0, .4), ('ic', '#17181a', 0, .45), ('tin', '#c9ced2', 1, .25), ('ledglass', '#f3f6ff', 0, .1), ('resist', '#cbb083', 0, .5),
    ('w_red', '#c23526', 0, .4), ('w_black', '#1b1b1d', 0, .4), ('w_yellow', '#dba922', 0, .4), ('w_blue', '#2f62b5', 0, .4), ('w_green', '#2f8f55', 0, .4), ('cell', '#c9731f', .5, .35), ('cellblk', '#1c1c20', .3, .4), ('ldr', '#d8cbb0', 0, .4), ('trim', '#2458b8', 0, .4), ('brass', '#c39a52', 1, .3), ('card', '#a98556', 0, .9),
    ('shawl', '#7c2f35', 0, .95), ('saree', '#d8d2c4', 0, .95), ('skin', '#7a4b32', 0, .7), ('leather', '#4b2f20', 0, .7), ('stick', '#8a6238', 0, .6), ('sweater', '#24406b', 0, .95), ('sweater2', '#7a2436', 0, .95), ('trouser', '#4a4d55', 0, .9), ('cap', '#c4472f', 0, .95), ('cap2', '#d8a233', 0, .95), ('bag', '#2f7d74', 0, .8), ('bag2', '#b8542e', 0, .8), ('shoe', '#17181a', 0, .5), ('hair', '#17120f', 0, .6)]: material(n, h, m, r)

def loft(rings, mat, v=36, cap=True):
    """rings: list of functions/tuples (cx, y, cz, rx, rz, fold amp, phase, n). glTF axes."""
    bm = bmesh.new(); R = []
    for (cx, y, cz, rx, rz, amp, ph, hem) in rings:
        ring = []
        for i in range(v):
            a = i/v*math.tau; f = amp*(math.sin(a*9+ph)*.55+math.sin(a*14+ph*1.7+1)*.35+math.sin(a*5-ph)*.4)
            yy = y+hem*(math.sin(a*2+.6)*.6+math.sin(a*5)*.25); ring.append(bm.verts.new(B(cx+math.cos(a)*(rx+f), yy, cz+math.sin(a)*(rz+f))))
        R.append(ring)
    for a, b in zip(R, R[1:]):
        for i in range(v): bm.faces.new((a[i], b[i], b[(i+1) % v], a[(i+1) % v]))
    if cap: bm.faces.new(R[0][::1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('loft'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('loft', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    return _finish(o, mat)
def ell(c, r, mat, seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg//2+1, radius=1, location=B(*c)); o = bpy.context.active_object; o.scale = (r[0], r[2], r[1]); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return _finish(o, mat)
def sweep(pts, r, mat, res=2, smooth=True):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.resolution_u = 8; cu.use_fill_caps = True; sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = B(*p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('c', cu); bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); return _finish(bpy.context.active_object, mat)

# ------------------------------------------------------------- the solar street light (cm, base at origin, arm to -x)
box((0, 6, 0), (46, 12, 46), 'conc', 1.5, 2); cyl((0, 13, 0), 15, 2, 'y', 'galv', 24, .4); bolt_ring((0, 15, 0), 12, 4, 'y', 'galv', 1.5, 3, .785)
cyl((0, 270, 0), 6.2, 516, 'y', 'galv', 28, 0, 1, 4.4)
for y in (180, 366): tube((0, y, 0), 6.9, 5, 4, 'y', 'galv', 28, .3)
box((3, 292, 13), (34, 46, 20), 'box', 1.4, 2); box((3, 292, 23.6), (29, 41, 1.6), 'box', .6, 2); cyl((16, 292, 25), 1.6, 2, 'z', 'black', 14); box((3, 316.5, 14), (38, 1.6, 25), 'box', .5)
for y in (276, 308): tube((0, y, 0), 7, 5.3, 3, 'y', 'galv', 24, .3)
sweep([(-6, 282, 14), (-10, 300, 8), (-7.4, 330, 3), (-7, 420, 2), (-6, 500, 1)], .9, 'black')
sweep([(0, 500, 0), (-14, 520, 0), (-50, 527, 0), (-96, 528, 0)], 3, 'galv', 4); rod((0, 462, 0), (-44, 524, 0), 1.6, 'galv', 12)
slot('pole')
# panel frame: tilted 24 deg toward +z, centre at (0,560,0)
cyl((0, 538, 0), 3.4, 26, 'y', 'galv', 20)
T = math.radians(24)
def pt(x, u, w): return (x, 556+u*math.sin(T)*-1*-1 if False else 556-u*math.sin(T)+w*math.cos(T), u*math.cos(T)+w*math.sin(T))
for x in (-52, 52): box(pt(x, 0, 0), (3, 4, 70), 'alu', .5, 2, rx=24)
for u in (-33.5, 33.5): box(pt(0, u, 0), (101, 4, 3), 'alu', .5, 2, rx=24)
box(pt(0, 0, -1.2), (102, .6, 66), 'white', 0, 1, rx=24)
for x in (-24, 24): box(pt(x, 0, -3.6), (4, 3, 62), 'galv', .4, 1, rx=24)
box(pt(0, 6, -3.4), (13, 4, 10), 'black', .5, 1, rx=24); rod((0, 546, 0), pt(-24, 14, -4), 1.3, 'galv', 10); rod((0, 546, 0), pt(24, 14, -4), 1.3, 'galv', 10)
slot('panel')
# lamp head, LED plane at y = 502+20 -> modelled around its own origin (LED plane y=0)
box((4, 6.2, 0), (46, 5, 19), 'housing', 1.6, 3); box((-5, 1.6, 0), (30, 4.2, 21), 'housing', 1.2, 3)
for i in range(9): box((-17+i*3.2, 10.6, 0), (1.0, 5, 15), 'housing', .25)
cyl((30, 6.4, 0), 4, 14, 'x', 'galv', 20, .5); box((-5, -.5, 0), (25, .5, 16.5), 'white', .15)
for i in range(4): cyl((-16+22*(i % 2), -.8, -7+14*(i//2)), .6, .5, 'y', 'tin', 10)
slot('lamp')
tube((-5, 8.4, 0), 0.1, 0.05, .1, 'y', 'black', 6)
def hood(w0, d0, w1, d1, y0, y1, mat, t=.35):
    bm = bmesh.new(); r = [[bm.verts.new(B(sx*w/2-5, y, sz*d/2)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, d, y in ((w0, d0, y0), (w1, d1, y1), (w1-t*2, d1-t*2, y1), (w0-t*2, d0-t*2, y0))]
    for a, b in zip(r, r[1:]):
        for i in range(4): bm.faces.new((a[i], a[(i+1) % 4], b[(i+1) % 4], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; return _finish(o, mat, .1)
hood(32, 23, 46, 36, 3, -15, 'housing', .5); slot('lamp_hood')
hood(31, 22, 45, 35, 2.6, -14.8, 'tin', .2); slot('lamp_foil')

# ------------------------------------------------------------- council table (cm, top at y=76)
for i, w in enumerate((17, 18.5, 17.5, 18)): box((0, 74.6, -27+i*18), (132, 2.8, w), 'tabletop', .5, 2)
for x in (-58, 58):
    for z in (-28, 28): box((x, 36.6, z), (6, 73, 6), 'tabletop', .6, 2)
    box((x, 66, 0), (3, 9, 52), 'tabletop', .4)
for z in (-28, 28): box((0, 66, z), (112, 9, 3), 'tabletop', .4)
slot('table')

# ------------------------------------------------------------- the kit (10 units = 1 cm). Board top at y = 9. x along the board.
box((0, 4.5, 0), (165, 9, 55), 'board', 1.2, 2); slot('k_board')
def leg(x, z, x2, z2, h, m='tin', r=.35): sweep([(x, 8, z), (x, 9+h, z), (x2, 9+h, z2), (x2, 8, z2)], r, m, 1)
box((-14, 14.4, 0), (19.5, 6.6, 12.8), 'ic', .7, 2); cyl((-22, 17.8, 0), 1.5, .3, 'y', 'black', 16)
for i in range(8):
    x = -21.6+(i % 4)*5.08; s = -1 if i < 4 else 1; box((x, 13, s*7), (1.4, .5, 2), 'tin'); box((x, 10.6, s*7.9), (1.2, 5, .5), 'tin')
def tran(x, z):                                       # TO-92
    bm = bmesh.new(); pr = [(2.3*math.cos(a), 2.3*math.sin(a)) for a in [math.radians(-215+i*250/14) for i in range(15)]]; lo = [bm.verts.new(B(x+a, 16, z+b)) for a, b in pr]; hi = [bm.verts.new(B(x+a, 21, z+b)) for a, b in pr]
    bm.faces.new(hi); bm.faces.new(lo[::-1])
    for i in range(15): bm.faces.new((lo[i], lo[(i+1) % 15], hi[(i+1) % 15], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; _finish(o, 'ic', .2)
    for k in (-1.5, 0, 1.5): cyl((x+k, 12, z), .28, 9, 'y', 'tin', 6)
tran(12, 4)
def resistor(x, z, along='z', L=10):
    a, b = ((x, z-L/2), (x, z+L/2)) if along == 'z' else ((x-L/2, z), (x+L/2, z)); ax = along; leg(a[0], a[1], b[0], b[1], 3.0)
    cyl((x, 12, z), 1.15, 5.4, ax, 'resist', 16, .3)
    for i, m in enumerate(('w_red', 'w_black', 'w_yellow')): tube((x, 12, z-1.4+i*1.3) if ax == 'z' else (x-1.4+i*1.3, 12, z), 1.22, 1.0, .5, ax, m, 16)
for x in (32, 46, 60): resistor(x, 14)
resistor(-50, 14); resistor(2, -14, 'x')
box((-33, 13.5, -13), (7, 7, 7), 'trim', .4); cyl((-33, 17.2, -13), 2, .8, 'y', 'brass', 20, .15); box((-33, 17.7, -13), (3.2, .3, .7), 'black')      # preset
def jump(a, b, h, m): sweep([(a[0], 8, a[1]), (a[0], 12+h*.4, a[1]), ((a[0]+b[0])/2, 9+h, (a[1]+b[1])/2+2), (b[0], 12+h*.4, b[1]), (b[0], 8, b[1])], .75, m)
jump((-46, -8), (-22, -20), 14, 'w_blue'); jump((-60, 6), (-30, 10), 12, 'w_yellow'); jump((-8, 12), (10, 12), 9, 'w_green'); jump((15, 8), (32, 20), 13, 'w_yellow'); jump((-14, -10), (-70, -22), 20, 'w_red'); jump((-10, 9), (-74, 22), 18, 'w_black'); jump((24, -22), (70, -20), 13, 'w_red')
slot('k_parts')
for x in (32, 46, 60): cyl((x-1.27, 14, -4), .3, 14, 'y', 'tin', 6); cyl((x+1.27, 14, -4), .3, 14, 'y', 'tin', 6)
slot('k_ledlegs')
cyl((0, 0, 0), 2.9, 1, 'y', 'ledglass', 28); cyl((0, 3, 0), 2.5, 5.4, 'y', 'ledglass', 28); ell((0, 5.6, 0), (2.5, 2.7, 2.5), 'ledglass', 24); slot('k_led')
# LDR on two legs, face up, with a card collar that takes paper sheets
cyl((-60, 13, -4), .3, 10, 'y', 'tin', 6); cyl((-57, 13, -4), .3, 10, 'y', 'tin', 6); cyl((-58.5, 19, -4), 4.4, 2.2, 'y', 'ldr', 36, .3); slot('k_ldr')
for s in (-1, 1): box((-58.5+s*8.2, 15.5, -4), (1, 15, 17.4), 'card', .1); box((-58.5, 15.5, -4+s*8.2), (15.4, 15, 1), 'card', .1)
slot('k_collar')
# battery holder with four AA cells, leads
box((-112, 5, 4), (36, 9, 62), 'black', 1, 2)
for i in range(4):
    x = -112; z = -19+i*15.4; cyl((x, 10.5, z), 6.9, 24, 'x', 'cell' if i != 9 else 'cellblk', 28, .5); cyl((x-9, 10.5, z), 6.95, 9, 'x', 'cellblk', 28, .4); cyl((x+13, 10.5, z), 2.4, 2.4, 'x', 'tin', 16)
sweep([(-94, 6, 28), (-84, 14, 30), (-76, 14, 24), (-70, 8, 22)], .9, 'w_black'); sweep([(-94, 6, -20), (-84, 16, -24), (-76, 14, -24), (-70, 8, -22)], .9, 'w_red'); slot('k_batt')
# hoods for the three LEDs: card outside, foil lining. Origin = LED row centre
def khood(w0, d0, w1, d1, y0, y1, mat, t, top=True):
    bm = bmesh.new(); r = [[bm.verts.new(B(sx*w/2, y, sz*d/2)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, d, y in ((w0, d0, y0), (w1, d1, y1), (w1-2*t, d1-2*t, y1), (w0-2*t, d0-2*t, y0-t))]
    for a, b in zip(r, r[1:]):
        for i in range(4): bm.faces.new((a[i], a[(i+1) % 4], b[(i+1) % 4], b[i]))
    bm.faces.new(r[0]); bm.faces.new(r[3]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; return _finish(o, mat, .15)
khood(40, 12, 48, 24, 36, 22, 'card', .7)
for sx in (-1, 1): box((sx*23.6, 17, 0), (.8, 18, 6), 'card', .1)
slot('k_hood'); khood(38.4, 10.4, 46.6, 22.4, 35.2, 22.2, 'tin', .25); slot('k_foil')

# ------------------------------------------------------------- Sushila-ji, seen from behind (cm). Faces -z.
sh = [(0, 151.5, -9, 2, 2, 0, 0, 0), (0, 150.6, -9, 6, 6.6, .1, 0, 0), (0, 147, -9, 9.4, 10.4, .15, .2, 0), (0, 141, -8.6, 11, 12.2, .2, .4, 0), (0, 134, -7.6, 11.6, 12.6, .3, .6, 0), (0, 128, -6, 12.6, 12.4, .4, .8, 0), (0, 123.5, -4.2, 16.4, 13.2, .5, 1, 0), (.3, 119, -2.8, 20.4, 14.2, .6, 1.3, 0), (.5, 113, -1.6, 22.8, 15.6, .8, 1.6, .5), (.6, 104, -.8, 24, 17.2, 1.1, 2, 1), (.7, 93, -.4, 24.6, 18.4, 1.4, 2.4, 1.5), (.7, 82, 0, 25, 19.2, 1.7, 2.8, 2.5), (.7, 71, .2, 25.6, 20, 2.0, 3.1, 4), (.6, 62, .3, 26.4, 20.8, 2.3, 3.4, 6)]
loft(sh, 'shawl', 72)
# the free end of the shawl, thrown back over the left shoulder
def drape():
    bm = bmesh.new(); G = []; nx, ny = 10, 16
    for j in range(ny+1):
        t = j/ny; y = 124-58*t+3*math.sin(t*3); G.append([bm.verts.new(B(-16+14*(i/nx-.5)*(1+.35*t)+3*t+.8*math.sin(t*9), y-abs(i/nx-.5)*3, (12.6+9*min(1, t*2.2)-1.5*t)+.9*math.sin(i*1.9+t*3)*(.4+t))) for i in range(nx+1)])
    for j in range(ny):
        for i in range(nx): bm.faces.new((G[j][i], G[j+1][i], G[j+1][i+1], G[j][i+1]))
    me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .7; bpy.ops.object.modifier_apply(modifier='s'); return _finish(o, 'shawl')
drape(); slot('su_shawl', 80)
loft([(0, 78, 0, 18, 15.5, .3, 0, 0), (0, 60, 0, 19.5, 17, .7, .4, 0), (0, 40, 0, 20.5, 18, 1.1, .9, 0), (0, 22, 0, 21.6, 19, 1.4, 1.3, 0), (0, 6, 0, 23, 20.4, 1.7, 1.6, 1)], 'saree', 72); slot('su_saree', 80)
ell((0, 4, 1), (4, 3.4, 10), 'skin', 14); box((0, .9, 0), (8.6, 1.8, 24), 'leather', .7, 2); box((0, 5.6, -5), (9, 1, 3), 'leather', .3); slot('su_foot', 60)
rod((0, 0, 0), (0, 92, 0), 1.35, 'stick', 12); ell((0, 92.5, 0), (2, 1.8, 2), 'stick', 10); ell((-.4, 83, .4), (3.4, 4.6, 3.4), 'skin', 14); sweep([(-1, 83, 1), (-6, 87, 4), (-14, 96, 7)], 3.3, 'shawl', 3); slot('su_stick', 60)

# ------------------------------------------------------------- Farida's two children with school bags (cm). Face -z.
def kid(tag, sw, cap, bag, H=1.):
    loft([(0, 98, 0, 4.4, 4.4, 0, 0, 0), (0, 96, 0, 8, 6, 0, 0, 0), (0, 92.5, 0, 14, 8, .1, 0, 0), (0, 86, 0, 15.6, 9.4, .2, .3, 0), (0, 72, 0, 15, 10, .3, .6, 0), (0, 60, 0, 15.6, 10.6, .4, 1, 0), (0, 54, 0, 15, 10.4, .3, 1.2, 0)], sw, 28)
    for s in (-1, 1): sweep([(s*13.5, 90, 0), (s*18.4, 76, 1), (s*17.6, 62, -5)], 3.8, sw, 3); ell((s*17.4, 59, -6), (2.8, 3.6, 2.8), 'skin', 10)
    ell((0, 109, -.5), (8.4, 10.2, 9.2), 'skin', 18); loft([(0, 122, -.3, 1.5, 1.5, 0, 0, 0), (0, 121, -.3, 5.5, 5.8, 0, 0, 0), (0, 117, -.3, 8.7, 9.5, 0, 0, 0), (0, 111, .2, 9.6, 10.4, 0, 0, 0), (0, 106.5, .8, 9.5, 10.2, 0, 0, 0), (0, 104, 1, 10, 10.8, 0, 0, 0), (0, 101.5, 1.2, 9.8, 10.5, 0, 0, 0)], cap, 28); ell((0, 123.6, -.3), (3, 2.8, 3), cap, 12)
    box((0, 78, 15), (25, 33, 12), bag, 4, 4); box((0, 71, 22), (18, 15, 4), bag, 1.8, 3); box((0, 93.5, 14), (24, 2.2, 13), bag, 1, 2); box((0, 79, 23.2), (17, .8, 2.4), 'black', .2)
    for s in (-1, 1): sweep([(s*8, 93, 11), (s*9, 97.5, 1), (s*9.4, 92, -8)], 1.4, 'black', 2)
    slot('kid_'+tag, 60)
    cyl((0, -24, 0), 5.6, 50, 'y', 'trouser', 16, 0, 1, 6.8); box((0, -51, -3), (7.6, 6, 18), 'shoe', 2.4, 3); slot('kid_leg_'+tag, 50)
kid('a', 'sweater', 'cap', 'bag'); kid('b', 'sweater2', 'cap2', 'bag2')
bake_and_export('raw/props_raw.glb', samples=12, bake='--no-bake' not in sys.argv)
