"""Renders the trophies, the place medals, the hero picture and the podiums, then writes them as WebP.

    python art/trophies.py [trophies] [medals] [hero] [hero-phone] [podiums]     (all by default)

The four trophies are the league's own designs, each in the spirit of its competition and
deliberately not a copy of any federation's trophy. SP is the samples per pixel and Q the
scale: `SP=16 Q=0.3` gives a draft in seconds.
"""

import os
import sys
import numpy as np
from PIL import Image
from studio import *
from finish import finish
from placemedals import place_medal

BR = [0.72, 0.42, 0.25]


# black-and-gold marble (in the manner of Portoro), drawn as noise
def marble(seed, w=1024, h=1024):
    f = os.path.join(WORK, f"marble{seed}.png")
    rng = np.random.default_rng(seed)

    def noise(o, sx, sy):
        t = np.zeros((h, w))
        for k in range(o):
            n = 2**k
            g = rng.random((sy * n + 2, sx * n + 2)).astype(np.float32)
            im = Image.fromarray(g).resize((w, h), Image.BICUBIC)
            t += (np.array(im) - 0.5) / n**0.9
        return t

    a = noise(6, 3, 2)
    b = noise(6, 2, 3)
    yy = np.linspace(0, 1, h)[:, None]
    v = np.abs(np.sin((yy * 2.2 + a * 1.5 + np.linspace(0, 1, w)[None] * 0.8) * np.pi * 1.6))
    v2 = np.abs(np.sin((b * 2.6 + yy * 0.7) * np.pi * 2))
    m = np.exp(-v * 34) * np.clip(0.5 + 1.6 * b, 0, 1) + 0.35 * np.exp(-v2 * 60) * np.clip(
        0.3 + 1.5 * a, 0, 1
    )
    base = np.array([0.0095, 0.009, 0.0085])[None, None]
    col = base * (1 + 0.8 * noise(4, 3, 3)[..., None]) + m[..., None] * np.array(
        [0.30, 0.205, 0.10]
    )
    s = np.clip(col, 0, 1)
    s = np.where(s <= 0.0031308, 12.92 * s, 1.055 * s ** (1 / 2.4) - 0.055)
    Image.fromarray((s * 255).astype(np.uint8)).save(f)
    return f


def stone(seed):
    return {
        "type": "principled",
        "base_color": {"type": "bitmap", "filename": marble(seed), "filter_type": "bilinear"},
        "roughness": 0.14,
        "specular": 0.5,
    }


def box(cx, cy, z0, z1, hx, hy, b):
    return {
        "type": "cube",
        "to_world": T().translate([cx, cy, (z0 + z1) / 2]).scale([hx, hy, (z1 - z0) / 2]),
        "bsdf": b,
    }


FL = {
    "type": "principled",
    "base_color": {"type": "rgb", "value": [0.0012, 0.0011, 0.001]},
    "roughness": 0.1,
    "specular": 0.12,
}
q = float(os.environ.get("Q", "1"))
N = lambda n: int(n * q)
# competitions to draw, comma separated; all by default
ONLY = [c for c in os.environ.get("ONLY", "").split(",") if c]
SP = int(os.environ.get("SP", "160"))
KEY = [
    area([-4.6, -3.0, 4.2], [0, 0, 1.7], 0.75, 2.4, 13),
    area([4.6, -1.2, 3.2], [0, 0, 1.6], 0.32, 2.6, 17, (1, 0.88, 0.72)),
    area([0.4, -1.0, 6.6], [0, 0, 1.5], 1.3, 1.0, 8),
    area([-2.6, 3.8, 3.6], [0, 0, 1.8], 0.4, 2.0, 14, (0.9, 0.94, 1)),
    area([2.6, 4.0, 3.0], [0, 0, 1.8], 0.3, 2.0, 9, (1, 0.93, 0.84)),
]


