# Rooms seen through the windows. Each one is modelled here, then photographed
# from outside its open side: once by the light of the window, once by its own
# lamps, once as distance. src/buildings/rooms.js puts them behind the glass.
#
#   blender -b --factory-startup -P tools/rooms.py -- <out folder> [names or all] [samples]
#
# Metres. x along the window, y into the room, z up. Nothing is downloaded.
import bpy, sys, os, json, math, random
from math import pi, sin, cos, radians
from mathutils import Vector
import numpy as np

W, D, H = 4.63, 5.0, 2.7
BACK = 3.5  # the camera stands this far outside the opening
BIG = int(os.environ.get("ROOMS_SCALE", 1))
STAGE = os.environ.get("ROOMS_STAGE", "")
PX, PY = 768 * BIG, 448 * BIG
argv = sys.argv[sys.argv.index("--") + 1 :]
OUT = os.path.abspath(argv[0])
WANTED = argv[1].split(",") if len(argv) > 1 and argv[1] != "all" else None
SAMPLES = int(argv[2]) if len(argv) > 2 else 256
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(1)
lamps = []


# ---------------------------------------------------------------- materials
def rgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


cache = {}


def mat(h, rough=0.6, metal=0.0, look="plain", scale=1.0, second=None, bump=0.0, sheen=0.0):
    key = (h, rough, metal, look, scale, second, bump, sheen)
    if key in cache:
        return cache[key]
    m = bpy.data.materials.new("m%d" % len(cache))
    m.use_nodes = True
    t = m.node_tree
    N, L = t.nodes, t.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    a = (*rgb(h), 1)
    c2 = (*(rgb(second) if second is not None else tuple(v * 0.55 for v in a[:3])), 1)
    b.inputs["Base Color"].default_value = a
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sheen and "Sheen Weight" in b.inputs:
        b.inputs["Sheen Weight"].default_value = sheen
    if look != "plain":
        co = N.new("ShaderNodeTexCoord")
        mp = N.new("ShaderNodeMapping")
        L.new(co.outputs["Object"], mp.inputs[0])
        mix = N.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        cin = [s for s in mix.inputs if s.type == "RGBA"]
        cout = next(s for s in mix.outputs if s.type == "RGBA")
        fac = mix.inputs[0]
        cin[0].default_value, cin[1].default_value = a, c2
        if look in ("wood", "planks"):
            mp.inputs["Scale"].default_value = (scale, scale * 9, scale * 9)
            n = N.new("ShaderNodeTexNoise")
            n.inputs["Scale"].default_value = 2.2
            n.inputs["Detail"].default_value = 7
            L.new(mp.outputs[0], n.inputs["Vector"])
            r = N.new("ShaderNodeMapRange")
            r.inputs[1].default_value, r.inputs[2].default_value = 0.35, 0.72
            L.new(n.outputs[0], r.inputs[0])
            L.new(r.outputs[0], fac)
            if look == "planks":
                k = N.new("ShaderNodeTexBrick")
                k.inputs["Scale"].default_value = 1
                k.inputs["Brick Width"].default_value = 1.5
                k.inputs["Row Height"].default_value = 0.13
                k.inputs["Mortar Size"].default_value = 0.003
                k.inputs["Color1"].default_value = (1, 1, 1, 1)
                k.inputs["Color2"].default_value = (0.62, 0.62, 0.62, 1)
                k.inputs["Mortar"].default_value = (0.12, 0.12, 0.12, 1)
                L.new(co.outputs["Object"], k.inputs["Vector"])
                mu = N.new("ShaderNodeMix")
                mu.data_type = "RGBA"
                mu.blend_type = "MULTIPLY"
                mu.inputs[0].default_value = 1
                mi = [s for s in mu.inputs if s.type == "RGBA"]
                L.new(cout, mi[0])
                L.new(k.outputs[0], mi[1])
                cout = next(s for s in mu.outputs if s.type == "RGBA")
        elif look in ("tile", "brick"):
            k = N.new("ShaderNodeTexBrick")
            k.offset = 0.5 if look == "brick" else 0
            k.inputs["Scale"].default_value = 1
            k.inputs["Brick Width"].default_value = scale
            k.inputs["Row Height"].default_value = scale * (0.34 if look == "brick" else 1)
            k.inputs["Mortar Size"].default_value = 0.004
            k.inputs["Color1"].default_value = a
            k.inputs["Color2"].default_value = tuple(v * 0.8 for v in a[:3]) + (1,)
            k.inputs["Mortar"].default_value = c2
            # Bricks lie in the plane of the wall whichever way it faces.
            sep, com, add = N.new("ShaderNodeSeparateXYZ"), N.new("ShaderNodeCombineXYZ"), N.new("ShaderNodeMath")
            L.new(co.outputs["Object"], sep.inputs[0])
            L.new(sep.outputs[0], add.inputs[0])
            L.new(sep.outputs[1], add.inputs[1])
            L.new(add.outputs[0], com.inputs[0])
            L.new(sep.outputs[2], com.inputs[1])
            L.new(com.outputs[0], k.inputs["Vector"])
            cout = k.outputs[0]
        elif look == "check":
            k = N.new("ShaderNodeTexChecker")
            k.inputs["Scale"].default_value = 1 / scale
            k.inputs[1].default_value, k.inputs[2].default_value = a, c2
            L.new(co.outputs["Object"], k.inputs["Vector"])
            cout = k.outputs[0]
        elif look == "rug":
            v = N.new("ShaderNodeTexWave")
            v.wave_type = "RINGS"
            v.inputs["Scale"].default_value = scale
            v.inputs["Distortion"].default_value = 5
            L.new(co.outputs["Object"], v.inputs["Vector"])
            L.new(v.outputs[1] if len(v.outputs) > 1 else v.outputs[0], fac)
        elif look in ("cloth", "stone", "paint"):
            n = N.new("ShaderNodeTexNoise")
            n.inputs["Scale"].default_value = {"cloth": 60, "stone": 5, "paint": 1.6}[look] * scale
            n.inputs["Detail"].default_value = 8 if look == "stone" else 3
            L.new(co.outputs["Object"], n.inputs["Vector"])
            r = N.new("ShaderNodeMapRange")
            r.inputs[1].default_value, r.inputs[2].default_value = 0.42, 0.66
            L.new(n.outputs[0], r.inputs[0])
            L.new(r.outputs[0], fac)
        L.new(cout, b.inputs["Base Color"])
    cache[key] = m
    return m


def glow(h, power, lamp=True):
    m = bpy.data.materials.new("glow")
    m.use_nodes = True
    t = m.node_tree
    b = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*[0.5 + 0.5 * v for v in rgb(h)], 1)
    b.inputs["Emission Color"].default_value = (*rgb(h), 1)
    b.inputs["Emission Strength"].default_value = power
    if lamp:
        lamps.append((b.inputs["Emission Strength"], power))
    return m


