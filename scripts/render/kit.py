"""Shared Blender helpers for the Secret Santa sample imagery.

Every picture in public/images is an original render made by the scripts in
this folder, so there is no third-party licence to track. See README.md.
"""
import math
import random

import bpy
from mathutils import Matrix, Vector

PI = math.pi


# --- Scene ------------------------------------------------------------------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    random.seed(7)


def lin(h):
    """#rrggbb -> linear RGBA."""
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c) + (1,)


MATS = {}


def mat(color, rough=0.5, metal=0.0, coat=0.0, trans=0.0, ior=1.45, emit=0.0, sheen=0.0, bump=0.0, bump_scale=60, sss=0.0):
    key = (color, rough, metal, coat, trans, ior, emit, sheen, bump, bump_scale, sss)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(f"m{len(MATS)}")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["IOR"].default_value = ior
    b.inputs["Sheen Weight"].default_value = sheen
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.2, 0.08, 0.05)
    if emit:
        b.inputs["Emission Color"].default_value = lin(color)
        b.inputs["Emission Strength"].default_value = emit
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = bump_scale
        n.inputs["Detail"].default_value = 4
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.03
        tc = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    MATS[key] = m
    return m


def stripes(c1, c2, scale=3.0, axis="X", rough=0.6, sheen=0.0, c3=None, coat=0.0):
    """Two (or plaid three) colour bands in object space."""
    m = bpy.data.materials.new("stripes")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Coat Weight"].default_value = coat
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])

    def band(ax, sc, duty):
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = sc
        nt.links.new(sep.outputs[ax], mul.inputs[0])
        fr = nt.nodes.new("ShaderNodeMath")
        fr.operation = "FRACT"
        nt.links.new(mul.outputs[0], fr.inputs[0])
        gt = nt.nodes.new("ShaderNodeMath")
        gt.operation = "GREATER_THAN"
        gt.inputs[1].default_value = duty
        nt.links.new(fr.outputs[0], gt.inputs[0])
        return gt.outputs[0]

    def mix(fac, a, col):
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        nt.links.new(fac, mx.inputs["Factor"])
        if isinstance(a, tuple):
            mx.inputs[6].default_value = a
        else:
            nt.links.new(a, mx.inputs[6])
        mx.inputs[7].default_value = col
        return mx.outputs[2]

    out = mix(band(axis, scale, 0.5), lin(c1), lin(c2))
    if c3:
        out = mix(band("Y" if axis == "X" else "X", scale, 0.78), out, lin(c3))
    nt.links.new(out, b.inputs["Base Color"])
    return m


# --- Primitives ---------------------------------------------------------------
def _finish(o, m, bevel=0.0, smooth=True, seg=4, sub=0):
    if m:
        o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = seg
        md.limit_method = "ANGLE"
        md.angle_limit = math.radians(40)
    if sub:
        md = o.modifiers.new("s", "SUBSURF")
        md.levels = md.render_levels = sub
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
        if not sub:
            md = o.modifiers.new("wn", "WEIGHTED_NORMAL")
            md.keep_sharp = True
    return o


def box(size, loc=(0, 0, 0), m=None, bevel=0.03, rot=(0, 0, 0), seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, m, bevel, seg=seg)


def cyl(r, h, loc=(0, 0, 0), m=None, bevel=0.02, rot=(0, 0, 0), r2=None, v=72):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=v)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, location=loc, rotation=rot, vertices=v)
    return _finish(bpy.context.object, m, bevel)