def ucl(**k):
    k.setdefault("rgb", SILVER)
    k.setdefault("al", 0.05)
    c = Cup(**k).plinth(0.56, 0.34)
    c.L([(0, 0.341), (0.44, 0.341), (0.47, 0.36), (0.47, 0.385), (0.43, 0.41)], smooth=False).L(
        [(0.43, 0.41), (0.33, 0.45), (0.2, 0.54), (0.15, 0.64)]
    ).ring(0.145, 0.665, 0.022, 0.045)
    c.L([(0.15, 0.69), (0.33, 0.78), (0.5, 0.98), (0.585, 1.22)], flute=(26, 0.05)).ring(
        0.585, 1.245, 0.018, 0.022
    )
    c.L([(0.59, 1.265), (0.625, 1.6), (0.6, 1.98), (0.52, 2.28), (0.45, 2.48)]).ring(
        0.45, 2.5, 0.016, 0.024
    ).L([(0.45, 2.52), (0.44, 2.66), (0.5, 2.84), (0.62, 2.97)]).L(
        [(0.62, 2.97), (0.64, 2.985), (0.635, 3.01), (0.6, 3.0)]
    )
    c.L([(0.6, 3.0), (0.48, 2.84), (0.42, 2.66), (0.43, 2.5), (0.001, 2.2)])
    return c.handles(
        [
            (0.45, 2.6),
            (0.6, 2.80),
            (0.88, 2.98),
            (1.15, 2.9),
            (1.27, 2.56),
            (1.2, 2.12),
            (1.0, 1.72),
            (0.78, 1.42),
            (0.57, 1.2),
        ],
        [0.04, 0.052, 0.068, 0.078, 0.08, 0.076, 0.066, 0.052, 0.036],
    )


def ball(cz, R, seam=0.034):
    p = (1 + 5**0.5) / 2
    v = []
    for a in (1, -1):
        for b in (p, -p):
            v += [(0, a, b), (a, b, 0), (b, 0, a)]
    v = np.array(v, float)
    v /= np.linalg.norm(v[0])
    f = []
    for i in range(12):
        for j in range(i):
            for l in range(j):
                if min(v[i] @ v[j], v[i] @ v[l], v[j] @ v[l]) > 0.4:
                    g = v[i] + v[j] + v[l]
                    f.append(g / np.linalg.norm(g))
    n = np.vstack([v, np.array(f)])
    d = np.r_[np.full(12, 0.9393), np.full(20, 0.9149)]
    nu, nv = 520, 1041
    th = np.linspace(1e-4, np.pi - 1e-4, nu)[::-1]
    ph = np.linspace(0, 2 * np.pi, nv)
    X = np.stack(
        [
            np.sin(th)[:, None] * np.cos(ph),
            np.sin(th)[:, None] * np.sin(ph),
            np.cos(th)[:, None] * np.ones(nv),
        ],
        2,
    )
    ax = np.array([0.35, 0.5, 0.2])
    c_, s_ = np.cos(0.5), np.sin(0.5)
    Rm = np.array([[c_, 0, s_], [0, 1, 0], [-s_, 0, c_]])
    q = (X @ Rm) @ n.T / d
    q.sort(axis=2)
    g = q[..., -1] - q[..., -2]
    r = R * (1 - 0.030 * np.exp(-((g / seam) ** 2)) + 0.006 * np.clip(g * 4, 0, 1))
    V = X * r[..., None]
    V[..., 2] += cz
    return grid(V.reshape(-1, 3), nu, nv, "b")


def world_cup(**k):
    k.setdefault("al", 0.07)
    c = Cup(**k).plinth(0.56, 0.34)
    c.L([(0, 0.341), (0.47, 0.341), (0.5, 0.36), (0.5, 0.40), (0.46, 0.43)], smooth=False).L(
        [
            (0.46, 0.43),
            (0.36, 0.54),
            (0.27, 0.8),
            (0.225, 1.15),
            (0.235, 1.5),
            (0.31, 1.82),
            (0.45, 2.08),
        ],
        flute=(9, 0.20),
        nv=721,
        twist=2.1,
    )
    c.ring(0.44, 2.09, 0.022, 0.03).L([(0.45, 2.11), (0.5, 2.17), (0.52, 2.25)], flute=(18, 0.06))
    return c.add(ball(2.45, 0.56))