# --------------------------------------------------------------- primitives
def add(me, m, at=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, soft=0):
    o = bpy.data.objects.new("o", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    if m:
        me.materials.append(m)
    if bevel:
        k = o.modifiers.new("b", "BEVEL")
        k.width, k.segments = bevel, 3
    if soft:
        k = o.modifiers.new("s", "SUBSURF")
        k.levels = k.render_levels = soft
        for p in me.polygons:
            p.use_smooth = True
    return o


def box(x, y, z, w, d, h, m, rz=0.0, bevel=0.008, soft=0, rx=0.0, ry=0.0):
    """x, y the centre, z the underside."""
    a, b, c = w / 2, d / 2, h / 2
    v = [(i * a, j * b, k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new("b")
    me.from_pydata(v, [], f)
    return add(me, m, (x, y, z + c), (rx, ry, rz), min(bevel, 0.45 * min(w, d, h)), soft)


def turn(x, y, z, profile, m, n=28, rx=0.0, rz=0.0):
    """A turned object from (radius, height) pairs."""
    v, f = [], []
    for r, h in profile:
        v += [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), h) for i in range(n)]
    for j in range(len(profile) - 1):
        for i in range(n):
            k = (i + 1) % n
            f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    f += [tuple(range(n))[::-1], tuple(range((len(profile) - 1) * n, len(profile) * n))]
    me = bpy.data.meshes.new("t")
    me.from_pydata(v, [], f)
    for p in me.polygons[: len(f) - 2]:
        p.use_smooth = True
    return add(me, m, (x, y, z), (rx, 0, rz))


def rod(a, b, r, m, n=10):
    a, b = Vector(a), Vector(b)
    o = turn(*a, [(r, 0), (r, (b - a).length)], m, n)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(b - a)
    return o


def ball(x, y, z, r, m, sz=1.0):
    p = [(max(0.001, r * sin(pi * i / 14)), -r * cos(pi * i / 14) * sz) for i in range(15)]
    return turn(x, y, z, p, m)


def area(x, y, z, w, d, power, h=0xFFD9A8, down=True):
    l = bpy.data.lights.new("a", "AREA")
    l.shape, l.size, l.size_y = "RECTANGLE", w, d
    l.energy, l.color = power, rgb(h)
    o = bpy.data.objects.new("a", l)
    bpy.context.collection.objects.link(o)
    o.location = (x, y, z)
    if not down:
        o.rotation_euler = (pi, 0, 0)
    o.visible_camera = False
    lamps.append((l, power))


def bulb(x, y, z, power, h=0xFFC27A, r=0.05):
    l = bpy.data.lights.new("p", "POINT")
    l.energy, l.color, l.shadow_soft_size = power, rgb(h), r
    o = bpy.data.objects.new("p", l)
    bpy.context.collection.objects.link(o)
    o.location = (x, y, z)
    o.visible_camera = False
    lamps.append((l, power))


# ---------------------------------------------------------------- the shell
def shell(wall, floor, ceil=None, back=None, skirt=0xE8E2D6, crown=False):
    wall = wall if not isinstance(wall, int) else mat(wall, 0.85)
    ceil = ceil or mat(0xE9E5DC, 0.9)
    t = 0.12
    box(-W / 2 - t / 2, D / 2, 0, t, D + 0.3, H, wall, bevel=0)
    box(W / 2 + t / 2, D / 2, 0, t, D + 0.3, H, wall, bevel=0)
    box(0, D + t / 2, 0, W + 2 * t, t, H, back or wall, bevel=0)
    box(0, D / 2, -t, W + 2 * t, D + 0.3, t, floor, bevel=0)
    box(0, D / 2, H, W + 2 * t, D + 0.3, t, ceil, bevel=0)
    if skirt is not None:
        s = mat(skirt, 0.5)
        for x in (-1, 1):
            box(x * (W / 2 - 0.01), D / 2, 0, 0.02, D, 0.11, s, bevel=0.004)
        box(0, D - 0.01, 0, W, 0.02, 0.11, s, bevel=0.004)
    if crown:
        s = mat(0xF1ECE2, 0.6)
        for x in (-1, 1):
            box(x * (W / 2 - 0.04), D / 2, H - 0.1, 0.08, D, 0.1, s, bevel=0.03)
        box(0, D - 0.04, H - 0.1, W, 0.08, 0.1, s, bevel=0.03)


# ---------------------------------------------------------------- furniture
# Pieces are built around the origin with their back towards +y, then placed.
class place:
    def __init__(self, x, y, rz=0.0, z=0.0):
        self.p, self.rz = (x, y, z), rz

    def __enter__(self):
        self.before = set(bpy.context.collection.objects)

    def __exit__(self, *_):
        new = [o for o in bpy.context.collection.objects if o not in self.before]
        e = bpy.data.objects.new("e", None)
        bpy.context.collection.objects.link(e)
        for o in new:
            if o.parent is None:
                o.parent = e
        e.location, e.rotation_euler = self.p, (0, 0, self.rz)


DARK, OAK, WALNUT, PINE = 0x33231A, 0xB08A5A, 0x6A4329, 0xCFA878


def wood(h=OAK, scale=1.0):
    return mat(h, 0.45, look="wood", scale=scale)


def legs(w, d, h, m, r=0.022, splay=0.0):
    for i in (-1, 1):
        for j in (-1, 1):
            rod((i * (w + splay), j * (d + splay), 0), (i * w, j * d, h), r, m)


def cushion(x, y, z, w, d, h, m, rz=0.0, rx=0.0):
    box(x, y, z, w, d, h, m, rz=rz, rx=rx, bevel=0.07, soft=2)


def sofa(w=1.9, h=0x6F7F6A, pads=(0xD9B26A, 0xB5533C)):
    m = mat(h, 0.9, look="cloth", sheen=0.3)
    box(0, 0, 0.12, w, 0.86, 0.24, m, bevel=0.04)
    n = 2 if w < 2 else 3
    s = (w - 0.4) / n
    for i in range(n):
        x = -w / 2 + 0.2 + s * (i + 0.5)
        cushion(x, -0.08, 0.32, s * 1.03, 0.72, 0.2, m)
        cushion(x, 0.27, 0.46, s * 1.02, 0.24, 0.46, m, rx=-0.16)
    for i in (-1, 1):
        box(i * (w / 2 - 0.09), 0, 0.12, 0.18, 0.86, 0.5, m, bevel=0.06)
    box(0, 0.38, 0.12, w, 0.14, 0.66, m, bevel=0.05)
    for i, c in enumerate(pads):
        cushion((-1) ** i * (w / 2 - 0.42), 0.08, 0.5, 0.42, 0.15, 0.4, mat(c, 0.9, look="cloth"), rx=-0.35, rz=0.2 * (-1) ** i)
    legs(w / 2 - 0.12, 0.33, 0.13, wood(DARK), 0.02)


def armchair(h=0x8E3B32):
    m = mat(h, 0.85, look="cloth", sheen=0.3)
    cushion(0, -0.04, 0.3, 0.6, 0.62, 0.2, m)
    box(0, 0, 0.18, 0.78, 0.74, 0.18, m, bevel=0.05)
    box(0, 0.33, 0.2, 0.76, 0.16, 0.82, m, bevel=0.07, rx=-0.12)
    for i in (-1, 1):
        box(i * 0.36, 0, 0.2, 0.13, 0.7, 0.42, m, bevel=0.06)
    legs(0.3, 0.28, 0.19, wood(DARK), 0.02)


def chair(h=OAK, seat=None):
    m = wood(h)
    legs(0.18, 0.18, 0.44, m, 0.017, 0.03)
    box(0, 0, 0.43, 0.42, 0.42, 0.04, seat or m, bevel=0.015)
    for i in (-1, 1):
        rod((i * 0.18, 0.19, 0.45), (i * 0.18, 0.25, 0.86), 0.014, m)
    for z in (0.62, 0.8):
        box(0, 0.235, z, 0.38, 0.025, 0.09, m, bevel=0.01, rx=-0.12)


def table(w, d, h=0.74, c=OAK, top=0.04, r=0.026):
    m = wood(c)
    box(0, 0, h - top, w, d, top, m, bevel=0.01)
    box(0, 0, h - top - 0.07, w - 0.16, d - 0.16, 0.07, m)
    legs(w / 2 - 0.08, d / 2 - 0.08, h - top, m, r)


def round_table(r, h, c=WALNUT):
    m = wood(c)
    turn(0, 0, 0, [(0.2 * r / 0.45, 0), (0.19 * r / 0.45, 0.03), (0.035, 0.07), (0.03, h - 0.1), (0.09, h - 0.03), (r, h - 0.03), (r, h)], m, 48)


SPINES = [0x7A2E2A, 0x27435A, 0x3E5B3F, 0xC9A45C, 0xE4DAC4, 0x4A3528, 0x8D6B8C, 0x20262C, 0xB9603A, 0x6D8A93, 0xD8C9A3, 0x5B1F2B]


def books(x0, x1, y, z, tall, depth=0.17, full=0.86, face=-1):
    """A row of volumes between x0 and x1, now and then a gap or an ornament."""
    x = x0 + 0.01
    while x < x1 - 0.03:
        if rnd.random() > full:
            k = rnd.random()
            if k < 0.4 and x1 - x > 0.16:
                vase(x + 0.08, y, z, min(0.2, tall * 0.7), rnd.choice([0x3F6B70, 0xD9D2C3, 0xA8512F]))
            elif k < 0.7 and x1 - x > 0.24:
                for i in range(rnd.randint(2, 4)):
                    box(x + 0.11, y, z + i * 0.032, 0.2, 0.15, 0.03, mat(rnd.choice(SPINES), 0.7), rz=rnd.uniform(-0.1, 0.1), bevel=0.003)
            x += rnd.uniform(0.12, 0.26)
            continue
        w = rnd.uniform(0.018, 0.05)
        h = tall * rnd.uniform(0.66, 0.94)
        box(x + w / 2, y + rnd.uniform(-0.012, 0.012), z, w * 0.94, depth * rnd.uniform(0.8, 1), h, mat(rnd.choice(SPINES), 0.65), bevel=0.003, ry=0.12 if rnd.random() < 0.04 else 0)
        x += w


def shelves(w, h, d=0.3, c=OAK, rows=6, fill=0.86, stock=None):
    m = wood(c)
    for i in (-1, 1):
        box(i * (w / 2 - 0.0125), 0, 0, 0.025, d, h, m, bevel=0.003)
    box(0, d / 2 - 0.006, 0, w, 0.012, h, m, bevel=0)
    step = (h - 0.08) / rows
    n = max(1, round(w / 0.9))
    for i in range(rows + 1):
        box(0, 0, 0.05 + i * step, w - 0.05, d, 0.025, m, bevel=0.003)
    for i in range(1, n):
        box(-w / 2 + i * w / n, 0, 0.05, 0.022, d - 0.02, h - 0.08, m, bevel=0.003)
    for i in range(rows):
        for j in range(n):
            (stock or books)(-w / 2 + j * w / n + 0.03, -w / 2 + (j + 1) * w / n - 0.03, -0.03, 0.075 + i * step, step - 0.04, full=fill) if stock is None else stock(
                -w / 2 + j * w / n + 0.03, -w / 2 + (j + 1) * w / n - 0.03, -0.03, 0.075 + i * step, step - 0.04
            )


def goods(x0, x1, y, z, tall):
    c = rnd.choice(SPINES + [0xF0E6D0, 0xD96C3B, 0x7FA99B])
    k = rnd.random()
    x = x0 + 0.05
    while x < x1 - 0.05:
        if k < 0.35:
            turn(x, y, z, [(0.034, 0), (0.036, 0.13), (0.013, 0.18), (0.013, min(0.25, tall))], mat(c, 0.15), 14)
            x += 0.085
        elif k < 0.7:
            turn(x, y, z, [(0.045, 0), (0.05, 0.02), (0.05, 0.11), (0.04, 0.13)], mat(c, 0.35), 16)
            x += 0.115
        else:
            box(x + 0.03, y, z, 0.11, 0.16, min(tall * 0.7, 0.2), mat(rnd.choice([c, 0xE9DFC9]), 0.7), bevel=0.004)
            x += 0.135


def vase(x, y, z, h, c, r=None):
    r = r or h * 0.3
    turn(x, y, z, [(r * 0.55, 0), (r, h * 0.35), (r * 0.85, h * 0.62), (r * 0.36, h * 0.86), (r * 0.5, h)], mat(c, 0.25))


def plant(x, y, h=1.2, pot=0xB9694A, leaf=0x3E6B35, n=26, wide=0.24, z=0.0, droop=0.9):
    r = 0.15 * h**0.5
    turn(x, y, z, [(r * 0.72, 0), (r, r * 1.7), (r * 1.08, r * 1.7), (r * 1.08, r * 1.95), (r * 0.9, r * 1.95), (r * 0.88, r * 1.6)], mat(pot, 0.7))
    v, f = [], []
    g = mat(leaf, 0.45, look="paint", second=0x9DB25A, scale=2)
    z0 = z + r * 1.6
    for i in range(n):
        a = i * 2.39996 + rnd.uniform(-0.3, 0.3)
        up = rnd.uniform(0.35, 1.0)
        L = h * rnd.uniform(0.5, 0.85)
        ww = wide * L * rnd.uniform(0.35, 0.55)
        base = len(v)
        for j in range(8):
            t = j / 7
            out = L * (0.12 + 0.72 * (1 - up) + 0.35) * t
            zz = z0 + L * up * (1.25 * t - droop * 0.55 * t * t * (1.6 - up))
            s = ww * max(0.02, sin(pi * min(1, t * 0.92 + 0.08)) ** 0.8) * (0.25 if t < 0.3 else 1)
            cx, cy = x + cos(a) * out, y + sin(a) * out
            v += [(cx - sin(a) * s, cy + cos(a) * s, zz + s * 0.25), (cx, cy, zz), (cx + sin(a) * s, cy - cos(a) * s, zz + s * 0.25)]
        for j in range(7):
            q = base + j * 3
            f += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)]
    me = bpy.data.meshes.new("p")
    me.from_pydata(v, [], f)
    for p in me.polygons:
        p.use_smooth = True
    add(me, g)


