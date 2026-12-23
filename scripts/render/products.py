"""Representative sample product pictures, one function per demo product slug."""
import math
import random

from kit import *  # noqa: F401,F403
from kit import PI, Vector

STEEL = lambda: mat("#c9ccd1", 0.22, 1.0)
LEATHER = lambda c="#6b3a1e": mat(c, 0.5, bump=0.35, bump_scale=38)


def watch(case, dial, strap, hands, ticks="#2a2a2a", numerals=False, sport=False, accent=None):
    with collect() as c:
        # Strap: closed oval loop in the YZ plane, case at the front.
        W = 0.62 if not sport else 0.7
        pts = []
        n = 28
        for i in range(n):
            a = 2 * PI * i / n
            pts.append((0, -1.02 * math.cos(a), 1.12 * math.sin(a)))
        strip(pts, W, 0.1 if not sport else 0.15, strap, (1, 0, 0), closed=True, sub=2)
        # Case faces -Y
        R = 0.86
        r90 = (PI / 2, 0, 0)
        cyl(R, 0.27, (0, -1.08, 0), case, 0.07, r90, v=128)
        ring(R * 0.93, 0.055, (0, -1.225, 0), case, r90)
        cyl(R * 0.88, 0.02, (0, -1.215, 0), dial, 0.0, r90, v=96)
        cyl(0.075, 0.14, (R + 0.05, -1.08, 0), case, 0.015, (0, PI / 2, 0), v=24)
        for sx in (-1, 1):
            for sz in (-1, 1):
                box((0.14, 0.2, 0.34), (sx * W * 0.6, -1.02, sz * 0.86), case, 0.05, (sz * 0.35, 0, 0))
        tk = mat(ticks, 0.3, 0.6)
        for i in range(12):
            a = 2 * PI * i / 12
            big = i % 3 == 0
            if numerals and big:
                text({0: "12", 3: "3", 6: "6", 9: "9"}[i], 0.24, tk, (0.56 * math.sin(a), -1.232, 0.56 * math.cos(a)))
                continue
            L = 0.16 if big else 0.09
            box((0.035 if big else 0.02, 0.012, L), ((0.7 - L / 2) * math.sin(a), -1.232, (0.7 - L / 2) * math.cos(a)), tk, 0, (0, a, 0))
        for ang, L, w in ((-0.95, 0.38, 0.05), (1.05, 0.58, 0.036)):
            box((w, 0.014, L), (L / 2 * math.sin(ang), -1.245, L / 2 * math.cos(ang)), hands, 0.004, (0, ang, 0))
        sec = mat(accent or "#b5121e", 0.3)
        box((0.013, 0.012, 0.72), (0.2 * math.sin(2.6), -1.253, 0.2 * math.cos(2.6)), sec, 0, (0, 2.6, 0))
        cyl(0.05, 0.05, (0, -1.25, 0), hands, 0.008, r90, v=24)
    return c


def cushion(color=CREAM):
    ball(0.8, (0, 0.05, 0.94), mat(color, 0.85, sheen=0.6, bump=0.12, bump_scale=50), (0.62, 1.12, 1.18))


def stand_watch(c):
    c.place(loc=(0, 0, 1.2), rot=(-0.26, 0, 0.2))


def props(a=(1.25, -0.6, 0), b=(-1.25, -0.5, 0), col="#a5121f"):
    sprig((a[0], a[1], 0), 2.4, 0.95)
    bauble(0.27, col, (b[0], b[1], 0.27))


def nordic():
    stand_watch(watch(STEEL(), mat("#f7f5f0", 0.35), mat("#3c4247", 0.5, bump=0.25, bump_scale=40), mat("#22272b", 0.3, 0.8)))
    props()


def leather_watch():
    stand_watch(watch(gold(0.2), mat("#fbf3e2", 0.35), LEATHER("#7a4322"), mat("#3a2414", 0.3, 0.5), "#5a3a1c", numerals=True, accent="#0f4a30"))
    props(col="#0f4a30")


def sport_watch():
    stand_watch(watch(mat("#1f2226", 0.35, 0.3), mat("#14171a", 0.3), mat("#b01824", 0.45), mat("#f5f5f5", 0.3), "#f5f5f5", sport=True, accent="#e8b04a"))
    props(col="#e0a83e")


