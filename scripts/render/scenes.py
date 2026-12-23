"""Santa, tree, presents and the Our Cause pictures."""
import math

from kit import *  # noqa: F401,F403
from kit import PI

SKIN = lambda: mat("#c98a62", 0.5, sss=0.25)
WOOL = lambda: mat("#fbf7f0", 0.95, sheen=0.8, bump=0.9, bump_scale=16)
SUIT = lambda: mat("#b3141f", 0.8, sheen=0.7, bump=0.12, bump_scale=70)


def fluff(points, r, m):
    """Fur trim: overlapping woolly balls along a path."""
    for i, p in enumerate(points):
        ball(r * (1 + 0.12 * ((i * 7) % 3 - 1)), p, m, seg=20)


def santa():
    suit, wool, skin = SUIT(), WOOL(), SKIN()
    black = mat("#17181a", 0.35, coat=0.5)
    g = gold(0.2)
    # Boots and legs
    for s in (-1, 1):
        ball(0.34, (s * 0.42, -0.14, 0.2), black, (0.95, 1.35, 0.72))
        cyl(0.27, 0.4, (s * 0.42, 0, 0.42), black, 0.05)
        fluff([(s * 0.42 + 0.27 * math.cos(a), 0.27 * math.sin(a), 0.64) for a in [i * PI / 7 for i in range(14)]], 0.1, wool)
        cyl(0.31, 0.5, (s * 0.4, 0, 0.88), suit, 0.08)
    # Body
    lathe([(0.001, 0.9), (0.8, 0.92), (1.06, 1.12), (1.14, 1.5), (1.06, 1.95), (0.84, 2.4), (0.5, 2.72), (0.001, 2.82)], suit)
    fluff([(1.05 * math.cos(a), 1.05 * math.sin(a), 0.98) for a in [i * PI / 17 for i in range(34)]], 0.15, wool)
    fluff([(0, -1.12 + 0.02 * i, 1.12 + i * 0.13) for i in range(4)], 0.12, wool)
    fluff([(0, -1.02 + 0.075 * i, 1.95 + i * 0.13) for i in range(4)], 0.12, wool)
    # Belt
    lathe([(1.15, 1.5), (1.18, 1.52), (1.165, 1.76), (1.12, 1.78)], black)
    with collect() as b:
        box((0.5, 0.09, 0.4), (0, 0, 0), g, 0.04)
        box((0.29, 0.1, 0.2), (0, -0.01, 0), black, 0.02)
        box((0.18, 0.05, 0.045), (0.06, -0.06, 0), g, 0.01)
    b.place(loc=(0, -1.17, 1.64), rot=(-0.1, 0, 0))
    # Head
    ball(0.68, (0, -0.1, 3.15), skin, (1.0, 0.95, 0.95))
    # Beard: layered curls
    import random

    rnd = random.Random(5)
    for row in range(6):
        t = row / 5
        w = 0.66 * (1 - t ** 1.7) + 0.05
        n = 9 - row
        for i in range(n):
            u = 0 if n == 1 else (i / (n - 1)) * 2 - 1
            x = u * w
            y = -0.66 + 0.34 * u * u + 0.02 * row - 0.05
            z = 2.98 - row * 0.155 + 0.1 * u * u
            ball(0.18 - 0.012 * row, (x + rnd.uniform(-0.015, 0.015), y, z), wool, (1, 0.85, 1.1), seg=24)
    for s in (-1, 1):
        ball(0.17, (s * 0.61, -0.28, 3.12), wool, (0.7, 0.9, 1.35), seg=24)
        ball(0.15, (s * 0.62, -0.18, 3.36), wool, (0.7, 0.9, 1.2), seg=24)
        # Moustache
        ball(0.19, (s * 0.17, -0.8, 3.03), wool, (1.25, 0.65, 0.62), (0, s * 0.35, 0), 28)
        ball(0.12, (s * 0.38, -0.74, 2.99), wool, (1.25, 0.65, 0.6), (0, s * 0.1, 0), 24)
        # Eyes, brows, cheeks
        ball(0.062, (s * 0.21, -0.715, 3.3), mat("#20140e", 0.1, coat=1.0), (0.85, 0.6, 1.15), seg=20)
        ball(0.017, (s * 0.21 - 0.015, -0.758, 3.33), mat("#ffffff", 0.2, emit=1.0), seg=10)
        ball(0.1, (s * 0.22, -0.665, 3.46), wool, (1.35, 0.6, 0.5), (0, s * 0.2, 0), 20)
        ball(0.13, (s * 0.35, -0.61, 3.16), mat("#d4685a", 0.6), (1, 0.5, 0.8), seg=24)
    ball(0.115, (0, -0.83, 3.2), mat("#d9745f", 0.5, sss=0.2), (1.05, 1, 0.95))
    ball(0.075, (0, -0.79, 2.9), mat("#7a1f22", 0.5), (1.3, 0.5, 0.55), seg=20)
    # Hat
    fluff([(0.65 * math.cos(a), -0.08 + 0.63 * math.sin(a), 3.64) for a in [i * PI / 13 for i in range(26)]], 0.14, wool)
    tube([(0, -0.08, 3.6), (0, -0.08, 3.95), (0.1, -0.08, 4.25), (0.4, -0.12, 4.42), (0.72, -0.2, 4.25), (0.86, -0.26, 3.92)],
         0.62, suit, taper=[1.0, 0.93, 0.68, 0.42, 0.24, 0.12], res=12)
    ball(0.19, (0.87, -0.28, 3.8), wool, seg=32)
    # Left arm (viewer's right) waving
    tube([(0.72, 0, 2.38), (1.15, -0.1, 2.3), (1.42, -0.2, 2.62), (1.5, -0.25, 3.0)], 0.27, suit, taper=[1.15, 1.05, 0.95, 0.85])
    fluff([(1.51 + 0.2 * math.cos(a), -0.26 + 0.2 * math.sin(a), 3.08) for a in [i * PI / 5 for i in range(10)]], 0.1, wool)
    ball(0.235, (1.55, -0.28, 3.42), black, (0.95, 0.62, 1.3), (0, 0.12, 0))
    ball(0.1, (1.33, -0.34, 3.36), black, (0.8, 0.8, 1.6), (0, -0.75, 0), 24)
    # Right arm holding a present
    tube([(-0.72, 0, 2.38), (-1.15, -0.2, 2.12), (-1.22, -0.72, 1.92), (-0.98, -1.12, 1.98)], 0.27, suit, taper=[1.15, 1.05, 0.95, 0.85])
    ball(0.2, (-0.9, -1.22, 2.0), black, (1, 1, 0.8))
    gift((0.78, 0.78, 0.66), mat("#0f5535", 0.45), g, (-0.98, -1.42, 2.1), 0.3, 1.15)
    # Sack behind
    lathe([(0.001, 0), (0.62, 0.02), (0.88, 0.3), (0.9, 0.8), (0.68, 1.3), (0.36, 1.62), (0.42, 1.82), (0.55, 1.92)],
          mat("#7a4a26", 0.95, sheen=0.4, bump=0.35, bump_scale=60), (-1.35, 0.95, 0))
    ring(0.4, 0.05, (-1.35, 0.95, 1.62), g)
    gift((0.5, 0.5, 0.5), mat("#a5121f", 0.4), mat("#f3e6d0", 0.5), (-1.42, 0.85, 1.72), 0.5)
    candy_cane((-1.05, 0.95, 1.5), 0.75, 0.4, 0.2)