def euro(**k):
    k.setdefault("rgb", SILVER)
    k.setdefault("al", 0.055)
    c = Cup(**k).plinth(0.5, 0.34)
    c.L([(0, 0.341), (0.36, 0.341), (0.39, 0.36), (0.39, 0.39), (0.35, 0.42)], smooth=False).L(
        [(0.35, 0.42), (0.25, 0.48), (0.15, 0.58), (0.115, 0.7)]
    ).ring(0.11, 0.72, 0.02, 0.035)
    c.L(
        [(0.115, 0.74), (0.25, 0.9), (0.44, 1.2), (0.555, 1.55), (0.575, 1.85)], flute=(20, 0.05)
    ).ring(0.575, 1.87, 0.016, 0.02).L(
        [
            (0.575, 1.89),
            (0.54, 2.12),
            (0.42, 2.32),
            (0.29, 2.46),
            (0.235, 2.62),
            (0.26, 2.8),
            (0.37, 2.93),
        ]
    ).L(
        [
            (0.37, 2.93),
            (0.39, 2.945),
            (0.38, 2.965),
            (0.35, 2.95),
            (0.24, 2.8),
            (0.21, 2.62),
            (0.001, 2.4),
        ]
    )
    return c.handles(
        [
            (0.255, 2.80),
            (0.38, 2.87),
            (0.56, 2.80),
            (0.66, 2.58),
            (0.65, 2.34),
            (0.57, 2.15),
            (0.49, 2.06),
        ],
        [0.022, 0.03, 0.037, 0.04, 0.037, 0.03, 0.022],
    )


def ligat_haal(**k):
    k.setdefault("al", 0.075)
    c = Cup(**k).plinth(0.62, 0.34)
    base = c.tr
    c.L(
        [
            (0, 0.341),
            (0.34, 0.341),
            (0.36, 0.36),
            (0.36, 0.385),
            (0.2, 0.43),
            (0.12, 0.52),
            (0.1, 0.6),
        ],
        smooth=True,
    )
    # a champion's salver, standing: turned to face the viewer, leaning back a little
    c.tr = base.translate([0, 0, 1.66]).rotate([1, 0, 0], 80)
    c.L([(0.001, 0.10), (0.12, 0.095), (0.2, 0.06)]).ring(0.215, 0.05, 0.014, 0.016).L(
        [(0.23, 0.045), (0.4, 0.03), (0.56, 0.03)]
    ).ring(0.575, 0.034, 0.012, 0.014).L([(0.59, 0.034), (0.72, 0.06), (0.80, 0.10)]).ring(
        0.815, 0.105, 0.016, 0.018
    ).L(
        [(0.83, 0.105), (0.95, 0.125), (1.06, 0.15), (1.12, 0.16)], flute=(48, 0.022)
    ).L(
        [
            (1.12, 0.16),
            (1.15, 0.15),
            (1.15, 0.12),
            (1.1, 0.09),
            (0.8, 0.03),
            (0.5, -0.03),
            (0.001, -0.03),
        ]
    )
    for i in range(24):
        t = i * 2 * np.pi / 24
        x, y = 0.69 * np.cos(t), 0.69 * np.sin(t)
        a0 = c.tr
        c.tr = c.tr.translate([x, y, 0.05]).scale(0.034)
        c.add(lathe([(0.001, 1), (0.5, 0.86), (0.86, 0.5), (1, 0)], nv=33))
        c.tr = a0
    c.tr = base
    return c


NEW = (
    ("ucl", ucl, -12),
    ("world-cup", world_cup, 0),
    ("euro", euro, -12),
    ("ligat-haal", ligat_haal, -14),
)


def trophies():
    for n, f, r in NEW:
        render(
            [f(rot=r)],
            [0, -8.4, 2.0],
            [0, 0, 1.5],
            24.6,
            N(640),
            N(720),
            SP,
            os.path.join(WORK, "trophy-" + n),
            HK,
            floorm=FL,
        )