def perfume():
    glass = mat("#ffffff", 0.02, trans=1.0, ior=1.45)
    juice = mat("#f2b3ad", 0.05, trans=0.85, ior=1.36)
    box((1.5, 0.62, 1.7), (0, 0, 0.86), glass, 0.12, seg=6)
    box((1.26, 0.4, 1.2), (0, 0, 0.74), juice, 0.08)
    cyl(0.24, 0.16, (0, 0, 1.78), gold(), 0.02)
    box((0.66, 0.5, 0.58), (0, 0, 2.12), gold(0.16), 0.06)
    box((0.74, 0.012, 0.5), (0, -0.318, 0.86), mat("#fbf4e8", 0.5), 0.004)
    box((0.66, 0.012, 0.42), (0, -0.323, 0.86), mat("#fffaf0", 0.5), 0.004)
    text("WINTERBLOOM", 0.095, mat("#8a5a1c", 0.3, 0.6), (0, -0.332, 0.92))
    text("eau de parfum", 0.062, mat("#6a5a48", 0.5), (0, -0.332, 0.78))
    for i, (x, y, s) in enumerate(((1.12, -0.6, 1.0), (1.42, -0.2, 0.75))):
        for k in range(6):
            a = k * PI / 3 + i
            ball(0.15 * s, (x + 0.15 * s * math.cos(a), y + 0.15 * s * math.sin(a), 0.09), mat("#fff6f2", 0.6, sss=0.2), (1, 0.6, 0.3), (0, 0, a), 20)
        ball(0.06 * s, (x, y, 0.13), mat("#e6b040", 0.6), seg=16)
    sprig((-1.25, -0.5, 0), 0.7, 0.95)


def travel_spray():
    amber = mat("#c06a18", 0.03, trans=0.9, ior=1.4)
    with collect() as c:
        cyl(0.36, 1.55, (0, 0, 0.8), amber, 0.09)
        cyl(0.27, 1.25, (0, 0, 0.78), mat("#a04d0c", 0.05, trans=0.6), 0.05)
        cyl(0.33, 0.14, (0, 0, 1.63), gold(), 0.02)
        cyl(0.2, 0.3, (0, 0, 1.83), gold(), 0.03)
        cyl(0.045, 0.06, (0, -0.2, 1.88), mat("#2a1a0a", 0.4), 0.0, (PI / 2, 0, 0), v=20)
        box((0.012, 0.42, 0.42), (0, 0, 0), amber, 0).hide_render = True
        o = box((0.44, 0.02, 0.62), (0, -0.362, 0.8), mat("#1d1712", 0.45), 0.004)
        text("AMBER", 0.105, gold(), (0, -0.376, 0.9))
        text("& OUD", 0.085, gold(), (0, -0.376, 0.72))
    c.place(loc=(-0.25, 0, 0), scale=1.25)
    with collect() as d:
        cyl(0.42, 0.95, (0, 0, 0), gold(0.2), 0.05)
    d.place(loc=(0.95, -0.15, 0.42), rot=(0, PI / 2, 0.5))
    sprig((-1.35, -0.55, 0), 0.6, 0.9)
    bauble(0.22, "#a5121f", (1.25, -0.95, 0.22))


def _pad(color="#0f4a30", w=2.3, d=1.75, tilt=0.95):
    """Velvet presentation board leaning back. Returns placement matrix args."""
    with collect() as c:
        box((w + 0.16, 0.16, d + 0.16), (0, 0.1, 0), mat("#f6ecda", 0.6), 0.05)
        box((w, 0.12, d), (0, 0.0, 0), mat(color, 0.95, sheen=1.0, bump=0.08, bump_scale=90), 0.06)
    return c


def necklace(pendant):
    with collect() as c:
        _pad(d=2.35, w=2.05)
        g = gold(0.18)
        pts = []
        for i in range(60):
            t = i / 59 * 2 - 1
            pts.append((t * 0.7, -0.1, 1.05 - 1.35 * (1 - abs(t) ** 2.3)))
        for i, p in enumerate(pts):
            nx = pts[min(i + 1, 59)]
            pv = pts[max(i - 1, 0)]
            a = math.atan2(nx[2] - pv[2], nx[0] - pv[0])
            ring(0.034, 0.0095, p, g, (PI / 2 if i % 2 else 0, -a, 0), (1.35, 1, 1))
        pendant(g)
    c.place(loc=(0, 0.1, 1.26), rot=(-0.2, 0, 0.1))
    props((1.28, -0.6, 0), (-1.25, -0.5, 0))