def picture(x, z, w, h, colours, side="back", frame=0x2A2320, off=0.0):
    """On the back wall, or on the left / right one with x as the depth."""
    rz, px, py = {"back": (0, x, D - 0.025), "left": (pi / 2, -W / 2 + 0.025, x), "right": (-pi / 2, W / 2 - 0.025, x)}[side]
    with place(px, py, rz):
        box(0, 0, z, w, 0.035, h, mat(frame, 0.4), bevel=0.006)
        box(0, -0.016, z + 0.035, w - 0.07, 0.01, h - 0.07, mat(0xEFEAE0, 0.8), bevel=0)
        k = 0.07 if w > 0.45 else 0.045
        box(0, -0.02, z + k, w - 2 * k, 0.01, h - 2 * k, mat(colours[0], 0.6, look="paint", second=colours[1], scale=2.2 / max(w, h)), bevel=0)


def rug(x, y, w, d, a, b, look="rug", scale=1.6, rz=0.0):
    box(x, y, 0.001, w, d, 0.014, mat(b, 0.95), rz=rz, bevel=0.005)
    box(x, y, 0.006, w - 0.16, d - 0.16, 0.012, mat(a, 0.95, look=look, second=b, scale=scale), rz=rz, bevel=0.003)


def shade_lamp(x, y, z, h, r, power, c=0xFFC98C, stand=0x3A2C22, cloth=0xF1DFC0):
    turn(x, y, z, [(r * 0.6, 0), (r * 0.55, 0.02), (0.012, 0.035), (0.012, h - r * 0.9)], mat(stand, 0.35, 0.4))
    s = r * 1.5
    v = turn(x, y, z + h - s, [(r, 0), (r * 0.72, s)], glow(c, 5.5))
    v.data.polygons[-1].material_index = 0
    bulb(x, y, z + h - s - 0.04, power * 0.45, c, 0.08)
    bulb(x, y, z + h + 0.06, power * 0.55, c, 0.08)


def pendant(x, y, z, r, power, c=0xFFC27A, metal=0x23272A, dome=True):
    rod((x, y, z + r * 0.7), (x, y, H), 0.006, mat(0x1C1C1C, 0.5))
    if dome:
        turn(x, y, z, [(r, 0), (r * 0.96, 0.03), (r * 0.55, r * 0.6), (0.04, r * 0.75)], mat(metal, 0.35, 0.3))
        turn(x, y, z - 0.012, [(r * 0.9, 0), (r * 0.9, 0.01)], glow(c, 14))
        area(x, y, z - 0.03, r * 1.5, r * 1.5, power, c)
    else:
        ball(x, y, z + r * 0.3, r, glow(c, 7))
        bulb(x, y, z - r * 0.8, power, c, r)


def curtain(side, y0, y1, c, z0=0.03, z1=2.45):
    pass


def ceiling_panels(c=0xF4F7FF, power=26, rows=3):
    g = mat(0xD9DCDD, 0.8)
    for i in range(9):
        box(-W / 2 + i * W / 8, D / 2, H - 0.012, 0.022, D, 0.012, g, bevel=0)
    for i in range(9):
        box(0, i * D / 8, H - 0.012, W, 0.022, 0.012, g, bevel=0)
    for i in range(rows):
        for x in (-1, 1):
            y = D * (i * 2 + 1) / 8 + D / 16 + 0.3
            box(x * W / 4 + W / 16, y, H - 0.02, W / 8 - 0.03, D / 4 - 0.2, 0.012, glow(c, 7), bevel=0)
            area(x * W / 4 + W / 16, y, H - 0.05, W / 8, D / 4 - 0.2, power, c)


def screen(x, y, z, w=0.55, on=0x9CC4E8, rz=0.0, power=1.6):
    with place(x, y, rz, z):
        box(0, 0, 0.12, w, 0.025, w * 0.58, mat(0x17191B, 0.35), bevel=0.006)
        box(0, -0.0135, 0.132, w - 0.02, 0.002, w * 0.58 - 0.024, glow(on, power), bevel=0)
        box(0, 0.03, 0, 0.05, 0.03, 0.2, mat(0x25282B, 0.4))
        box(0, 0.02, 0, 0.22, 0.16, 0.012, mat(0x25282B, 0.4))


def office_chair(c=0x2B3238):
    m = mat(c, 0.8, look="cloth")
    k = mat(0x1D1F21, 0.4)
    for i in range(5):
        a = i * 2 * pi / 5
        rod((0, 0, 0.09), (0.28 * cos(a), 0.28 * sin(a), 0.06), 0.018, k)
        ball(0.28 * cos(a), 0.28 * sin(a), 0.03, 0.03, k)
    rod((0, 0, 0.08), (0, 0, 0.44), 0.025, k)
    cushion(0, 0, 0.43, 0.48, 0.48, 0.09, m)
    box(0, 0.24, 0.56, 0.44, 0.06, 0.52, m, bevel=0.03, rx=-0.12)
    for i in (-1, 1):
        box(i * 0.26, 0, 0.64, 0.05, 0.26, 0.03, k)


def desk_set(w=1.4, c=0xD8CDBB, on=0x9CC4E8):
    table(w, 0.72, 0.73, c, 0.03, 0.02)
    screen(rnd.uniform(-0.12, 0.12), 0.16, 0.73, 0.56, on)
    box(0, -0.14, 0.73, 0.42, 0.13, 0.015, mat(0x2A2D30, 0.5))
    box(rnd.choice([-1, 1]) * w * 0.36, 0.0, 0.73, 0.22, 0.3, rnd.uniform(0.02, 0.09), mat(0xF2EFE8, 0.8), rz=rnd.uniform(-0.3, 0.3), bevel=0.002)
    turn(w * 0.3, -0.18, 0.73, [(0.035, 0), (0.04, 0.09)], mat(rnd.choice(SPINES), 0.4), 16)
    with place(rnd.uniform(-0.1, 0.1), -0.62, pi + rnd.uniform(-0.5, 0.5)):
        office_chair(rnd.choice([0x2B3238, 0x37505C, 0x5A5F62]))


def door(x, c=0x8A6A48, side="back"):
    rz, px, py = {"back": (0, x, D - 0.02), "left": (pi / 2, -W / 2 + 0.02, x), "right": (-pi / 2, W / 2 - 0.02, x)}[side]
    with place(px, py, rz):
        f = mat(0xE9E3D7, 0.5)
        for i in (-1, 1):
            box(i * 0.47, 0, 0, 0.08, 0.05, 2.12, f)
        box(0, 0, 2.08, 1.02, 0.05, 0.08, f)
        box(0, 0.0, 0.01, 0.86, 0.035, 2.07, wood(c, 0.7))
        for z in (0.25, 1.1):
            box(0, -0.02, z, 0.6, 0.012, 0.72, wood(c, 0.9), bevel=0.01)
        ball(0.36, -0.06, 1.0, 0.028, mat(0xC7A25B, 0.25, 1))


def radiator(x, y, rz=0.0, w=0.9):
    with place(x, y, rz):
        m = mat(0xEDE9E0, 0.4)
        for i in range(int(w / 0.08)):
            box(-w / 2 + 0.04 + i * 0.08, 0, 0.12, 0.05, 0.11, 0.58, m, bevel=0.022)


def cat(x, y, z, c=0xC98A4B, rz=0.0):
    with place(x, y, rz, z):
        m = mat(c, 0.9, look="paint", second=0xF0DFC2, scale=6)
        o = ball(0, 0, 0.075, 0.13, m, 0.58)
        o.scale = (1.35, 1, 1)
        ball(-0.15, -0.05, 0.1, 0.062, m)
        for i in (-1, 1):
            turn(-0.16 + 0.012, -0.05 + i * 0.034, 0.14, [(0.02, 0), (0.002, 0.045)], m, 8)
        rod((0.13, 0.03, 0.04), (0.02, -0.14, 0.03), 0.02, m)


