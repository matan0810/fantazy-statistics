"""Renders the enamel medals to public/medals/<name>.webp.

    python art/medals.py [name ...]     (all of them by default)

The drawing is art/masks/<name>.png: white on black, 1000 x 1000, inside the middle 60%. The
enamel is left out, as a transparent ground with its light and shade: the site puts the
player's colour behind it (src/ui/enamel.ts), so any player can wear any medal.
"""

import os
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
from studio import *

HERE = os.path.dirname(os.path.abspath(__file__))
PX = 440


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


def medal(name, px=PX):
    n = 1000
    y, x = np.mgrid[0:n, 0:n]
    r = np.hypot(x - 499.5, y - 499.5) / 499.5
    m = (
        np.asarray(Image.open(os.path.join(HERE, "masks", f"{name}.png")).convert("L")).astype(float)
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
    Image.fromarray((W * 255).astype(np.uint8)).save(os.path.join(WORK, f"enamel-{name}.png"))
    relief = field(H, 1, 1, f"medal-{name}")

    def shot(enamel):  # with a grey enamel of this lightness
        out = os.path.join(WORK, f"{name}-{enamel}")
        mask = os.path.join(WORK, f"enamel-{name}.png")
        shoot(relief, mask, [enamel] * 3, 1.0, 1.0, px, px, out, ML)
        return np.asarray(Image.open(out + ".png").convert("RGB")).astype(float) / 255

    # What a black enamel shows is the gold and the shine; what a grey one adds is where the
    # enamel is, and how much light falls on it.
    black = shot(0.0)
    through = (shot(0.05) - black).mean(2)
    r = r_of(px)
    # Away from the gold the enamel is smooth: the render's last grain would only weigh.
    open_ = through > 0.5 * np.median(through[r < 0.8])
    calm = np.clip((edt(open_) - 3) / 6, 0, 1)
    through, black = smooth(through, open_, calm), np.dstack(
        [smooth(black[..., i], open_, calm) for i in range(3)]
    )
    through = np.clip(through / through[(calm == 1) & (r < 0.8)].max(), 0, 1)
    solid = 1 - through
    disc = np.clip(px / 2 * (0.988 - r), 0, 1)
    rgb = np.clip(black / np.maximum(solid, 1e-3)[..., None], 0, 1)
    rgba = np.dstack([rgb, solid * disc])
    Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA").resize(
        (264, 264), Image.LANCZOS
    ).save(
        os.path.join(HERE, "../public/medals", name + ".webp"),
        quality=84,
        alpha_quality=80,
        method=6,
    )
    print("medal", name, flush=True)


def smooth(a, where, share):
    """`a` averaged with its neighbours inside `where`, as far as `share` says."""
    w = where.astype(float)
    mean = gf(a * w, 7) / np.maximum(gf(w, 7), 1e-3)
    return a * (1 - share) + mean * share


def r_of(px):
    y, x = np.mgrid[0:px, 0:px]
    return np.hypot(x - (px - 1) / 2, y - (px - 1) / 2) / (px / 2)


if __name__ == "__main__":
    masks = sorted(f[:-4] for f in os.listdir(os.path.join(HERE, "masks")) if f != "logo.png")
    for name in sys.argv[1:] or masks:
        medal(name)