def star_pendant():
    def p(g):
        ring(0.06, 0.014, (0, -0.12, -0.36), g, (PI / 2, 0, 0))
        star(0.36, 0.09, g, (0, -0.15, -0.74), inner=0.46)
        for i in range(5):
            a = PI / 2 + i * 2 * PI / 5
            ball(0.036, (0.2 * math.cos(a), -0.2, -0.74 + 0.2 * math.sin(a)), mat("#ffffff", 0.0, coat=1.0, metal=0.3), seg=16)
        ball(0.06, (0, -0.2, -0.74), mat("#ffffff", 0.0, coat=1.0, metal=0.3), seg=20)
    necklace(p)


def pearl_necklace():
    def p(g):
        cyl(0.05, 0.1, (0, -0.13, -0.38), g, 0.01, v=20)
        ball(0.24, (0, -0.22, -0.62), mat("#f8efe6", 0.16, 0.05, coat=1.0, sss=0.15, sheen=0.4))
    necklace(p)


def woven_bracelet():
    cols = [mat("#9c1622", 0.75, sheen=0.5), mat("#0f4a30", 0.75, sheen=0.5), mat("#ead7b5", 0.75, sheen=0.5)]
    with collect() as c:
        for k in range(3):
            pts = []
            N = 170
            for i in range(N):
                a = 2 * PI * i / N
                w = a * 17 + k * 2 * PI / 3
                rr = 1.05 + 0.105 * math.cos(w)
                pts.append((rr * math.cos(a), rr * math.sin(a), 0.105 * math.sin(w)))
            tube(pts, 0.088, cols[k], closed=True, res=3)
        g = gold(0.2)
        for a in (-1.72, -1.42):
            ring(0.2, 0.055, (1.05 * math.cos(a), 1.05 * math.sin(a), 0), g, (PI / 2, 0, a))
        ring(0.075, 0.018, (0, -1.29, -0.02), g, (0, PI / 2, 0))
        star(0.2, 0.06, g, (0, -1.52, -0.02), rot=(0.5, 0, PI), inner=0.5)
    c.place(loc=(0, 0.3, 1.12), rot=(0.62, 0, 0.12))
    box((1.5, 0.8, 0.95), (0, 0.72, 0.475), mat(CREAM, 0.8), 0.12)
    props((1.28, -0.5, 0), (-1.28, -0.35, 0))


def cuff():
    g = gold(0.14)
    with collect() as c:
        pts = []
        for i in range(30):
            a = -PI / 2 + 0.42 + (2 * PI - 0.84) * i / 29
            pts.append((1.08 * math.cos(a), 0.92 * math.sin(a), 0))
        strip(pts, 0.44, 0.07, g, (0, 0, 1))
        for s in (-1, 1):
            a = -PI / 2 + s * 0.42
            cyl(0.225, 0.09, (1.08 * math.cos(a), 0.92 * math.sin(a), 0), g, 0.05, (PI / 2, 0, 0))
    c.place(loc=(0, 0.1, 0.92), rot=(1.02, 0, 0.35))
    box((1.4, 0.7, 0.3), (0.05, 0.35, 0.15), mat("#0f4a30", 0.95, sheen=1.0), 0.1)
    props((1.28, -0.6, 0), (-1.25, -0.5, 0))


def scarf():
    pl = stripes("#9c1622", "#7d0f1a", 2.6, "X", 0.9, 0.7, c3="#ecd9b8")
    with collect() as c:
        for i in range(4):
            o = box((2.0 - i * 0.03, 1.45, 0.3), (0, 0, 0.16 + i * 0.29), pl, 0.145, seg=8)
        for i in range(30):
            x = -0.92 + i * 0.0635
            for k in (0,):
                tube([(x, -0.7, 1.05), (x, -0.8, 0.95), (x + 0.012 * (i % 3 - 1), -0.83, 0.62)], 0.022, mat("#e6d2ae" if i % 5 in (0, 1) else "#9c1622", 0.9, sheen=0.6), res=4)
    c.place(loc=(0, 0.1, 0), rot=(0, 0, 0.32), scale=1.05)
    sprig((1.4, -0.95, 0), 2.2, 1.0)
    bauble(0.25, "#e0a83e", (-1.4, -0.75, 0.25))