# -------------------------------------------------------------------- rooms
def salotto():
    shell(mat(0x8FA39A, 0.85), mat(0xA57B4E, 0.35, look="planks"), crown=True)
    rug(0.1, 2.6, 2.7, 2.2, 0xB4573E, 0xE7D7B8)
    with place(0.35, 4.35):
        sofa(2.1, 0x33566B)
    with place(-1.45, 2.5, pi / 2 + 0.35):
        armchair(0xC58B3C)
    with place(0.3, 2.75):
        round_table(0.46, 0.42)
    box(0.22, 2.68, 0.42, 0.28, 0.2, 0.03, mat(0x7A2E2A, 0.6), rz=0.3)
    vase(0.48, 2.9, 0.42, 0.24, 0xE4DED0)
    with place(W / 2 - 0.19, 2.1, -pi / 2):
        shelves(1.7, 2.2, 0.32, WALNUT, 6)
    shade_lamp(-1.0, 4.55, 0, 1.6, 0.21, 30)
    picture(0.35, 1.32, 1.15, 0.8, (0x2F5A6B, 0xE5B06A), frame=0xC7A25B)
    picture(-0.75, 1.5, 0.42, 0.55, (0xD8CBB0, 0x7A2E2A))
    picture(3.6, 1.35, 0.6, 0.8, (0x6C8A5A, 0xEAD9A8), "left")
    plant(-1.95, 4.4, 1.5)
    pendant(0.1, 2.4, 2.1, 0.17, 26, dome=False)
    cat(0.8, 4.2, 0.53)


def biblioteca():
    panel = wood(WALNUT, 0.6)
    shell(panel, mat(0x6B4428, 0.3, look="planks"), mat(0x7A5434, 0.5, look="wood", scale=0.5), skirt=0x4A2E1C)
    for i in range(4):
        box(0, 0.6 + i * 1.25, H - 0.16, W, 0.14, 0.16, wood(0x4E301C), bevel=0.02)
    for s, r in ((-1, pi / 2), (1, -pi / 2)):
        with place(s * (W / 2 - 0.17), 2.45, r):
            shelves(4.6, 2.5, 0.32, 0x5A3822, 7, 0.93)
    for s in (-1, 1):
        with place(s * 1.55, D - 0.17):
            shelves(1.1, 2.5, 0.32, 0x5A3822, 7, 0.93)
    stone = mat(0xD8CFBF, 0.5, look="stone", second=0xB9AE9C)
    for s in (-1, 1):
        box(s * 0.66, D - 0.18, 0, 0.24, 0.36, 1.05, stone, bevel=0.02)
    box(0, D - 0.2, 1.05, 1.75, 0.42, 0.11, stone, bevel=0.03)
    box(0, D - 0.04, 0, 1.1, 0.06, 1.05, mat(0x15110F, 0.9), bevel=0)
    for i in range(5):
        rod((-0.3 + i * 0.12, D - 0.2, 0.1), (0.3 - i * 0.1, D - 0.24, 0.18 + 0.02 * i), 0.04, mat(0x2A1A12, 0.9))
    for i in range(11):
        turn(-0.32 + i * 0.064, D - 0.2 + 0.03 * (i % 3), 0.17, [(0.035, 0), (0.045, 0.07), (0.002, rnd.uniform(0.2, 0.42))], glow(0xFF7A22, 13), 8)
    bulb(0, D - 0.45, 0.4, 26, 0xFF8A3A, 0.12)
    picture(0, 1.42, 1.0, 0.75, (0x5C6B45, 0xD9C48C), frame=0xB48A3E)
    rug(0, 2.7, 2.6, 2.6, 0x7D2B28, 0xD9B98A, scale=2.4)
    with place(-0.95, 3.5, 0.7 + pi / 2 - 0.5):
        armchair(0x2F4F43)
    with place(1.0, 3.4, -0.9):
        armchair(0x7D2B28)
    with place(0.75, 1.65, pi):
        table(1.35, 0.7, 0.76, 0x4A2C1A)
    box(0.6, 1.65, 0.76, 0.3, 0.22, 0.05, mat(0x27435A, 0.7), rz=0.2)
    shade_lamp(1.15, 1.7, 0.76, 0.45, 0.13, 12, 0xD8F0A0)
    ball(-1.35, 2.0, 0.82, 0.24, mat(0x4E7A8C, 0.4, look="paint", second=0xD5BD84, scale=3))
    legs_at = wood(0x4A2C1A)
    for i in range(3):
        a = i * 2 * pi / 3
        rod((-1.35 + 0.24 * cos(a), 2 + 0.24 * sin(a), 0), (-1.35, 2.0, 0.6), 0.02, legs_at)
    for i in range(6):
        a = i * pi / 3
        rod((0, 2.7, 2.02), (0.3 * cos(a), 2.7 + 0.3 * sin(a), 2.1), 0.01, mat(0xC7A25B, 0.25, 1))
        turn(0.3 * cos(a), 2.7 + 0.3 * sin(a), 2.1, [(0.012, 0), (0.012, 0.07), (0.018, 0.09), (0.002, 0.14)], glow(0xFFCB85, 22), 8)
    rod((0, 2.7, 2.0), (0, 2.7, H), 0.012, mat(0xC7A25B, 0.25, 1))
    bulb(0, 2.7, 2.25, 46, 0xFFC27A, 0.25)


def cucina():
    tiles = mat(0x2F6F80, 0.15, look="tile", scale=0.13, second=0xDAD6CB)
    shell(mat(0xEFE6D2, 0.85), mat(0xE8E1D2, 0.25, look="check", scale=0.45, second=0x2D3336))
    front = mat(0xEDE6D6, 0.4)
    top = mat(0x8C6239, 0.35, look="wood")
    box(0, D - 0.03, 0.9, W, 0.03, 0.75, tiles, bevel=0)
    for i in range(6):
        x = -W / 2 + 0.38 + i * 0.77
        box(x, D - 0.31, 0.08, 0.75, 0.6, 0.8, front if i != 3 else mat(0xBDBFBE, 0.25, 0.9), bevel=0.01)
        box(x, D - 0.62, 0.78, 0.3, 0.02, 0.02, mat(0xB08D4C, 0.3, 1))
        if i not in (2, 3):
            box(x, D - 0.18, 1.62, 0.75, 0.34, 0.72, front, bevel=0.01)
            box(x, D - 0.36, 1.66, 0.02, 0.02, 0.14, mat(0xB08D4C, 0.3, 1))
    box(0, D - 0.31, 0.88, W, 0.64, 0.04, top, bevel=0.008)
    box(-0.0, D - 0.16, 1.72, 1.5, 0.24, 0.03, top)
    goods(-0.7, 0.7, D - 0.16, 1.75, 0.3)
    box(0.77 * 3 - W / 2 + 0.38, D - 0.31, 0.925, 0.6, 0.5, 0.015, mat(0x111315, 0.1))
    turn(0.42, D - 0.38, 0.94, [(0.11, 0), (0.12, 0.1), (0.125, 0.1), (0.02, 0.13)], mat(0xB5532F, 0.3))
    box(0.02, 2.6, 0, 2.1, 0.8, 0.86, mat(0x33566B, 0.5), bevel=0.01)
    box(0.02, 2.55, 0.86, 2.3, 0.98, 0.05, mat(0xE9E4DA, 0.2, look="stone", second=0xC9C2B6), bevel=0.012)
    for x in (-0.6, 0.05, 0.7):
        with place(x, 1.78):
            legs(0.13, 0.13, 0.64, mat(0x2A2A2A, 0.4, 0.6), 0.013, 0.05)
            turn(0, 0, 0.64, [(0.17, 0), (0.18, 0.04)], wood(OAK))
    turn(0.35, 2.6, 0.91, [(0.07, 0), (0.17, 0.09), (0.16, 0.09), (0.06, 0.02)], mat(0xE4DED0, 0.3))
    for i in range(6):
        ball(0.35 + 0.07 * cos(i * 1.1), 2.6 + 0.07 * sin(i * 1.1), 0.98 + 0.01 * (i % 2), 0.042, mat([0xD9772B, 0xC23B2B, 0xE5B733][i % 3], 0.4))
    vase(-0.62, 2.65, 0.91, 0.24, 0x7FA99B)
    for x in (-0.6, 0.65):
        pendant(x, 2.5, 1.72, 0.19, 34, metal=0xC48A32)
    area(0, D - 0.3, 1.6, 2.4, 0.1, 14)
    with place(W / 2 - 0.36, 3.75, -pi / 2):
        box(0, 0, 0, 0.75, 0.68, 1.9, mat(0xCFD4D2, 0.25, 0.7), bevel=0.03)
        rod((-0.3, -0.37, 0.9), (-0.3, -0.37, 1.5), 0.012, mat(0x8C8F90, 0.2, 1))
    plant(-1.95, 3.6, 0.9)
    picture(2.2, 1.35, 0.5, 0.7, (0xE5B06A, 0xB5532F), "left")