def ball(r, loc=(0, 0, 0), m=None, scale=(1, 1, 1), rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, rotation=rot, segments=seg, ring_count=seg // 2)
    o = bpy.context.object
    o.scale = scale
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def ring(R, r, loc=(0, 0, 0), m=None, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=96, minor_segments=20
    )
    o = bpy.context.object
    o.scale = scale
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tube(points, r, m, closed=False, taper=None, res=8):
    """Smooth tube through points."""
    cu = bpy.data.curves.new("t", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 5
    cu.resolution_u = res
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1)
        if taper:
            sp.points[i].radius = taper[i]
    sp.use_endpoint_u = not closed
    sp.use_cyclic_u = closed
    sp.order_u = 4
    o = bpy.data.objects.new("t", cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    return o


def poly(points, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02):
    """Extruded flat polygon (points in local XY)."""
    me = bpy.data.meshes.new("p")
    me.from_pydata([(x, y, 0) for x, y in points], [], [list(range(len(points)))])
    o = bpy.data.objects.new("p", me)
    bpy.context.collection.objects.link(o)
    s = o.modifiers.new("sol", "SOLIDIFY")
    s.thickness = depth
    s.offset = 0
    o.location = loc
    o.rotation_euler = rot
    return _finish(o, m, bevel, smooth=False)


def star(r, depth, m, loc=(0, 0, 0), rot=(PI / 2, 0, 0), inner=0.45, n=5, bevel=0.02):
    pts = []
    for i in range(n * 2):
        a = PI / 2 + i * PI / n
        k = r if i % 2 == 0 else r * inner
        pts.append((k * math.cos(a), k * math.sin(a)))
    return poly(pts, depth, m, loc, rot, bevel)


def lathe(profile, m, loc=(0, 0, 0), rot=(0, 0, 0), sub=1):
    """Revolve (radius, z) profile about Z."""
    n = 64
    v, f = [], []
    for r, z in profile:
        for i in range(n):
            a = 2 * PI * i / n
            v.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(n):
            k = (i + 1) % n
            f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    me = bpy.data.meshes.new("l")
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new("l", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    return _finish(o, m, sub=sub)


def text(s, size, m, loc=(0, 0, 0), rot=(PI / 2, 0, 0), depth=0.01):
    cu = bpy.data.curves.new("x", "FONT")
    cu.body = s
    cu.size = size
    cu.extrude = depth
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    o = bpy.data.objects.new("x", cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    cu.materials.append(m)
    return o


def group(objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """Parent objects to an empty and place it."""
    e = bpy.data.objects.new("g", None)
    bpy.context.collection.objects.link(e)
    for o in objs:
        if o.parent is None:
            o.parent = e
    e.location, e.rotation_euler, e.scale = loc, rot, (scale,) * 3
    return e


class collect:
    """`with collect() as c:` gathers every object made inside the block."""

    def __enter__(self):
        self.before = set(bpy.data.objects)
        self.objs = []
        return self

    def __exit__(self, *_):
        self.objs = [o for o in bpy.data.objects if o not in self.before]

    def place(self, **kw):
        return group([o for o in self.objs if o.parent is None], **kw)


# --- Festive props --------------------------------------------------------------
RED, GREEN, GOLD, CREAM = "#a5121f", "#0f4a30", "#d9a441", "#f3e6d0"


def gold(rough=0.22):
    return mat("#e0a83e", rough, 1.0)


def strip(points, width, thick, m, axis=(0, 1, 0), closed=False, sub=2):
    """Flat ribbon that follows points with its width along `axis`."""
    ax = Vector(axis).normalized() * width / 2
    v, f = [], []
    for p in points:
        v += [tuple(Vector(p) - ax), tuple(Vector(p) + ax)]
    n = len(points)
    for i in range(n if closed else n - 1):
        k = (i + 1) % n
        f.append((2 * i, 2 * i + 1, 2 * k + 1, 2 * k))
    me = bpy.data.meshes.new("st")
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new("st", me)
    bpy.context.collection.objects.link(o)
    so = o.modifiers.new("so", "SOLIDIFY")
    so.thickness = thick
    so.offset = 0
    be = o.modifiers.new("be", "BEVEL")
    be.width = min(thick, width) * 0.3
    be.segments = 2
    return _finish(o, m, sub=sub)


def ribbon_bow(m, z, s=1.0, loc=(0, 0)):
    x, y = loc
    for tilt, k in ((0.25, 1.0), (0.25 + PI / 2, 0.78)):
        for sx in (0, PI):
            pts = []
            for i in range(11):
                t = i / 10
                a = -0.5 + t * (2 * PI - 0.0) - PI + 0.5
                r = 0.27 + 0.27 * math.cos(a)
                px = k * s * (0.54 * (1 - abs(2 * t - 1) ** 2.2))
                pz = k * s * (0.2 * math.sin(2 * PI * t) * -1 + 0.34 * (px / (k * s)))
                pts.append((px, 0, pz + 0.02 * s))
            o = strip(pts, 0.2 * s * k, 0.016 * s, m)
            o.location = (x, y, z + 0.05 * s)
            o.rotation_euler = (0, 0, tilt + sx)
    for a in (-1.15, -0.45, 2.3):
        pts = [(0.0, 0, 0.07 * s), (0.2 * s, 0, 0.1 * s), (0.42 * s, 0, 0.035 * s), (0.6 * s, 0, 0.05 * s)]
        o = strip(pts, 0.15 * s, 0.014 * s, m)
        o.location = (x, y, z)
        o.rotation_euler = (0, 0, a)
    ball(0.1 * s, (x, y, z + 0.1 * s), m, (1, 1, 0.8))


def flat_ribbon(points, width, thick, m):
    d = Vector(points[-1]) - Vector(points[0])
    ax = Vector((-d.y, d.x, 0)) if abs(d.x) + abs(d.y) > 1e-4 else Vector((0, 1, 0))
    return strip(points, width, thick, m, ax)


def gift(size, paper, ribbon, loc=(0, 0, 0), rz=0.0, bow=1.0):
    """A wrapped present standing on z = loc.z."""
    w, d, h = size
    with collect() as c:
        box((w, d, h * 0.8), (0, 0, h * 0.4), paper, 0.02)
        box((w * 1.05, d * 1.05, h * 0.24), (0, 0, h * 0.88), paper, 0.025)
        t = 0.012
        rw = min(w, d) * 0.17
        for dx, dy in ((rw, d), (w, rw)):
            box((dx if dx == rw else w + t, dy if dy == rw else d + t, h * 0.8), (0, 0, h * 0.4), ribbon, 0.004)
            box((dx if dx == rw else w * 1.05 + t, dy if dy == rw else d * 1.05 + t, h * 0.24 + t),
                (0, 0, h * 0.88), ribbon, 0.006)
        if bow:
            ribbon_bow(ribbon, h * 1.01, bow * min(w, d))
    return c.place(loc=loc, rot=(0, 0, rz))


def bauble(r, color, loc, m=None, cap=True):
    ball(r, loc, m or mat(color, 0.12, 0.55, coat=1.0))
    if cap:
        x, y, z = loc
        cyl(r * 0.2, r * 0.22, (x, y, z + r * 1.04), gold(), 0.01)
        ring(r * 0.12, r * 0.03, (x, y, z + r * 1.24), gold(), (PI / 2, 0, 0))


def candy_cane(loc, s=1.0, rz=0.0, lean=0.0):
    pts = [(0, 0, 0), (0, 0, 0.45), (0, 0, 0.95), (0.02, 0, 1.25), (0.22, 0, 1.42), (0.42, 0, 1.25), (0.42, 0, 1.08)]
    with collect() as c:
        tube(pts, 0.075, mat("#fbf6ee", 0.25, coat=1.0))
        # helical stripe
        path = []
        L = 46
        for i in range(L):
            t = i / (L - 1)
            if t < 0.72:
                p, ax = Vector((0, 0, t / 0.72 * 1.2)), 0
            else:
                a = (t - 0.72) / 0.28 * PI
                p, ax = Vector((0.21 - 0.21 * math.cos(a), 0, 1.2 + 0.21 * math.sin(a))), a
            n1 = Vector((math.cos(ax), 0, -math.sin(ax)))
            n2 = Vector((0, 1, 0))
            w = t * 2 * PI * 5.5
            path.append(p + (n1 * math.cos(w) + n2 * math.sin(w)) * 0.056)
        tube([tuple(p) for p in path], 0.032, mat(RED, 0.25, coat=1.0), res=6)
    return c.place(loc=loc, rot=(0, lean, rz), scale=s)


def sprig(loc, rz=0.0, s=1.0, berries=True):
    """Small fir sprig lying on the ground."""
    needle = mat("#1d5a38", 0.6)
    with collect() as c:
        for b in range(3):
            a0 = (b - 1) * 0.55
            L = 0.75 if b == 1 else 0.55
            for i in range(26):
                t = 0.08 + i / 26 * L
                for sd in (-1, 1):
                    a = a0 + sd * 0.75
                    ln = 0.17 * (1.15 - t)
                    x, y = t * math.cos(a0), t * math.sin(a0)
                    o = cyl(0.011, ln, (x + math.cos(a) * ln / 2, y + math.sin(a) * ln / 2, 0.05 + 0.03 * (i % 3)),
                            needle, 0, (0, PI / 2 - 0.12, a), r2=0.003, v=6)
            tube([(0, 0, 0.05), (L / 2 * math.cos(a0), L / 2 * math.sin(a0), 0.07), (L * math.cos(a0), L * math.sin(a0), 0.06)],
                 0.014, mat("#5b3b22", 0.8))
        if berries:
            for x, y in ((0.02, 0.08), (0.09, -0.05), (-0.07, -0.02)):
                ball(0.062, (x, y, 0.09), mat("#b5121e", 0.2, coat=1.0), seg=24)
    return c.place(loc=loc, rot=(0, 0, rz), scale=s)


def fir_tree(h=3.2, r=1.15, loc=(0, 0, 0), decorated=True, snow=False):
    """Dense stylised fir made from drooping needle clumps."""
    rnd = random.Random(3)
    greens = [mat("#12492f", 0.65), mat("#1a5c3b", 0.65), mat("#0d3a26", 0.7)]
    me = [bpy.data.meshes.new(f"cl{i}") for i in range(3)]
    for k, m_ in enumerate(me):
        v, f = [], []
        for i in range(16):
            a = rnd.uniform(-1.0, 1.0)
            e = rnd.uniform(-0.5, 0.35)
            d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
            sd = d.cross(Vector((0, 0, 1))).normalized() * 0.075
            up = d.cross(sd).normalized() * 0.05
            tip = d * rnd.uniform(0.8, 1.15)
            mid = tip * 0.35
            n = len(v)
            v += [(0, 0, 0), tuple(mid + sd), tuple(tip), tuple(mid - sd), tuple(mid + up)]
            f += [(n, n + 1, n + 4), (n + 1, n + 2, n + 4), (n + 2, n + 3, n + 4), (n + 3, n, n + 4), (n, n + 3, n + 2, n + 1)]
        m_.from_pydata([tuple(x) for x in v], [], f)
        m_.materials.append(greens[k])
    white = mat("#f7fbff", 0.7)
    with collect() as c:
        cyl(0.13, 0.7, (0, 0, 0.3), mat("#5a3920", 0.8))
        layers = 15
        for L in range(layers):
            t = L / (layers - 1)
            z = 0.55 + t * (h - 0.7)
            R = r * (1 - t) ** 0.85 + 0.07
            n = max(6, int(30 * (1 - t) + 6))
            for ringi in range(2):
                rr = R * (1.0 if ringi == 0 else 0.62)
                for i in range(n):
                    a = 2 * PI * (i + rnd.random() * 0.6) / n + L
                    o = bpy.data.objects.new("c", me[rnd.randrange(3)])
                    bpy.context.collection.objects.link(o)
                    o.location = (rr * 0.72 * math.cos(a), rr * 0.72 * math.sin(a), z + rnd.uniform(-0.05, 0.05))
                    s = 0.2 + 0.3 * (1 - t)
                    o.scale = (s, s, s)
                    o.rotation_euler = (rnd.uniform(-0.2, 0.2), 0.42 + rnd.uniform(-0.1, 0.15), a)
                    if snow and ringi == 0 and rnd.random() < 0.28:
                        ball(0.09 * s * 3, (rr * 0.86 * math.cos(a), rr * 0.86 * math.sin(a), z + 0.03), white, (1, 1, 0.45), seg=12)
        if decorated:
            cols = ["#b5121e", "#e0a83e", "#f4ead8"]
            k = 0
            for i in range(44):
                t = (i + 0.5) / 44
                z = 0.6 + t * (h - 1.0)
                R = r * (1 - (z - 0.55) / (h - 0.7)) ** 0.85 + 0.07
                a = i * 2.399
                col = cols[i % 3]
                ball(0.085 - 0.03 * t, (R * 1.02 * math.cos(a), R * 1.02 * math.sin(a), z - 0.06), mat(col, 0.14, 0.6, coat=1.0), seg=24)
            for i in range(90):
                t = (i + 0.5) / 90
                z = 0.62 + t * (h - 0.85)
                R = r * (1 - (z - 0.55) / (h - 0.7)) ** 0.85 + 0.09
                a = i * 0.62
                ball(0.026, (R * math.cos(a), R * math.sin(a), z), mat("#ffd98a", 0.4, emit=9.0), seg=10)
            star(0.27, 0.09, mat("#f2c14e", 0.25, 0.9, emit=0.5), (0, 0, h + 0.16), inner=0.5)
    return c.place(loc=loc)


# --- Studio -----------------------------------------------------------------------
def area(loc, target, size, power, color="#ffffff"):
    li = bpy.data.lights.new("a", "AREA")
    li.size = size
    li.energy = power
    li.color = lin(color)[:3]
    o = bpy.data.objects.new("a", li)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def studio(backdrop="#f8eedd", ground=True, strength=1.0, world=0.55):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = lin("#fff4e6")
    bg.inputs[1].default_value = world
    area((-4.5, -4.5, 6.5), (0, 0, 0.8), 3.2, 520 * strength, "#fff1df")
    area((5.5, -3.0, 3.5), (0, 0, 0.8), 4.0, 190 * strength, "#fdf6ff")
    area((1.5, 5.0, 5.5), (0, 0, 1.0), 2.5, 330 * strength, "#fff0d8")
    if ground:
        pts = [(-6.0, 0), (2.2, 0), (3.4, 0.25), (4.2, 1.1), (4.5, 2.4), (4.6, 12)]
        prof = []
        for i in range(len(pts) - 1):
            for k in range(6):
                t = k / 6
                prof.append((pts[i][0] * (1 - t) + pts[i + 1][0] * t, pts[i][1] * (1 - t) + pts[i + 1][1] * t))
        prof.append(pts[-1])
        v, f = [], []
        for y, z in prof:
            v += [(-14, y, z), (14, y, z)]
        for i in range(len(prof) - 1):
            f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        me = bpy.data.meshes.new("cyc")
        me.from_pydata(v, [], f)
        o = bpy.data.objects.new("cyc", me)
        bpy.context.collection.objects.link(o)
        _finish(o, mat(backdrop, 0.9), sub=2)


def camera(loc=(0, -9.5, 3.4), target=(0, 0, 0.85), lens=78):
    cam = bpy.data.cameras.new("c")
    cam.lens = lens
    o = bpy.data.objects.new("c", cam)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o
    return o


def render(path, w=800, h=1000, samples=48, transparent=False, threads=4, pct=100, exposure=0.0):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.transmission_bounces = 8
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.render.threads_mode = "FIXED"
    s.render.threads = threads
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = pct
    s.render.film_transparent = transparent
    s.view_settings.view_transform = "Khronos PBR Neutral"
    s.view_settings.exposure = exposure
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