def card_holder():
    L = LEATHER("#7b4120")
    with collect() as c:
        for z, col in ((0.42, "#0f4a30"), (0.26, "#d9a441")):
            box((1.72, 0.03, 1.1), (0, 0.02 if z > 0.3 else -0.04, z + 0.22), mat(col, 0.35, 0.25 if col[1] == "d" else 0), 0.012)
        box((1.95, 0.1, 1.36), (0, 0.08, 0), L, 0.05)
        box((1.95, 0.07, 1.14), (0, -0.03, -0.11), L, 0.035)
        box((1.95, 0.07, 0.86), (0, -0.095, -0.25), L, 0.035)
        st = mat("#e8d2a6", 0.7)
        for i in range(32):
            box((0.036, 0.012, 0.012), (-0.89 + i * 0.0574, -0.134, -0.61), st, 0)
        for i in range(14):
            for s in (-1, 1):
                box((0.012, 0.012, 0.036), (s * 0.91, -0.134, -0.58 + i * 0.054), st, 0)
        star(0.12, 0.012, gold(), (0.62, -0.134, -0.3))
    c.place(loc=(0, 0.1, 0.9), rot=(-0.24, 0, 0.24), scale=1.15)
    box((1.6, 0.5, 0.5), (0, 0.65, 0.25), mat("#efe0c8", 0.9), 0.1).hide_render = True
    props((1.25, -0.7, 0), (-1.25, -0.6, 0))


def _open_box(w, d, h, m, inside, t=0.06):
    box((w, d, t), (0, 0, t / 2), m, 0.01)
    for s in (-1, 1):
        box((t, d, h), (s * (w - t) / 2, 0, h / 2), m, 0.012)
        box((w, t, h), (0, s * (d - t) / 2, h / 2), m, 0.012)
    box((w - 2 * t, d - 2 * t, 0.02), (0, 0, t + 0.012), inside, 0)


def truffles():
    rnd = random.Random(4)
    paper = mat("#8f121e", 0.4, coat=0.4)
    chocs = [mat("#3a1b0c", 0.45), mat("#54290f", 0.32, coat=0.5), mat("#f1dfc2", 0.5), mat("#4a2410", 0.95, bump=0.8, bump_scale=30)]
    with collect() as c:
        _open_box(2.3, 1.75, 0.42, paper, mat("#e9cf9b", 0.4, 0.4))
        for i in range(4):
            for j in range(3):
                x, y = -0.78 + i * 0.52, -0.5 + j * 0.5
                cyl(0.17, 0.16, (x, y, 0.16), mat("#d9a441", 0.35, 0.7), 0, r2=0.235, v=28)
                k = (i + j * 2) % 4
                ball(0.205, (x, y, 0.36), chocs[k], (1, 1, 0.92), seg=32)
                if k == 1:
                    for q in range(3):
                        tube([(x - 0.15 + q * 0.1, y - 0.13, 0.49), (x - 0.1 + q * 0.1, y, 0.555), (x - 0.03 + q * 0.1, y + 0.13, 0.49)], 0.013, chocs[2], res=4)
                if k == 0:
                    ball(0.04, (x, y, 0.55), gold(0.3), (1, 1, 0.5), seg=12)
    c.place(loc=(0, -0.15, 0), rot=(0, 0, 0.18), scale=1.02)
    with collect() as d:
        box((2.36, 1.8, 0.12), (0, 0, 0), paper, 0.03)
        box((0.24, 1.82, 0.13), (0, 0, 0), gold(0.3), 0.01)
        ribbon_bow(gold(0.3), 0.06, 1.2)
    d.place(loc=(0.12, 1.05, 0.95), rot=(1.22, 0, 0.18))


def cocoa():
    rnd = random.Random(11)
    cols = ["#b5121e", "#0f5a38", "#e0a83e", "#6b3a1e"]
    cyl(1.25, 0.09, (0, 0, 0.06), mat("#fbf6ee", 0.25, coat=1.0), 0.04, v=96)
    ring(1.24, 0.045, (0, 0, 0.13), gold(), scale=(1, 1, 0.7))
    pts = [(0.74 * math.cos(a), 0.74 * math.sin(a), 0.32) for a in [i * PI / 4 for i in range(8)]]
    pts += [(0, 0, 0.32)] + [(0.42 * math.cos(a), 0.42 * math.sin(a), 0.7) for a in [0.3 + i * PI / 2.5 for i in range(5)]] + [(0.02, -0.02, 1.05)]
    for i, p in enumerate(pts):
        col = cols[i % 4]
        m = mat(col, 0.24, 0.85, bump=0.55, bump_scale=9) if i % 4 != 3 else mat("#4a2410", 0.4, coat=0.4)
        rz = rnd.uniform(0, PI)
        if i % 4 == 3:
            box((0.42, 0.42, 0.34), p, m, 0.05, (0.1, 0.15, rz))
            continue
        with collect() as c:
            ball(0.24, (0, 0, 0), m, (1.15, 0.95, 0.92), seg=32)
            for s in (-1, 1):
                cyl(0.03, 0.24, (s * 0.35, 0, 0), m, 0, (0, s * PI / 2, 0), r2=0.17, v=14)
        c.place(loc=p, rot=(rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rz))
    candy_cane((1.42, -0.55, 0.08), 0.95, 2.5, 1.45)
    sprig((-1.4, -0.7, 0), 0.7, 0.9)