def pranzo():
    shell(mat(0xB65F45, 0.85), mat(0x8A5F3A, 0.35, look="planks"), crown=True)
    rug(0, 2.7, 3.0, 2.3, 0xD9C9A5, 0x4A5F55, "check", 0.35)
    with place(0, 2.75):
        table(1.9, 0.95, 0.75, WALNUT)
    for i, x in enumerate((-0.55, 0.15, 0.7)):
        with place(x, 3.45, 0.05 * i):
            chair(WALNUT, mat(0xD9C9A5, 0.9))
        with place(x, 2.05, pi + 0.06 * i):
            chair(WALNUT, mat(0xD9C9A5, 0.9))
    for x in (-0.6, 0.05, 0.65):
        for y in (2.5, 3.0):
            turn(x, y, 0.752, [(0.06, 0), (0.12, 0.012), (0.12, 0.016)], mat(0xF4F0E6, 0.2), 30)
            turn(x + 0.17, y + 0.05, 0.752, [(0.028, 0), (0.004, 0.012), (0.004, 0.08), (0.033, 0.13), (0.028, 0.18)], mat(0xDDE6E8, 0.05), 14)
    turn(-0.25, 2.75, 0.752, [(0.05, 0), (0.09, 0.1), (0.05, 0.2)], mat(0x3F6B70, 0.2))
    plant(-0.25, 2.75, 0.4, 0x3F6B70, 0x6E8F4A, 18, z=0.76)
    pendant(0, 2.75, 1.65, 0.3, 55, metal=0x2F3B36)
    with place(0.1, D - 0.24):
        box(0, 0, 0.12, 2.1, 0.42, 0.72, wood(WALNUT, 0.7), bevel=0.012)
        for i in range(4):
            box(-0.78 + i * 0.52, -0.215, 0.18, 0.48, 0.015, 0.6, wood(0x7A5033, 0.9), bevel=0.006)
        legs(0.95, 0.15, 0.13, wood(DARK))
    vase(-0.6, D - 0.24, 0.84, 0.34, 0xE4DED0)
    shade_lamp(0.95, D - 0.26, 0.84, 0.52, 0.15, 14)
    for i in range(6):
        picture(-0.52 + (i % 3) * 0.56, 1.45 + (i // 3) * 0.52, 0.46, 0.44, ([0x33566B, 0xD9A05A, 0x6C8A5A][i % 3], [0xEBD9B4, 0x7A2E2A][i % 2]))
    door(3.4, 0xE6DDCC, "right")
    plant(-1.9, 4.45, 1.5, 0xE4DED0, 0x2F5A35, 22, 0.32)
    radiator(-W / 2 + 0.1, 2.2, pi / 2)


def camera():
    shell(mat(0x5B6F86, 0.88), mat(0xB99A74, 0.95, look="cloth", scale=0.5))
    linen = mat(0xEFE8DA, 0.9, look="cloth")
    quilt = mat(0xC7774F, 0.9, look="cloth")
    box(0, 3.75, 0.1, 1.72, 2.1, 0.24, wood(OAK, 0.7), bevel=0.02)
    box(0, 3.75, 0.32, 1.64, 2.02, 0.22, linen, bevel=0.07)
    cushion(0, 3.35, 0.46, 1.86, 1.55, 0.18, quilt)
    cushion(0, 2.95, 0.55, 1.88, 0.55, 0.12, mat(0x33424F, 0.9, look="cloth"))
    for x in (-0.42, 0.42):
        cushion(x, 4.5, 0.55, 0.72, 0.42, 0.2, linen, rx=-0.5)
        cushion(x * 0.8, 4.3, 0.58, 0.46, 0.3, 0.16, mat(0xD9B26A, 0.9), rx=-0.6)
    box(0, D - 0.07, 0.1, 1.95, 0.1, 1.15, mat(0x7C6A58, 0.9, look="cloth"), bevel=0.04)
    for s in (-1, 1):
        box(s * 1.35, D - 0.27, 0.12, 0.5, 0.42, 0.42, wood(WALNUT, 0.8), bevel=0.012)
        legs_m = wood(DARK)
        rod((s * 1.35, D - 0.27, 0), (s * 1.35, D - 0.27, 0.13), 0.05, legs_m)
        shade_lamp(s * 1.38, D - 0.27, 0.54, 0.5, 0.15, 17)
    box(1.22, D - 0.34, 0.54, 0.14, 0.2, 0.04, mat(0x27435A, 0.7), rz=0.4)
    picture(0, 1.52, 1.5, 0.62, (0xE8D9BC, 0x7F98A6), frame=0xD8CBB0)
    with place(-W / 2 + 0.32, 2.6, pi / 2):
        for i in range(3):
            box(-0.66 + i * 0.66, 0, 0.05, 0.64, 0.58, 2.25, mat(0xE7E0D2, 0.5), bevel=0.012)
            box(-0.66 + i * 0.66 + 0.24, -0.3, 1.0, 0.015, 0.02, 0.24, mat(0xB08D4C, 0.3, 1))
    with place(W / 2 - 0.24, 2.6, -pi / 2):
        box(0, 0, 0.1, 1.15, 0.42, 0.72, wood(OAK, 0.8), bevel=0.012)
        turn(0, 0.12, 0.85, [(0.3, 0), (0.3, 0.01)], mat(0xDDE3E6, 0.03, 1), 48, rx=pi / 2)
    vase(W / 2 - 0.25, 2.1, 0.82, 0.26, 0xB5532F)
    rug(0.2, 2.0, 2.5, 1.3, 0xEADFC8, 0x8E9BA5, scale=2.2)
    ball(0, 2.5, H - 0.1, 0.2, glow(0xFFDDB0, 3), 0.4)
    bulb(0, 2.5, H - 0.32, 24, 0xFFD9A8, 0.2)


def atelier():
    shell(mat(0xE6E1D6, 0.9), mat(0x9A8C7A, 0.7, look="planks"), back=mat(0xA5583F, 0.85, look="brick", scale=0.24, second=0xC7B7A2), skirt=None)
    easel = wood(PINE)
    for x, y, rz, c in ((-0.75, 3.0, 0.4, (0xD9772B, 0x27435A)), (1.1, 3.6, -0.5, (0x3E7C6B, 0xE8D8A8))):
        with place(x, y, rz):
            for s in (-1, 1):
                rod((s * 0.3, 0, 0), (s * 0.05, 0.12, 1.75), 0.016, easel)
            rod((0, 0.6, 0), (0, 0.13, 1.6), 0.016, easel)
            box(0, -0.02, 0.72, 0.7, 0.05, 0.03, easel)
            box(0, 0.01, 0.76, 0.82, 0.025, 0.95, mat(c[0], 0.7, look="paint", second=c[1], scale=1.6), bevel=0.002, rx=-0.08)
    with place(W / 2 - 0.45, 2.1, -pi / 2):
        table(1.7, 0.7, 0.8, PINE)
    for i in range(14):
        c = rnd.choice([0xC23B2B, 0xE5B733, 0x27435A, 0x3E7C6B, 0xE4DED0, 0xD9772B])
        turn(W / 2 - 0.45 + rnd.uniform(-0.24, 0.24), 2.1 + rnd.uniform(-0.75, 0.75), 0.8, [(0.035, 0), (0.035, rnd.uniform(0.08, 0.16))], mat(c, 0.4), 14)
    for i in range(7):
        w, h = rnd.uniform(0.5, 1.0), rnd.uniform(0.6, 1.2)
        box(-W / 2 + 0.12 + i * 0.05, 4.2 - 0.08 * i, 0, 0.03, w, h, mat(rnd.choice([0xEDE7DA, 0x6D8A93, 0xB9603A, 0xD8C9A3]), 0.8, look="paint", second=rnd.choice(SPINES), scale=1.4), ry=-0.14, bevel=0.002)
    picture(-0.9, 1.35, 0.9, 0.9, (0xE5B733, 0xC23B2B))
    picture(0.35, 1.2, 0.7, 1.1, (0x27435A, 0xE8D8A8))
    picture(1.35, 1.55, 0.6, 0.6, (0xEDE7DA, 0x20262C))
    plant(1.75, 4.5, 1.7, 0xE4DED0, 0x3E6B35, 30, 0.3)
    plant(-1.9, 1.2, 1.1)
    with place(0.35, 2.0, 2.6):
        legs(0.13, 0.13, 0.5, easel, 0.015, 0.04)
        turn(0, 0, 0.5, [(0.17, 0), (0.17, 0.035)], easel)
    rod((-1.6, 2.4, 2.3), (1.6, 2.4, 2.3), 0.012, mat(0x1C1C1C, 0.4))
    for x in (-1.2, 0, 1.2):
        turn(x, 2.4, 2.08, [(0.09, 0), (0.05, 0.16), (0.02, 0.2)], mat(0x1F2224, 0.4))
        turn(x, 2.4, 2.07, [(0.08, 0), (0.08, 0.005)], glow(0xFFE2B8, 25))
        area(x, 2.4, 2.05, 0.14, 0.14, 26, 0xFFE2B8)


def serra():
    shell(mat(0xDCE0D2, 0.9), mat(0xB9A88E, 0.7, look="tile", scale=0.4, second=0x8A7B66), back=mat(0x2F4F43, 0.8))
    for i, (x, y, h) in enumerate(((-1.8, 4.3, 2.0), (-1.1, 4.6, 1.4), (1.8, 4.4, 1.9), (1.2, 4.65, 1.3), (-1.95, 3.0, 1.2), (1.95, 2.9, 1.5), (-1.85, 1.7, 0.9), (1.9, 1.5, 0.8), (0.2, 4.7, 0.9))):
        plant(x, y, h, rnd.choice([0xB9694A, 0xE4DED0, 0x4E5B5E, 0x3F6B70]), rnd.choice([0x2F5A35, 0x3E6B35, 0x5E8A3E, 0x2B6B4A]), 24 + i % 3 * 6, rnd.uniform(0.18, 0.38))
    with place(0.15, 3.7):
        sofa(1.7, 0xD8CDB4, (0x5E8A3E, 0xD9772B))
    with place(0.1, 2.4):
        round_table(0.4, 0.45, OAK)
    vase(0.02, 2.4, 0.45, 0.18, 0xB5532F)
    rug(0.1, 2.7, 2.2, 2.0, 0xE7DCC2, 0xA8875A, scale=3)
    for j, z in enumerate((1.35, 1.8, 2.25)):
        box(-0.05, D - 0.13, z, 2.5, 0.22, 0.03, wood(OAK), bevel=0.004)
        for i in range(7):
            plant(-1.1 + i * 0.36, D - 0.14, 0.28 + 0.06 * ((i + j) % 3), rnd.choice([0xB9694A, 0xE4DED0, 0x3F6B70]), rnd.choice([0x5E8A3E, 0x2F5A35, 0x86A84F]), 12, 0.4, z=z + 0.03, droop=1.5)
    for i in range(16):
        t = i / 15
        x = -W / 2 + 0.2 + t * (W - 0.4)
        z = 2.5 - 0.5 * sin(pi * ((t * 3) % 1))
        ball(x, 2.6 + 0.6 * sin(t * 9), z, 0.03, glow(0xFFC36B, 40))
    bulb(0, 2.8, 2.2, 44, 0xFFC27A, 0.3)
    shade_lamp(1.25, 3.9, 0, 1.45, 0.18, 16)


def bambini():
    shell(mat(0xF0D98C, 0.88), mat(0xC9A173, 0.45, look="planks"), back=mat(0x7FB0B5, 0.88))
    rug(0.1, 2.5, 2.2, 2.0, 0xE97B5A, 0xF7E7C4, "check", 0.4)
    w = mat(0xF3EEE2, 0.5)
    with place(-1.45, 3.9):
        for z in (0.35, 1.45):
            box(0, 0, z, 1.0, 1.95, 0.1, w, bevel=0.02)
            box(0, 0, z + 0.1, 0.92, 1.88, 0.14, mat(0xEFE8DA, 0.9), bevel=0.05)
            cushion(0, -0.25, z + 0.17, 0.98, 1.35, 0.13, mat(0x33708A if z < 1 else 0xD9572B, 0.9, look="cloth"))
        for i in (-1, 1):
            for j in (-1, 1):
                box(i * 0.5, j * 0.98, 0, 0.07, 0.07, 1.95, w)
        box(0.5, 0, 1.72, 0.03, 1.9, 0.08, w)
        for i in range(5):
            box(0.55, -0.7, 0.3 + i * 0.28, 0.04, 0.36, 0.035, w)
    with place(1.35, D - 0.18):
        shelves(1.5, 1.35, 0.32, 0xF0E6D2, 3, 0.7)
    for i, c in enumerate((0xC23B2B, 0xE5B733, 0x2F7F8A, 0x5E8A3E, 0x8D6B8C, 0xD9772B)):
        box(0.55 + 0.17 * (i % 3), 2.3 + 0.12 * (i // 3), 0.02 + (0.14 if i == 4 else 0), 0.14, 0.14, 0.14, mat(c, 0.5), rz=0.4 * i)
    ball(-0.35, 1.7, 0.17, 0.16, mat(0xD9572B, 0.4, look="check", scale=0.12, second=0xF7E7C4))
    with place(1.7, 2.8, -pi / 2):
        table(1.0, 0.55, 0.58, 0xE7D2A8)
    shade_lamp(1.75, 3.1, 0.58, 0.42, 0.12, 10)
    with place(1.15, 2.75, pi / 2):
        chair(0xE97B5A)
    picture(1.3, 1.62, 0.6, 0.6, (0xE5B733, 0x33708A), frame=0xF3EEE2)
    picture(0.45, 1.5, 0.5, 0.7, (0xE97B5A, 0xF7E7C4), frame=0xF3EEE2)
    for i in range(5):
        ball(0.5 + 0.28 * cos(i * 1.3), 2.6 + 0.28 * sin(i * 1.3), 1.95 + 0.1 * (i % 3), 0.07, mat([0xC23B2B, 0xE5B733, 0x33708A, 0x5E8A3E, 0xF3EEE2][i], 0.5))
        rod((0.5 + 0.28 * cos(i * 1.3), 2.6 + 0.28 * sin(i * 1.3), 1.95), (0.5, 2.6, H), 0.003, mat(0x333333, 0.5))
    ball(0, 2.0, H - 0.12, 0.24, glow(0xFFE3B5, 3), 0.45)
    bulb(0, 2.0, H - 0.4, 42, 0xFFDDB0, 0.2)


def ufficio():
    shell(mat(0xDADCD8, 0.9), mat(0x59626A, 0.95, look="check", scale=0.5, second=0x4E565D), mat(0xE8EAEA, 0.95), skirt=0x3A3F43)
    ceiling_panels()
    for j, y in enumerate((1.35, 2.65, 3.95)):
        for x in (-1.2, 0.75):
            with place(x, y, 0):
                desk_set(1.5, 0xD8CDBB, rnd.choice([0x9CC4E8, 0xDCE8F0, 0x6F9FD0, 0xF0E9D8]))
        box(-0.22, y + 0.36, 0.45, 3.5, 0.035, 0.72, mat([0x5D7D86, 0x8B9A6B, 0x5D7D86][j], 0.95, look="cloth"), bevel=0.006)
    with place(W / 2 - 0.24, 4.2, -pi / 2):
        for i in range(3):
            box(-0.48 + i * 0.48, 0, 0, 0.46, 0.45, 1.3, mat(0xB9BDBB, 0.35, 0.5), bevel=0.006)
            for z in (0.2, 0.52, 0.84, 1.1):
                box(-0.48 + i * 0.48, -0.23, z, 0.16, 0.015, 0.02, mat(0x4A4E50, 0.4))
    plant(-1.95, 4.6, 1.5, 0x3A3F43)
    picture(0.3, 1.45, 1.6, 0.8, (0xF2F2EC, 0x9FB4BF), frame=0xA9ADAD)


def riunioni():
    shell(mat(0xE4E0D8, 0.9), mat(0x6E6A63, 0.95, look="cloth", scale=0.4), back=wood(0x8A5F3A, 0.4), skirt=0x3A3F43)
    box(0, 2.9, 0.7, 1.35, 3.1, 0.05, wood(0x4E3423, 0.6), bevel=0.02)
    for y in (2.0, 3.8):
        box(0, y, 0, 0.7, 0.12, 0.7, mat(0x2A2D30, 0.4, 0.6))
    for y in (1.75, 2.5, 3.25, 4.0):
        for s in (-1, 1):
            with place(s * 1.05, y + rnd.uniform(-0.06, 0.06), -s * pi / 2 + rnd.uniform(-0.3, 0.3)):
                office_chair(0x23282C)
    box(0, D - 0.05, 1.05, 1.9, 0.05, 1.08, mat(0x131517, 0.3), bevel=0.008)
    box(0, D - 0.078, 1.08, 1.84, 0.004, 1.02, glow(0x7FB2E0, 1.6), bevel=0)
    for i in range(4):
        box(-0.6 + i * 0.4, D - 0.083, 1.25, 0.22, 0.003, 0.15 + 0.14 * i, glow(0xF4F8FF, 2.4), bevel=0)
    for y in (2.0, 2.9, 3.8):
        box(rnd.uniform(-0.3, 0.3), y, 0.75, 0.22, 0.3, 0.008, mat(0xF4F1EA, 0.8), rz=rnd.uniform(-0.6, 0.6), bevel=0)
        turn(rnd.choice([-1, 1]) * 0.45, y + 0.2, 0.75, [(0.03, 0), (0.035, 0.1)], mat(0xDDE6E8, 0.1), 14)
    box(0, 2.9, 2.25, 0.09, 2.4, 0.07, mat(0x1F2224, 0.4))
    box(0, 2.9, 2.243, 0.07, 2.36, 0.008, glow(0xFFF0D8, 18), bevel=0)
    area(0, 2.9, 2.23, 0.1, 2.3, 85, 0xFFEBCF)
    for s in (-1, 1):
        rod((0, 2.9 + s, 2.3), (0, 2.9 + s, H), 0.004, mat(0x1F2224, 0.4))
    plant(1.9, 4.5, 1.4, 0x3A3F43)
    picture(2.9, 1.2, 1.7, 1.0, (0xF2F2EC, 0xC8B898), "left", 0xC9C9C4)


def direzione():
    shell(mat(0x3E4A4E, 0.85), mat(0x7B5636, 0.3, look="planks"), back=wood(0x5F3E27, 0.5), skirt=0x2A2320)
    rug(0, 2.9, 3.0, 2.6, 0xB7A88C, 0x5A6468, scale=0.9)
    with place(0.1, 3.2):
        table(1.9, 0.85, 0.75, 0x3F2A1C, 0.06, 0.035)
    screen(-0.45, 3.25, 0.75, 0.6, 0xBFD6EA, pi + 0.4)
    shade_lamp(0.8, 3.3, 0.75, 0.46, 0.14, 15, 0xFFD39A)
    box(0.25, 3.05, 0.75, 0.3, 0.22, 0.03, mat(0xF2EFE8, 0.8), rz=0.2)
    with place(0.1, 3.95, 0):
        office_chair(0x4A2C22)
    for x in (-0.55, 0.65):
        with place(x, 2.0, pi + rnd.uniform(-0.3, 0.3)):
            armchair(0x6E7C74)
    with place(0, D - 0.18):
        shelves(3.4, 2.3, 0.32, 0x4E3423, 6, 0.6)
    with place(-W / 2 + 0.5, 3.4, pi / 2):
        sofa(1.7, 0x2F3B40, (0xC58B3C,))
    picture(3.4, 1.35, 1.2, 0.8, (0xD9C48C, 0x33566B), "left", 0xC7A25B)
    picture(3.0, 1.2, 0.9, 1.15, (0xC23B2B, 0xEDE7DA), "right")
    plant(1.95, 4.3, 1.6, 0xE4DED0, 0x2F5A35, 24, 0.34)
    for x in (-1.3, 0, 1.3):
        for y in (1.4, 2.9, 4.3):
            turn(x, y, H - 0.012, [(0.05, 0), (0.05, 0.01)], glow(0xFFE2B8, 30), 20)
            area(x, y, H - 0.03, 0.09, 0.09, 13, 0xFFE2B8)


def corridoio():
    shell(mat(0xC9CEC6, 0.9), mat(0x8E8A80, 0.35, look="tile", scale=0.6, second=0x77736A), mat(0xE4E6E4, 0.95), skirt=0x4A4F50)
    for y in (1.3, 2.9, 4.2):
        door(y, 0x9A7450, "left")
        door(y, 0x9A7450, "right")
    door(0.9, 0x5D7D86)
    box(-0.9, D - 0.25, 0, 0.9, 0.42, 1.0, mat(0xB9BDBB, 0.4, 0.4), bevel=0.01)
    box(-0.9, D - 0.25, 1.0, 0.5, 0.4, 0.28, mat(0xE2E2DC, 0.5), bevel=0.02)
    for y in (0.9, 2.5, 4.1):
        box(0, y, H - 0.03, 0.3, 1.1, 0.02, glow(0xF2F8FF, 8), bevel=0)
        area(0, y, H - 0.05, 0.3, 1.1, 32, 0xF2F8FF)
    for y in (1.4, 2.0, 2.6):
        with place(-1.0, y, pi / 2):
            chair(0x4A5F6A)
    plant(1.7, 0.9, 1.2, 0x3A3F43)
    box(0.9, D - 0.06, 2.22, 0.36, 0.04, 0.16, glow(0x3FD07A, 4), bevel=0.004)


def tatami():
    shell(mat(0xC9B48A, 0.95, look="stone", scale=2, second=0xBBA478), wood(DARK), wood(0xB98F5C, 0.5), skirt=None)
    straw = mat(0xB9B27A, 0.9, look="cloth", scale=0.6, second=0xA59E66)
    edge = mat(0x2F4033, 0.9)
    for i, (x, y, w, d) in enumerate(((-1.55, 1.35, 1.5, 2.6), (0.0, 0.72, 1.55, 1.38), (1.55, 1.35, 1.5, 2.6), (0.0, 2.1, 1.55, 1.3), (-1.16, 3.35, 2.26, 1.36), (1.16, 3.35, 2.26, 1.36), (0, 4.5, 4.6, 0.9))):
        box(x, y, 0, w, d, 0.05, straw, bevel=0.003)
        a = d > w
        for s in (-1, 1):
            box(x + (s * (w / 2 - 0.015) if a else 0), y + (0 if a else s * (d / 2 - 0.015)), 0.002, 0.03 if a else w, d if a else 0.03, 0.0495, edge, bevel=0)
    post = wood(0x7A5230, 0.7)
    for x in (-W / 2 + 0.06, -0.55, W / 2 - 0.06):
        box(x, D - 0.55, 0, 0.11, 0.11, H, post)
    box(0, D - 0.55, 2.0, W, 0.09, 0.1, post)
    box(-1.45, D - 0.28, 0.05, 1.7, 0.55, 0.12, post, bevel=0.01)
    box(-1.45, D - 0.03, 0.62, 0.5, 0.02, 1.25, mat(0xEFE6D0, 0.9, look="paint", second=0x4A4A44, scale=1.7), bevel=0)
    vase(-0.95, D - 0.3, 0.17, 0.26, 0x4E5B5E)
    for i in range(4):
        rod((-0.95, D - 0.3, 0.4), (-0.95 + 0.12 * (i - 1.2), D - 0.33, 0.75 + 0.08 * i), 0.006, post)
        ball(-0.95 + 0.12 * (i - 1.2), D - 0.33, 0.75 + 0.08 * i, 0.035, mat(0xD98A9A, 0.8))
    paper = mat(0xF3EDDD, 0.9)
    for x in (0.1, 1.3):
        box(x + 0.35, D - 0.56, 0.05, 1.16, 0.03, 1.95, paper, bevel=0)
        for i in range(4):
            box(x - 0.23 + i * 0.387, D - 0.585, 0.05, 0.02 if 0 < i < 3 else 0.045, 0.02, 1.95, post, bevel=0)
        for i in range(6):
            box(x + 0.35, D - 0.585, 0.05 + i * 0.38, 1.16, 0.02, 0.018 if 0 < i < 5 else 0.05, post, bevel=0)
    with place(0.1, 2.7, 0, 0.05):
        table(1.15, 0.8, 0.34, 0x5A2F1E, 0.04, 0.03)
    turn(0.0, 2.7, 0.39, [(0.05, 0), (0.09, 0.05), (0.08, 0.1), (0.03, 0.12)], mat(0x2B3A3A, 0.4))
    for x in (-0.25, 0.35):
        turn(x, 2.55, 0.39, [(0.025, 0), (0.035, 0.06)], mat(0xC9BFA9, 0.4), 16)
    for x, y in ((0.1, 2.0), (0.1, 3.4), (-0.85, 2.7), (1.05, 2.7)):
        cushion(x, y, 0.045, 0.56, 0.56, 0.1, mat(0x3B4F72, 0.9, look="cloth"))
    for s in (-1, 1):
        box(1.75 + s * 0.13, 4.0, 0.05, 0.02, 0.28, 0.72, post, bevel=0.003)
    box(1.75, 4.0, 0.1, 0.24, 0.24, 0.62, glow(0xFFCB85, 3.4), bevel=0.004)
    bulb(1.45, 3.75, 0.7, 12, 0xFFC27A, 0.12)
    rod((0.1, 2.7, 2.2), (0.1, 2.7, H), 0.005, edge)
    box(0.1, 2.7, 1.98, 0.46, 0.46, 0.2, glow(0xFFDDB0, 3.4), bevel=0.01)
    bulb(0.1, 2.7, 1.8, 30, 0xFFD39A, 0.16)


def monolocale():
    shell(mat(0xEDEAE2, 0.9), mat(0xC4A67C, 0.4, look="planks"))
    box(1.75, D - 0.35, 0.08, 1.05, 0.65, 0.8, mat(0xE9E9E4, 0.4), bevel=0.01)
    box(1.75, D - 0.35, 0.88, 1.08, 0.68, 0.03, mat(0xB9BDBB, 0.25, 0.9))
    box(1.75, D - 0.2, 1.55, 1.05, 0.34, 0.65, mat(0xE9E9E4, 0.4), bevel=0.01)
    turn(1.6, D - 0.35, 0.91, [(0.09, 0), (0.1, 0.12), (0.02, 0.15)], mat(0xC23B2B, 0.3))
    box(0.75, D - 0.35, 0, 0.6, 0.62, 1.55, mat(0xD9DEDC, 0.3), bevel=0.03)
    door(-0.35, 0xC9A97A)
    box(-1.65, 3.2, 0.12, 1.05, 2.05, 0.2, wood(PINE, 0.8), bevel=0.02)
    box(-1.65, 3.2, 0.3, 1.0, 1.98, 0.16, mat(0xEFEBE0, 0.9), bevel=0.05)
    cushion(-1.65, 2.95, 0.4, 1.12, 1.5, 0.14, mat(0x7F98A6, 0.9, look="cloth"))
    cushion(-1.65, 4.0, 0.46, 0.7, 0.36, 0.15, mat(0xF3EFE4, 0.9))
    rug(0.4, 2.4, 1.7, 1.7, 0xE1D6BF, 0xC1B394, scale=3)
    with place(0.4, 2.4):
        round_table(0.38, 0.36, PINE)
    turn(0.3, 2.4, 0.36, [(0.03, 0), (0.04, 0.08)], mat(0x3F6B70, 0.4), 16)
    box(0.5, 2.45, 0.36, 0.3, 0.21, 0.015, mat(0xA9ADAD, 0.3, 0.7), rz=0.3)
    cushion(0.45, 1.6, 0.02, 0.55, 0.55, 0.14, mat(0xD9A05A, 0.9))
    with place(W / 2 - 0.22, 2.4, -pi / 2):
        box(0, 0, 0.05, 1.4, 0.38, 0.42, wood(PINE, 0.8), bevel=0.01)
    with place(W / 2 - 0.2, 2.4, -pi / 2, 0.47):
        box(0, 0, 0.06, 1.05, 0.04, 0.6, mat(0x141618, 0.3), bevel=0.008)
        box(0, -0.022, 0.08, 1.01, 0.003, 0.56, glow(0x6FA6E8, 2.2), bevel=0)
    rod((-1.0, 1.2, 2.35), (-W / 2, 1.2, 2.35), 0.012, mat(0xB9BDBB, 0.3, 0.9))
    for i, c in enumerate((0x33424F, 0xE4DED0, 0xB5533C, 0x7FA99B, 0x20262C)):
        box(-1.1 - i * 0.2, 1.2, 1.35, 0.05, 0.42, 0.95, mat(c, 0.95, look="cloth"), bevel=0.02)
    plant(1.0, 3.8, 0.7, 0xE4DED0)
    picture(2.7, 1.3, 0.7, 0.5, (0xD98A9A, 0xEDE7DA), "left", 0xCFA878)
    ball(0.2, 2.6, H - 0.07, 0.24, glow(0xFFF2DC, 3.4), 0.3)
    bulb(0.2, 2.6, H - 0.3, 46, 0xFFEBD0, 0.2)


def caffe():
    shell(mat(0x2F4A45, 0.85), mat(0xC9BBA3, 0.4, look="check", scale=0.6, second=0x6E5B48), back=mat(0xE4DED0, 0.2, look="tile", scale=0.15, second=0x9A9488))
    box(0.55, 3.55, 0, 3.0, 0.55, 1.02, wood(0x7A5033, 0.6), bevel=0.012)
    box(0.55, 3.5, 1.02, 3.12, 0.72, 0.045, mat(0xE6E1D8, 0.2, look="stone", second=0xBBB4A8), bevel=0.012)
    box(1.35, 3.5, 1.065, 0.7, 0.48, 0.42, mat(0xC9CDCC, 0.2, 0.95), bevel=0.04)
    box(0.1, 3.5, 1.065, 0.8, 0.42, 0.34, mat(0xDDE6E8, 0.05), bevel=0.01)
    for i in range(9):
        ball(-0.2 + (i % 5) * 0.15, 3.42 + (i // 5) * 0.12, 1.44, 0.05, mat(rnd.choice([0xC98A4B, 0x7A4A28, 0xE5C07A]), 0.7), 0.6)
    for z in (1.35, 1.75, 2.15):
        box(0.55, D - 0.14, z, 3.0, 0.24, 0.035, wood(0x7A5033), bevel=0.004)
        for k in range(4):
            goods(-0.85 + k * 0.73, -0.2 + k * 0.73, D - 0.14, z + 0.035, 0.3)
    box(-1.6, D - 0.03, 1.1, 1.0, 0.04, 1.3, mat(0x1E2422, 0.9), bevel=0.01)
    for i in range(7):
        box(-1.62 + rnd.uniform(-0.05, 0.05), D - 0.053, 1.22 + i * 0.15, rnd.uniform(0.4, 0.75), 0.004, 0.03, mat(0xE9E6DA, 0.9), bevel=0)
    for x, y in ((-1.35, 1.6), (0.3, 1.75), (1.6, 1.5), (-1.45, 3.0)):
        with place(x, y):
            round_table(0.32, 0.72, 0x3A2A20)
        turn(x + 0.08, y, 0.72, [(0.03, 0), (0.04, 0.06)], mat(0xF4F0E6, 0.3), 16)
        for a in (0.4, pi + 0.2):
            with place(x + 0.52 * cos(a), y + 0.52 * sin(a), a - pi / 2):
                chair(0x5A3822)
    for x in (-0.6, 0.55, 1.7):
        pendant(x, 3.4, 1.85, 0.16, 30, metal=0xC48A32)
    for x in (-1.3, 0.4):
        pendant(x, 1.7, 2.05, 0.13, 20, dome=False)
    plant(-1.95, 4.2, 1.5, 0xE4DED0)


def bottega():
    shell(mat(0xE9DFC9, 0.88), mat(0x8A5F3A, 0.4, look="planks"), skirt=0x5A3822)
    for s, r in ((-1, pi / 2), (1, -pi / 2)):
        with place(s * (W / 2 - 0.18), 2.6, r):
            shelves(4.2, 2.25, 0.34, 0x8A5F3A, 6, stock=goods)
    with place(0, D - 0.18):
        shelves(2.9, 2.25, 0.34, 0x8A5F3A, 6, stock=goods)
    with place(0, 3.6):
        box(0, 0, 0, 1.7, 0.6, 0.95, mat(0x33566B, 0.6), bevel=0.012)
        box(0, 0, 0.95, 1.82, 0.7, 0.04, wood(0x6A4329), bevel=0.01)
    box(0.5, 3.6, 0.99, 0.34, 0.3, 0.22, mat(0x2A2D30, 0.4), bevel=0.02)
    vase(-0.5, 3.6, 0.99, 0.3, 0xE4DED0)
    with place(0, 1.9):
        table(1.6, 0.85, 0.78, 0xB08A5A)
    for i in range(16):
        x, y = -0.65 + (i % 8) * 0.185, 1.75 + (i // 8) * 0.32
        box(x, y, 0.78, 0.13, 0.2, 0.05 + 0.05 * (i % 3), mat(rnd.choice(SPINES + [0xF0E6D0]), 0.7), bevel=0.004)
    for x in (-1.1, 0, 1.1):
        for y in (1.7, 3.5):
            pendant(x, y, 2.2, 0.13, 20, metal=0xE4DED0)


ROOMS = [salotto, biblioteca, cucina, pranzo, camera, atelier, serra, bambini, ufficio, riunioni, direzione, corridoio, tatami, monolocale, caffe, bottega]


# --------------------------------------------------------------- photographs
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cache.clear()
    lamps.clear()


def shoot(name):
    S = bpy.context.scene
    S.render.engine = "CYCLES"
    P = bpy.context.preferences.addons["cycles"].preferences
    try:
        P.compute_device_type = "METAL"
        P.get_devices()
        for d in P.devices:
            d.use = d.type == "METAL"
        S.cycles.device = "GPU"
    except TypeError:
        pass
    c = bpy.data.cameras.new("c")
    c.sensor_fit = "HORIZONTAL"
    c.angle = 2 * math.atan(W / 2 / BACK)
    c.clip_start = BACK - 0.02  # the opening itself is the first thing seen
    o = bpy.data.objects.new("c", c)
    S.collection.objects.link(o)
    o.location, o.rotation_euler = (0, -BACK, H / 2), (pi / 2, 0, 0)
    S.camera = o
    r = S.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = PX, PY, 100
    r.pixel_aspect_y = (H / W) / (PY / PX)
    r.image_settings.file_format = "OPEN_EXR"
    r.image_settings.color_depth = "16"
    S.cycles.samples = SAMPLES
    S.cycles.use_denoising = True
    S.cycles.max_bounces = 10
    S.cycles.sample_clamp_indirect = 8
    S.view_settings.view_transform = "Raw"
    # The wall around the window: light passes the opening, the camera ignores it.
    white = mat(0xD8D4CA, 0.9)
    keep = [box(s * (W / 2 - 0.35), -0.06, 0, 0.7, 0.12, H, white, bevel=0) for s in (-1, 1)]
    keep += [box(0, -0.06, 0, W, 0.12, 0.5, white, bevel=0), box(0, -0.06, H - 0.3, W, 0.12, 0.3, white, bevel=0)]
    for k in keep:
        k.visible_camera = False
    w = bpy.data.worlds.new("w")
    S.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")

    def render(path):
        r.filepath = path
        bpy.ops.render.render(write_still=True)

    def switch(on):
        for l, p in lamps:
            if hasattr(l, "energy"):
                l.energy = p if on else 0
            else:
                l.default_value = p if on else 0

    things = [o for o in S.objects if o.type in {"MESH", "CURVE", "SURFACE", "FONT"}]
    for i, o in enumerate(things):
        o.pass_index = i + 1
    # ROOMS_STAGE=numbers, then ROOMS_STAGE=walls once <name>-free.json names the
    # objects a photograph shows as furniture (tools/rooms_layers.py).
    if STAGE == "numbers":
        return numbers(S, r, switch, render, f"{OUT}/{name}-numbers.exr")
    if STAGE == "walls":
        free = set(json.load(open(f"{OUT}/{name}-free.json")))
        for o in things:
            o.hide_render = o.pass_index in free
        return distance(S, r, switch, render, f"{OUT}/{name}-walls.exr")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (1, 1, 1, 1), 1.0
    switch(False)
    render(f"{OUT}/{name}-day.exr")
    bg.inputs[1].default_value = 0
    switch(True)
    render(f"{OUT}/{name}-lamps.exr")
    distance(S, r, switch, render, f"{OUT}/{name}-depth.exr")


# Distance behind the glass, 0 at the opening and 1 at the back wall.
def distance(S, r, switch, render, path):
    z = bpy.data.materials.new("z")
    z.use_nodes = True
    t = z.node_tree
    t.nodes.clear()
    cam, m1, em, out = (t.nodes.new(k) for k in ("ShaderNodeCameraData", "ShaderNodeMapRange", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    m1.inputs[1].default_value, m1.inputs[2].default_value = BACK, BACK + D
    t.links.new(cam.outputs["View Z Depth"], m1.inputs[0])
    t.links.new(m1.outputs[0], em.inputs[0])
    t.links.new(em.outputs[0], out.inputs[0])
    S.view_layers[0].material_override = z
    switch(False)
    S.cycles.samples, S.cycles.use_denoising = 1, False
    S.cycles.filter_width = 0.01
    render(path)


# Which object stands at each pixel: its number, one sample, no light.
def numbers(S, r, switch, render, path):
    z = bpy.data.materials.new("n")
    z.use_nodes = True
    t = z.node_tree
    t.nodes.clear()
    info, em, out = (t.nodes.new(k) for k in ("ShaderNodeObjectInfo", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    t.links.new(info.outputs["Object Index"], em.inputs["Strength"])
    t.links.new(em.outputs[0], out.inputs[0])
    S.view_layers[0].material_override = z
    switch(False)
    S.cycles.samples, S.cycles.use_denoising = 1, False
    S.cycles.filter_width = 0.01
    render(path)


for i, build in enumerate(ROOMS):
    if WANTED and build.__name__ not in WANTED:
        continue
    reset()
    rnd.seed(100 + i)
    build()
    shoot(build.__name__)
    print("ROOM", i, build.__name__, flush=True)


# ------------------------------------------------------------------- sheets
# One column of rooms per light, in the order of ROOMS, ready for cwebp.
def load(path):
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = "Non-Color"
    a = np.empty(PX * PY * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(PY, PX, 4)[::-1, :, :3]


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def save(a, path):
    h, w = a.shape[:2]
    im = bpy.data.images.new("s", w, h, alpha=False)
    im.colorspace_settings.name = "Non-Color"
    b = np.ones((h, w, 4), np.float32)
    b[..., :3] = a[::-1]
    im.pixels.foreach_set(b.ravel())
    im.filepath_raw, im.file_format = path, "PNG"
    im.save()
    bpy.data.images.remove(im)


have = [b.__name__ for b in ROOMS if os.path.exists(f"{OUT}/{b.__name__}-depth.exr")]
if STAGE:
    one = {"numbers": lambda a: np.rint(a[..., 0]).astype(np.uint16), "walls": lambda a: a[..., 0].astype(np.float16)}[STAGE]
    np.savez_compressed(f"{OUT}/{STAGE}.npz", **{n: one(load(f"{OUT}/{n}-{STAGE}.exr")) for n in have})
    have = []
sheets = {"day": [], "lamps": [], "depth": []}
for n in have:
    for k in ("day", "lamps"):
        a = load(f"{OUT}/{n}-{k}.exr")
        # Same exposure for every room: the middle of the picture lands on the
        # same value, whatever its lamps or the depth of its shadows.
        lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        key = float(np.exp(np.mean(np.log(lum + 1e-3))))
        a = a * ({"day": 0.13, "lamps": 0.12}[k] / key)
        over = np.maximum(a - 0.6, 0)
        a = a - over + 0.4 * over / (over + 0.4)
        sheets[k].append(srgb(a))
        print("KEY", n, k, round(key, 4))
    sheets["depth"].append(np.clip(load(f"{OUT}/{n}-depth.exr"), 0, 1))
for k, v in sheets.items():
    if v:
        save(np.concatenate(v), f"{OUT}/{k}.png")