def gift_pile():
    red, green, cream = mat("#a5121f", 0.42), mat("#0f4a30", 0.42), mat("#f3e6d0", 0.55)
    plaid = stripes("#a5121f", "#f3e6d0", 6.0, "X", 0.45)
    g = gold(0.25)
    gift((1.7, 1.4, 1.15), green, g, (-0.75, 0.35, 0), 0.22, 0)
    gift((1.25, 1.2, 1.5), plaid, g, (0.95, 0.3, 0), -0.3)
    gift((1.1, 1.0, 0.72), red, cream, (-0.85, 0.3, 1.2), -0.25)
    gift((0.9, 0.85, 0.65), cream, red, (0.1, -0.95, 0), 0.4)
    bauble(0.27, "#e0a83e", (1.05, -0.85, 0.27))
    bauble(0.2, "#a5121f", (1.45, -0.55, 0.2))
    candy_cane((-0.95, -0.85, 0.09), 0.95, 0.3, 1.42)


def tree():
    fir_tree(3.6, 1.35)


def wrap_box():
    gift((1.5, 1.4, 1.35), mat("#a5121f", 0.4), gold(0.25), (0, 0, 0), 0.5, 1.15)


def secret_parcel():
    """A brown-paper parcel whose tag has no sender."""
    kraft = mat("#b98a56", 0.85, bump=0.25, bump_scale=26)
    red = mat("#a5121f", 0.45)
    gift((2.1, 1.7, 1.05), kraft, red, (0, 0.2, 0), 0.24, 1.1)
    with collect() as c:
        poly([(-0.52, -0.3), (0.52, -0.3), (0.52, 0.3), (-0.52, 0.3), (-0.7, 0)], 0.022, mat("#fbf4e4", 0.7), bevel=0.006)
        ring(0.05, 0.016, (-0.55, 0, 0.015), gold())
        text("To: You", 0.19, mat("#3a2414", 0.7), (0.04, 0.11, 0.018), (0, 0, 0), 0.002)
        text("From: ?", 0.19, mat("#a5121f", 0.7), (0.04, -0.13, 0.018), (0, 0, 0), 0.002)
    c.place(loc=(0.62, -1.18, 0.36), rot=(1.0, 0, 0.12), scale=1.2)
    tube([(0.0, -0.75, 1.1), (0.0, -0.95, 0.9), (-0.02, -1.1, 0.42)], 0.012, mat("#e6d2ae", 0.8))
    sprig((-1.6, -0.75, 0), 0.4, 1.25)
    sprig((1.85, -0.15, 0), 2.6, 1.15)
    bauble(0.3, "#e0a83e", (-1.45, -1.25, 0.3))
    bauble(0.22, "#a5121f", (-0.95, -1.45, 0.22))
    ball(0.0001, (0, 0, 0), red)