def journal():
    linen = mat("#0f4a30", 0.92, bump=0.5, bump_scale=140, sheen=0.3)
    with collect() as c:
        box((1.55, 0.3, 2.1), (0.02, 0, 0), mat("#f8efdc", 0.8, bump=0.15, bump_scale=120), 0.01)
        for s in (-1, 1):
            box((1.68, 0.055, 2.24), (0, s * 0.18, 0), linen, 0.025)
        box((0.07, 0.4, 2.24), (-0.82, 0, 0), linen, 0.03)
        box((0.085, 0.45, 2.26), (0.58, 0, 0), mat("#a5121f", 0.7), 0.01)
        star(0.27, 0.02, gold(), (-0.08, -0.215, 0.28), n=8, inner=0.42, bevel=0.004)
        text("notes", 0.17, gold(), (-0.08, -0.212, -0.22))
        flat_ribbon([(0.0, 0, -1.05), (0.02, -0.06, -1.2), (0.12, -0.34, -1.2)], 0.09, 0.012, mat("#a5121f", 0.5))
    c.place(loc=(0, 0.1, 1.16), rot=(-0.14, 0, 0.34))
    props((1.28, -0.55, 0), (-1.4, -0.6, 0), "#e0a83e")


def pen_set():
    lac = mat("#0d2f22", 0.12, coat=1.0)
    g = gold(0.16)
    with collect() as c:
        _open_box(2.7, 1.2, 0.34, mat("#1d1712", 0.5, bump=0.2), mat("#a5121f", 0.95, sheen=1.0))
        box((2.5, 1.0, 0.14), (0, 0, 0.13), mat("#a5121f", 0.95, sheen=1.0), 0.05)
        with collect() as p:
            r = (0, PI / 2, 0)
            cyl(0.115, 1.0, (-0.42, 0, 0), lac, 0.05, r)
            cyl(0.105, 0.5, (0.33, 0, 0), lac, 0.02, r, r2=0.085)
            ring(0.112, 0.018, (0.08, 0, 0), g, r)
            ring(0.112, 0.012, (0.02, 0, 0), g, r)
            cyl(0.07, 0.16, (0.65, 0, 0), g, 0.01, r)
            poly([(0, -0.07), (0.1, -0.075), (0.3, 0), (0.1, 0.075), (0, 0.07)], 0.02, g, (0.72, 0, 0.03), (0, 0.06, 0), 0.004)
            cyl(0.07, 0.05, (-0.94, 0, 0), g, 0.015, r)
        p.place(loc=(-0.05, -0.16, 0.33), rot=(0, 0, 0.0), scale=1.15)
        for i in range(2):
            cyl(0.06, 0.72, (-0.42 + i * 0.85, 0.28, 0.27), mat("#234a8f" if i else "#1b1b1f", 0.15, trans=0.3), 0.02, (0, PI / 2, 0))
            cyl(0.04, 0.1, (-0.42 + i * 0.85 + 0.4, 0.28, 0.27), g, 0.01, (0, PI / 2, 0))
    c.place(loc=(0, -0.1, 0.22), rot=(0.3, 0, 0.2), scale=1.02)
    box((2.4, 0.5, 0.42), (-0.1, 0.55, 0.2), mat("#efe0c8", 0.9), 0.08)
    with collect() as d:
        box((2.7, 1.2, 0.12), (0, 0, 0), mat("#1d1712", 0.5, bump=0.2), 0.03)
    d.place(loc=(-0.2, 0.95, 0.95), rot=(1.35, 0, 0.2))
    sprig((1.35, -1.0, 0), 2.3, 0.9)
    bauble(0.22, "#e0a83e", (-1.4, -0.95, 0.22))


def _keyring(g):
    ring(0.46, 0.04, (0, 0, 0.0), g, (PI / 2, 0, 0))
    ring(0.46, 0.04, (0, 0.06, 0.0), g, (PI / 2, 0, 0.05))


