"""Renders the players' enamel medals to src/assets/medals/<player id>.webp.

    python art/medals.py [id ...]     (all players by default)

The colour is the player's own from src/data/players.json. The drawing is art/masks/<id>.png:
white on black, 1000 x 1000, inside the middle 60%.
"""

import json
import os
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
from studio import *

HERE = os.path.dirname(os.path.abspath(__file__))
# Silver as a chart line, but black enamel on the medal, where grey would look unfinished.
ONYX = {"7"}


def hx(c):
    return [((int(c[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (1, 3, 5)]


def field(H, sx, sy, name):  # height image -> mesh with uv, x right, z up, facing -y
    h, w = H.shape
    xs = np.linspace(-sx, sx, w)
    zs = np.linspace(sy, -sy, h)
    X, Z = np.meshgrid(xs, zs)
    dx = 2 * sx / (w - 1)
    dz = 2 * sy / (h - 1)
    gx = np.gradient(H, axis=1) / dx
    gz = -np.gradient(H, axis=0) / dz
    n = np.stack([-gx, -np.ones_like(H), -gz], 2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    V = np.stack([X, -H, Z], 2).reshape(-1, 3)
    N_ = n.reshape(-1, 3)
    U, W = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    i = np.arange(h - 1)[:, None] * w + np.arange(w - 1)[None]
    a = i.ravel()
    F = np.concatenate([np.stack([a, a + w, a + 1], 1), np.stack([a + 1, a + w, a + w + 1], 1)])
    va = np.empty(len(V), dtype=[(k, "<f4") for k in ("x", "y", "z", "nx", "ny", "nz", "u", "v")])
    for q, k in enumerate("xyz"):
        va[k] = V[:, q]
        va["n" + k] = N_[:, q]
    va["u"] = U.ravel()
    va["v"] = W.ravel()
    fa = np.empty(len(F), dtype=[("n", "u1"), ("i", "<i4", (3,))])
    fa["n"] = 3
    fa["i"] = F
    f = os.path.join(WORK, name + ".ply")
    open(f, "wb").write(
        (
            "ply\nformat binary_little_endian 1.0\nelement vertex %d\n" % len(V)
            + "".join("property float %s\n" % k for k in va.dtype.names)
            + "element face %d\nproperty list uchar int vertex_indices\nend_header\n" % len(F)
        ).encode()
        + va.tobytes()
        + fa.tobytes()
    )
    return f


def bevel(m, w):
    d = edt(m > 0.5)
    t = np.clip(d / w, 0, 1)
    return np.sqrt(1 - (1 - t) ** 2)


def shoot(f, maskf, col, sx, sy, W, Hh, out, lights, spp=96, rgb=GOLD, al=0.13, enamel=True):
    metalb = metal(rgb, al)
    b = (
        metalb
        if not enamel
        else {
            "type": "blendbsdf",
            "weight": {"type": "bitmap", "filename": maskf, "raw": True},
            "a": {
                "type": "principled",
                "base_color": {"type": "rgb", "value": col},
                "roughness": 0.33,
                "specular": 0.5,
                "clearcoat": 1.0,
                "clearcoat_gloss": 0.92,
            },
            "b": metalb,
        }
    )
    s = {
        "type": "scene",
        "integrator": {"type": "path", "max_depth": 6, "hide_emitters": True},
        "sensor": {
            "type": "orthographic",
            "to_world": T().look_at([0, -10, 0], [0, 0, 0], [0, 0, 1]).scale([sx, sx, 1]),
            "film": {"type": "hdrfilm", "width": W, "height": Hh, "rfilter": {"type": "box"}},
            "sampler": {"type": "independent"},
        },
        "env": {"type": "constant", "radiance": {"type": "rgb", "value": [0.10, 0.095, 0.085]}},
        "m": {"type": "ply", "filename": f, "bsdf": twos(b)},
    }
    for i, l in enumerate(lights):
        s[f"l{i}"] = l
    a = np.array(mi.render(mi.load_dict(s), spp=spp))[..., :3]
    a = den(a)
    tone(a, out)
    return a


ML = [
    area([-3.6, -4.2, 4.4], [0, 0, 0], 1.5, 1.1, 15),
    area([4.6, -3.0, -0.6], [0, 0, 0], 0.5, 2.6, 7, (1, 0.86, 0.68)),
    area([-0.5, -6.5, 6.5], [0, 0, 0], 2.2, 0.5, 9),
    area([-1.2, -3.0, -5.2], [0, 0, 0], 1.6, 0.5, 3.2, (0.85, 0.92, 1)),
]


def medal(key, color, out, px=440):
    n = 1000
    y, x = np.mgrid[0:n, 0:n]
    r = np.hypot(x - 499.5, y - 499.5) / 499.5
    m = (
        np.asarray(Image.open(os.path.join(HERE, "masks", f"{key}.png")).convert("L")).astype(float)
        / 255
    )
    H = np.zeros((n, n))
    em = gf(bevel(m, 17) * 0.062, 1.6)
    rim = np.clip(1 - ((r - 0.925) / 0.066) ** 2, 0, 1) ** 0.5 * 0.115
    inner = np.clip(1 - ((r - 0.835) / 0.012) ** 2, 0, 1) ** 0.5 * 0.022
    H = np.maximum.reduce([em, rim, inner])
    W = np.clip(
        np.maximum.reduce(
            [
                gf((m > 0.5).astype(float), 1.0),
                (np.abs(r - 0.925) < 0.0665).astype(float),
                (np.abs(r - 0.835) < 0.0125).astype(float),
            ]
        ),
        0,
        1,
    )
    W[r > 0.99] = 1
    H[r > 0.992] = -0.12
    H = gf(H, 0.7)
    Image.fromarray((W * 255).astype(np.uint8)).save(os.path.join(WORK, f"enamel{out}.png"))
    c = np.array(hx(color))
    g = c.mean()
    c = np.clip(g + (c - g) * 1.25, 0, 1) * 0.17 + 0.002
    if key in ONYX:
        c = np.array([0.0065, 0.0065, 0.0075])
    shoot(
        field(H, 1, 1, f"medal{out}"),
        os.path.join(WORK, f"enamel{out}.png"),
        [float(v) for v in c],
        1.0,
        1.0,
        px,
        px,
        os.path.join(WORK, out),
        ML,
    )
    im = Image.open(os.path.join(WORK, out + ".png")).convert("RGB")
    yy, xx = np.mgrid[0:px, 0:px]
    rr = np.hypot(xx - (px - 1) / 2, yy - (px - 1) / 2)
    al = np.clip(px / 2 * 0.988 - rr, 0, 1)
    im.putalpha(Image.fromarray((al * 255).astype(np.uint8)))
    im.resize((264, 264), Image.LANCZOS).save(
        os.path.join(HERE, "../src/assets/medals", out + ".webp"), quality=88, method=6
    )
    print("medal", out)


if __name__ == "__main__":
    with open(os.path.join(HERE, "../src/data/players.json")) as f:
        players = json.load(f)
    for p in players:
        if not sys.argv[1:] or str(p["id"]) in sys.argv[1:]:
            medal(str(p["id"]), p["color"], str(p["id"]))