def under_tree():
    """Presents under a lit tree at night."""
    fir_tree(4.6, 1.9, (0.4, 1.4, 0))
    red, green, cream = mat("#a5121f", 0.42), mat("#14603d", 0.42), mat("#f3e6d0", 0.55)
    g = gold(0.25)
    gift((1.3, 1.1, 0.95), red, g, (-1.25, -0.35, 0), 0.25, 0)
    gift((1.0, 1.0, 1.25), cream, red, (0.35, -0.6, 0), -0.25)
    gift((1.2, 1.0, 0.7), green, cream, (1.75, -0.35, 0), 0.35)
    gift((0.7, 0.65, 0.5), cream, green, (-1.3, -0.35, 0.99), -0.2)
    gift((0.62, 0.6, 0.45), red, cream, (1.1, -1.35, 0), 0.6)
    bauble(0.2, "#e0a83e", (-0.45, -1.35, 0.2))
    candle((-2.35, -0.75, 0), 0.8)
    candle((2.75, -0.65, 0), 0.95)


def candle(loc, s):
    with collect() as c:
        cyl(0.24, 0.75, (0, 0, 0.375), mat("#f6ead6", 0.5, sss=0.3), 0.04)
        lathe([(0.001, 0), (0.05, 0.05), (0.055, 0.1), (0.03, 0.2), (0.001, 0.3)], mat("#ffb648", 0.5, emit=14.0), (0, 0, 0.8))
    c.place(loc=loc, scale=s)
    li = bpy.data.lights.new("p", "POINT")
    li.energy = 26
    li.color = (1, 0.62, 0.28)
    li.shadow_soft_size = 0.12
    o = bpy.data.objects.new("p", li)
    bpy.context.collection.objects.link(o)
    o.location = (loc[0], loc[1] - 0.05, loc[2] + 1.15 * s)


import bpy  # noqa: E402

# name -> (builder, width, height, camera kwargs, options)
SCENES = {
    "santa": (santa, 1000, 1120, dict(loc=(0.4, -15.5, 3.3), target=(-0.02, -0.1, 2.22), lens=100), dict(transparent=True)),
    "tree": (tree, 640, 960, dict(loc=(0, -14, 3.0), target=(0, 0, 1.95), lens=100), dict(transparent=True)),
    "gifts": (gift_pile, 900, 720, dict(loc=(0, -12, 3.8), target=(0.05, 0, 0.92), lens=94), dict(transparent=True)),
    "wrap-box": (wrap_box, 480, 480, dict(loc=(0, -10, 4.6), target=(0, 0, 0.86), lens=108), dict(transparent=True)),
    "parcel": (secret_parcel, 1200, 960, dict(loc=(0, -9.5, 4.8), target=(0.05, -0.2, 0.5), lens=72), dict(backdrop="#0f4a30")),
    "under-tree": (under_tree, 1400, 1000, dict(loc=(0.1, -11.5, 2.4), target=(0.2, 0, 1.25), lens=66), dict(backdrop="#5c0c16", strength=0.75, world=0.3)),
}