def brass_key():
    g = mat("#c99534", 0.24, 1.0)
    with collect() as c:
        _keyring(g)
        for i in range(3):
            ring(0.1, 0.024, (0, 0, -0.54 - i * 0.145), g, (PI / 2, 0, (i % 2) * PI / 2), (0.8, 1, 1))
        cyl(0.56, 0.12, (0, 0, -1.44), g, 0.045, (PI / 2, 0, 0), v=96)
        ring(0.47, 0.018, (0, -0.062, -1.44), g, (PI / 2, 0, 0))
        text("Y", 0.68, mat("#7a5210", 0.4, 0.9), (0, -0.07, -1.45), depth=0.015)
    c.place(loc=(0, -0.1, 2.15), rot=(-0.12, 0, 0.22), scale=0.98)
    _board()
    props((1.25, -0.6, 0), (-1.25, -0.5, 0))


def _board(color="#0f4a30"):
    box((2.0, 0.14, 2.75), (0, 0.42, 1.4), mat(color, 0.95, sheen=1.0), 0.08, (-0.1, 0, 0))
    cyl(0.04, 0.4, (0, 0.2, 2.5), gold(), 0.01, (PI / 2, 0, 0), v=20)


def tassel():
    g = gold(0.2)
    L = LEATHER("#9c1622")
    rnd = random.Random(2)
    with collect() as c:
        _keyring(g)
        ring(0.12, 0.028, (0, 0, -0.54), g, (PI / 2, 0, PI / 2))
        box((0.12, 0.09, 0.3), (0, 0, -0.74), g, 0.03)
        cyl(0.18, 0.32, (0, 0, -1.0), L, 0.04)
        ring(0.182, 0.02, (0, 0, -1.1), g)
        for k in range(3):
            n = 24 - k * 6
            for i in range(n):
                a = 2 * PI * i / n + k
                rr = 0.165 - k * 0.045
                f = 1.75 + rnd.uniform(-0.1, 0.12)
                o = flat_ribbon([(rr * math.cos(a), rr * math.sin(a), -1.1), (rr * 1.25 * math.cos(a), rr * 1.25 * math.sin(a), -1.5), (rr * f * math.cos(a), rr * f * math.sin(a), -2.02 + rnd.uniform(-0.03, 0.03))], 0.05, 0.014, L)
    c.place(loc=(0, -0.1, 2.35), rot=(-0.1, 0, 0.2))
    _board("#ead9bd")
    props((1.25, -0.6, 0), (-1.42, -0.5, 0), "#0f4a30")


def candle(loc, s=1.0, col="#f6ead6", tin=False):
    x, y, z = loc
    with collect() as c:
        cyl(0.36, 0.62, (0, 0, 0.31), gold(0.25) if tin else mat("#fbf6ee", 0.2, coat=1.0), 0.03)
        cyl(0.33, 0.02, (0, 0, 0.625), mat(col, 0.5, sss=0.3), 0.0)
        cyl(0.012, 0.12, (0, 0, 0.68), mat("#2a1a10", 0.9), 0, v=8)
        lathe([(0.001, 0), (0.05, 0.05), (0.055, 0.1), (0.03, 0.2), (0.001, 0.3)], mat("#ffb648", 0.5, emit=6.0), (0, 0, 0.72))
        if not tin:
            box((0.4, 0.012, 0.24), (0, -0.362, 0.33), mat("#0f4a30", 0.6), 0.003)
            star(0.075, 0.01, gold(), (0, -0.372, 0.33))
    return c.place(loc=loc, scale=s)


def cozy_set():
    with collect() as c:
        _open_box(2.35, 1.6, 0.62, mat("#8f121e", 0.55), mat("#efe0c8", 0.9))
        rnd = random.Random(5)
        for i in range(120):
            x, y = rnd.uniform(-1.05, 1.05), rnd.uniform(-0.68, 0.68)
            a = rnd.uniform(0, PI)
            tube([(x - 0.15 * math.cos(a), y - 0.15 * math.sin(a), 0.36), (x, y, 0.46 + rnd.uniform(0, 0.1)), (x + 0.15 * math.cos(a), y + 0.15 * math.sin(a), 0.36)], 0.012, mat("#ecd6ac", 0.9), res=3)
        wool = stripes("#0f4a30", "#f3e6d0", 6.5, "X", 0.95, 0.8)
        for k in range(2):
            cyl(0.3, 0.92, (-0.52, 0.3 - k * 0.56, 0.74), wool, 0.12, (0, PI / 2, 0))
        candle((0.2, -0.3, 0.42), 1.0)
        box((0.62, 0.1, 0.92), (0.78, 0.3, 0.86), mat("#5b2f16", 0.5), 0.03, (-0.16, 0, -0.1))
        with collect() as t:
            text("hot", 0.17, mat(CREAM, 0.6), (0, 0, 0.09))
            text("cocoa", 0.17, mat(CREAM, 0.6), (0, 0, -0.09))
        t.place(loc=(0.78, 0.232, 0.98), rot=(-0.16, 0, -0.1))
    c.place(loc=(0, 0.1, 0), rot=(0, 0, 0.2), scale=1.03)
    sprig((1.45, -0.85, 0), 2.2, 0.85)


