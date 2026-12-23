"""The silver and bronze medals of second and third place: a disc with the competition's
trophy in relief, on a ribbon in the competition's colour, standing on a black plinth."""

import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from studio import *

RADIUS = 0.86
CENTRE = 1.19  # height of the disc's middle
RIBBON = {
    "ucl": "#1d3b8f",
    "world-cup": "#8f2a1e",
    "euro": "#0f6a70",
    "ligat-haal": "#2a6b3a",
}
_relief = {}


def linear(c):
    return np.array([((int(c[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (1, 3, 5)])


def trophy_relief(name, trophy, n=700):
    """The trophy itself, seen from the front, its depth pressed flat as on a coin."""
    if name in _relief:
        return _relief[name]
    s = {
        "type": "scene",
        "integrator": {"type": "aov", "aovs": "p:position"},
        "sensor": {
            "type": "orthographic",
            "to_world": T().look_at([0, -10, 1.62], [0, 0, 1.62], [0, 0, 1]).scale([1.86, 1.86, 1]),
            "film": {
                "type": "hdrfilm",
                "width": n,
                "height": n,
                "rfilter": {"type": "box"},
                "pixel_format": "rgb",
            },
            "sampler": {"type": "independent"},
        },
    }
    for i, o in enumerate(trophy(rot=0).o):
        s[f"o{i}"] = o
    a = np.array(mi.render(mi.load_dict(s), spp=64))
    depth = -a[..., -2]  # towards the viewer
    hit = np.abs(a[..., -3:]).sum(2) > 1e-6
    d = np.where(hit, depth, 0)
    lo = np.percentile(d[hit], 2)
    hi = d[hit].max()
    h = np.where(hit, 0.55 + 0.45 * np.clip((d - lo) / (hi - lo), 0, 1), 0)
    # the fine work (flutes, seams) counts for more on a coin than the great curves
    fine = np.where(hit, d - gaussian_filter(d, 7), 0)
    h = h + np.where(hit, np.clip(fine * 5, -0.3, 0.3), 0)
    _relief[name] = gaussian_filter(h, 1.1) * 0.075
    return _relief[name]


def face(name, trophy):
    """The disc's front, as a grid in polar steps so its edge is a true circle."""
    h = trophy_relief(name, trophy)
    n = h.shape[0]
    nu, nv = 420, 1081
    r = np.linspace(0.0005, 1, nu)[:, None]
    a = np.linspace(0, 2 * np.pi, nv)[None]
    x, z = r * np.cos(a), r * np.sin(a)
    # the trophy fills the middle of the disc
    k = 0.80
    px = (x / k + 1) / 2 * (n - 1)
    py = (1 - z / k) / 2 * (n - 1)
    H = map_coordinates(h, [py, px], order=1, cval=0)
    rim = np.clip(1 - ((r - 0.945) / 0.055) ** 2, 0, 1) ** 0.5 * 0.085
    t = (a / (2 * np.pi) * 72) % 1 - 0.5
    bead = np.sqrt(np.clip(1 - ((r - 0.845) / 0.026) ** 2 - (t / 0.36) ** 2, 0, 1)) * 0.035
    H = np.maximum(np.maximum(H, rim), bead)
    V = np.stack([x * RADIUS, -0.05 - H * RADIUS, z * RADIUS + CENTRE], 2)
    return grid(V.reshape(-1, 3), nu, nv, "f")


def ribbon_cloth(name):
    f = os.path.join(WORK, f"ribbon-{name}.png")
    c = linear(RIBBON[name]) * 0.27
    x = np.abs(np.linspace(-1, 1, 512))
    col = np.repeat(c[None], 512, 0)
    col[(x > 0.62) & (x < 0.74)] = [0.42, 0.36, 0.26]
    y = np.arange(512)[:, None, None]
    weave = 1 + 0.10 * np.sin(y * np.pi / 2)
    s = np.clip(col[None] * weave, 0, 1)
    s = np.where(s <= 0.0031308, 12.92 * s, 1.055 * s ** (1 / 2.4) - 0.055)
    Image.fromarray((s * 255).astype(np.uint8)).save(f)
    return {
        "type": "principled",
        "base_color": {"type": "bitmap", "filename": f},
        "roughness": 0.55,
        "specular": 0.35,
        "sheen": 0.8,
    }


def ribbon(top=3.02, bottom=2.17, half=0.36):
    """A strip that narrows to the ring, as an OBJ because it needs texture coordinates."""
    nu, nv = 60, 41
    f = os.path.join(WORK, "ribbon.obj")
    lines = []
    for i in range(nu):
        v = i / (nu - 1)
        w = half * (1 if v < 0.62 else 1 - 0.80 * (v - 0.62) / 0.38)
        for j in range(nv):
            u = j / (nv - 1)
            x = (2 * u - 1) * w
            y = -0.02 - 0.018 * np.cos((2 * u - 1) * np.pi * 1.5) * (0.4 + v)
            lines.append(f"v {x:.5f} {y:.5f} {top + (bottom - top) * v:.5f}")
            # the stripes run straight and are cut by the taper
            lines.append(f"vt {0.5 + x / half / 2:.5f} {v:.5f}")
    for i in range(nu - 1):
        for j in range(nv - 1):
            a = i * nv + j + 1
            b, c, d = a + 1, a + nv, a + nv + 1
            lines.append(f"f {a}/{a} {c}/{c} {d}/{d}")
            lines.append(f"f {a}/{a} {d}/{d} {b}/{b}")
    with open(f, "w") as h:
        h.write("\n".join(lines))
    return f


def bar(z, half, rgb):
    return {
        "type": "cube",
        "to_world": T().translate([0, -0.02, z]).scale([half, 0.055, 0.035]),
        "bsdf": twos(metal(rgb, 0.08)),
    }


def place_medal(name, trophy, rgb, **k):
    m = Cup(rgb=rgb, al=0.115, **k).plinth(0.46, 0.34)
    base = m.tr
    m.add(face(name, trophy))
    # the edge and the back
    m.tr = base.translate([0, 0, CENTRE]).rotate([1, 0, 0], 90)
    m.L(
        [(RADIUS, 0.05), (RADIUS + 0.012, 0.0), (RADIUS, -0.05), (0.001, -0.05)],
        smooth=False,
    )
    m.tr = base
    ring = 2.11
    a = np.linspace(0, 2 * np.pi, 17)
    m.add(tube([(0.085 * np.cos(t), -0.02, ring + 0.085 * np.sin(t)) for t in a], [0.024, 0.024]))
    m.o.append(
        {
            "type": "obj",
            "filename": ribbon(),
            "to_world": base,
            "bsdf": twos(ribbon_cloth(name)),
        }
    )
    for z, half in ((3.03, 0.40),):
        b = bar(z, half, rgb)
        b["to_world"] = base @ b["to_world"]
        m.o.append(b)
    return m