HK = KEY[:3] + [
    area([-3.2, 3.6, 8.6], [-0.6, 0.8, 1.8], 0.9, 1.4, 34, (0.9, 0.94, 1)),
    area([3.4, 3.8, 8.4], [0.8, 0.8, 1.8], 0.8, 1.4, 30, (1, 0.93, 0.84)),
    area([-7.4, 0.6, 3.6], [-1.6, 1.6, 1.6], 0.5, 2.2, 16),
]


def fam(turn=None, metal=None):
    """The three in the hero picture, each turned by its degrees in `turn`."""

    def its(n):
        k = {"rot": {"ucl": -10, "world-cup": 0, "euro": -8}[n] + (turn or {}).get(n, 0)}
        return k | ({"rgb": metal[n]} if metal else {})

    return [
        ucl(**its("ucl")),
        world_cup(x=1.72, y=1.7, **its("world-cup")),
        euro(x=-1.66, y=1.8, **its("euro")),
    ]


def hero():
    render(
        fam(),
        [0, -9.2, 1.5],
        [1.72, 0, 1.66],
        28,
        N(1600),
        N(900),
        SP,
        os.path.join(WORK, "hero"),
        HK,
        floorm=FL,
    )


def hero_phone():
    render(
        fam(),
        [0, -9.2, 1.5],
        [0.02, 0, 1.60],
        27,
        N(1000),
        N(960),
        SP,
        os.path.join(WORK, "hero-phone"),
        HK,
        floorm=FL,
    )


# a soft light where a flat disc mirrors it to the camera, or its face would be black
FACE = area([-1.5, -9.4, 0.9], [0, 0, 1.2], 1.5, 1.3, 0.85)


def medals():
    for n, f, _ in NEW:
        if ONLY and n not in ONLY:
            continue
        for place, rgb in ((2, SILVER), (3, BR)):
            render(
                [place_medal(n, f, rgb)],
                [0, -8.4, 2.0],
                [0, 0, 1.56],
                22.4,
                N(480),
                N(720),
                SP,
                os.path.join(WORK, f"medal-{n}-{place}"),
                HK + [FACE],
                floorm=FL,
            )


def podiums():
    H = (1.95, 1.38, 1.02)
    LP = [
        area([-6.0, -6.2, 6.4], [0, 0, 2.4], 1.6, 2.2, 15),
        area([6.4, -3.0, 5.2], [0, 0, 2.4], 0.6, 2.8, 19, (1, 0.88, 0.72)),
        area([0, -2.0, 9.0], [0, 0, 2], 2.6, 1.2, 12),
        area([-4.4, 4.6, 5.2], [0, 0, 3], 0.7, 2.4, 18, (0.9, 0.94, 1)),
        area([4.4, 4.8, 4.6], [0, 0, 3], 0.5, 2.4, 12, (1, 0.93, 0.84)),
    ]
    for n, f, r in NEW:
        if ONLY and n not in ONLY:
            continue
        o = []
        for i, (x, h, rgb, sc, hw) in enumerate(
            (
                (0, H[0], GOLD, 0.80, 1.22),
                (-2.36, H[1], SILVER, 0.56, 1.12),
                (2.36, H[2], BR, 0.53, 1.12),
            )
        ):
            y = 0.0 if i == 0 else 0.16
            o += [
                box(x, y, 0, h - 0.05, hw, 1.0, stone(3 + i)),
                box(x, y, h - 0.05, h, hw + 0.012, 1.012, twos(metal(rgb, 0.12))),
            ]
            # the champion's trophy keeps its own metal; the others get a medal
            if i == 0:
                c = f(x=x, y=y, z=h, sc=sc, rot=r)
            else:
                c = place_medal(n, f, rgb, x=x, y=y, z=h, sc=sc)
            o.append(c)
        render(
            o,
            [0, -17, 3.0],
            [0, 0, 2.3],
            16.4,
            N(1500),
            N(920),
            SP,
            os.path.join(WORK, "podium-" + n),
            LP,
            floorm=FL,
        )


if __name__ == "__main__":
    scenes = {
        "trophies": trophies,
        "medals": medals,
        "hero": hero,
        "hero-phone": hero_phone,
        "podiums": podiums,
    }
    for name in sys.argv[1:] or scenes:
        scenes[name]()
    finish(WORK)