def self_care():
    with collect() as c:
        _open_box(2.35, 1.6, 0.55, mat("#e9d2c0", 0.6), mat("#fbf4e8", 0.9))
        rnd = random.Random(9)
        for i in range(120):
            x, y = rnd.uniform(-1.05, 1.05), rnd.uniform(-0.68, 0.68)
            a = rnd.uniform(0, PI)
            tube([(x - 0.15 * math.cos(a), y - 0.15 * math.sin(a), 0.32), (x, y, 0.42 + rnd.uniform(0, 0.1)), (x + 0.15 * math.cos(a), y + 0.15 * math.sin(a), 0.32)], 0.012, mat("#fffaf0", 0.9), res=3)
        with collect() as t:
            m = mat("#c9576a", 0.4, coat=0.5)
            cyl(0.27, 1.05, (0, 0, 0.0), m, 0.03, r2=0.24)
            box((0.56, 0.07, 0.3), (0, 0, -0.6), m, 0.03)
            cyl(0.2, 0.24, (0, 0, 0.62), gold(0.25), 0.03)
            text("hand", 0.15, mat("#fffaf0", 0.5), (0, -0.275, 0.1))
            text("cream", 0.15, mat("#fffaf0", 0.5), (0, -0.285, -0.06))
        t.place(loc=(-0.55, 0.12, 0.98), rot=(-0.28, 0.12, 0.08))
        candle((0.28, -0.2, 0.36), 1.0)
        cyl(0.24, 0.2, (0.8, 0.28, 0.62), mat("#fbf6ee", 0.25, coat=1.0), 0.03, (0.35, 0, 0))
        cyl(0.245, 0.1, (0.8, 0.235, 0.75), gold(0.25), 0.03, (0.35, 0, 0))
    c.place(loc=(0, 0.1, 0), rot=(0, 0, 0.18), scale=1.03)
    sprig((1.45, -0.9, 0), 2.2, 0.85)
    bauble(0.22, "#c9576a", (-1.45, -0.85, 0.22))


def sunglasses():
    fr = mat("#4a2412", 0.12, coat=1.0)
    lens = mat("#1c2a26", 0.05, 0.2, coat=1.0)
    with collect() as c:
        for s in (-1, 1):
            pts = []
            for i in range(20):
                a = 2 * PI * i / 20
                cx, cz = math.cos(a), math.sin(a)
                e = 0.62
                pts.append((s * 0.66 + 0.55 * math.copysign(abs(cx) ** e, cx), 0, 0.44 * math.copysign(abs(cz) ** e, cz) * (1.0 if cz > 0 else 0.96)))
            tube(pts, 0.07, fr, closed=True)
            poly([(p[0] - s * 0.66, p[2]) for p in pts], 0.03, lens, (s * 0.66, 0, 0), (PI / 2, 0, 0), 0)
            tube([(s * 1.22, 0.02, 0.24), (s * 1.3, 0.3, 0.25), (s * 1.28, 1.2, 0.2), (s * 1.22, 1.75, 0.12), (s * 1.16, 2.1, -0.2)], 0.055, fr)
            ball(0.03, (s * 1.16, -0.065, 0.27), gold(), seg=12)
        tube([(-0.16, 0, 0.17), (0, -0.03, 0.26), (0.16, 0, 0.17)], 0.065, fr)
    c.place(loc=(0, -0.28, 0.84), rot=(-0.12, 0, 0.36), scale=0.98)
    box((2.0, 1.4, 0.34), (0.15, 0.25, 0.17), mat("#0f4a30", 0.95, sheen=1.0), 0.12, (0, 0, 0.36))
    props((1.25, -1.2, 0), (-1.55, -0.9, 0), "#e0a83e")


def bark_tin():
    white = mat("#fbf6ee", 0.35, coat=0.8)
    red = mat("#b5121e", 0.35, coat=0.8)
    with collect() as c:
        cyl(1.0, 0.5, (0, 0, 0), red, 0.05, v=96)
        cyl(1.04, 0.2, (0, 0, 0.3), white, 0.05, v=96)
        for k in range(6):
            pts = [(0, 0)]
            for i in range(9):
                t = i / 8
                a = k * PI / 3 + t * 0.9
                pts.append((0.96 * t * math.cos(a), 0.96 * t * math.sin(a)))
            for i in range(9):
                t = 1 - i / 8
                a = k * PI / 3 + PI / 6 + t * 0.9
                pts.append((0.96 * t * math.cos(a), 0.96 * t * math.sin(a)))
            poly(pts[:-1], 0.02, red, (0, 0, 0.405), bevel=0)
    c.place(loc=(-0.1, 0.55, 1.12), rot=(1.12, 0, 0.22))
    rnd = random.Random(8)
    for i, (x, y, z, a) in enumerate(((-0.62, -0.7, 0.1, 0.3), (0.2, -0.85, 0.1, 1.3), (0.85, -0.55, 0.1, 2.2), (-0.15, -0.68, 0.3, 0.8), (0.52, -0.72, 0.3, 2.6))):
        pts = [(0.4, 0.05), (0.18, 0.32), (-0.25, 0.27), (-0.38, -0.12), (0.05, -0.32)]
        with collect() as p:
            poly(pts, 0.09, mat("#3f1d0c", 0.4), (0, 0, 0), bevel=0.012)
            poly(pts, 0.07, mat("#fbf1e2", 0.45), (0, 0, 0.075), bevel=0.012)
            for q in range(9):
                ball(rnd.uniform(0.02, 0.045), (rnd.uniform(-0.24, 0.24), rnd.uniform(-0.18, 0.18), 0.115), red, seg=8)
        p.place(loc=(x, y, z), rot=(0, 0, a))
    candy_cane((1.5, -0.35, 0.08), 1.0, 2.0, 1.45)
    sprig((-1.5, -0.55, 0), 0.7, 0.9)


def essentials():
    with collect() as c:
        cyl(0.46, 1.0, (0, 0, 0.5), mat("#0f4a30", 0.4, coat=0.5), 0.03)
        cyl(0.41, 0.02, (0, 0, 1.0), mat("#0a2418", 0.8), 0)
        for i, col in enumerate(("#a5121f", "#e0a83e", "#f3e6d0", "#1f5fa8", "#a5121f")):
            a = i * 2 * PI / 5
            with collect() as p:
                cyl(0.065, 1.25, (0, 0, 0), mat(col, 0.35, coat=0.6), 0.004, v=6)
                cyl(0.065, 0.16, (0, 0, 0.7), mat("#e8c999", 0.7), 0, r2=0.018, v=12)
                cyl(0.018, 0.05, (0, 0, 0.8), mat("#22201e", 0.5), 0, r2=0.002, v=8)
            p.place(loc=(0.2 * math.cos(a), 0.2 * math.sin(a), 0.98 + 0.06 * (i % 2)), rot=(-0.2 * math.sin(a), 0.2 * math.cos(a), 0))
    c.place(loc=(-0.62, 0.2, 0))
    with collect() as d:
        for i, col in enumerate(("#a5121f", "#efe0c8")):
            box((1.25, 0.14, 1.65), (0, i * 0.17, 0), mat(col, 0.8, bump=0.3, bump_scale=120), 0.03)
        text("Notes", 0.24, gold(), (0, -0.08, 0.3))
    d.place(loc=(0.62, 0.35, 0.86), rot=(-0.12, 0, -0.18))
    props((1.25, -0.75, 0), (-1.45, -0.6, 0), "#e0a83e")


PRODUCTS = {
    "nordic-minimalist-watch": nordic,
    "classic-leather-strap-watch": leather_watch,
    "winterbloom-eau-de-parfum": perfume,
    "amber-oud-travel-spray": travel_spray,
    "woven-charm-bracelet": woven_bracelet,
    "gold-tone-cuff-bracelet": cuff,
    "dainty-star-pendant": star_pendant,
    "pearl-drop-necklace": pearl_necklace,
    "silk-blend-scarf": scarf,
    "leather-card-holder": card_holder,
    "belgian-truffle-box": truffles,
    "festive-cocoa-assortment": cocoa,
    "linen-hardcover-journal": journal,
    "fountain-pen-set": pen_set,
    "brass-monogram-keychain": brass_key,
    "leather-tassel-keychain": tassel,
    "cozy-winter-gift-set": cozy_set,
    "self-care-ritual-set": self_care,
    "minimal-acetate-sunglasses": sunglasses,
    "peppermint-bark-tin": bark_tin,
    "sport-silicone-watch": sport_watch,
    "draft-student-essentials-set": essentials,
}
