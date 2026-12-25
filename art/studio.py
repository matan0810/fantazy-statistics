"""Meshes, metals, lights and the camera shared by the trophies and the medals."""

import atexit
import os
import shutil
import tempfile
import numpy as np
import mitsuba as mi
from denoise import den

mi.set_variant("llvm_ad_rgb")
from mitsuba import ScalarTransform4f as T


def spline(P, n=60):
    P = np.array(P, float)
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    o = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, n, endpoint=(i == len(Q) - 3))[:, None]
        a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        o.append(
            0.5
            * (
                (2 * b)
                + (-a + c) * t
                + (2 * a - 5 * b + 4 * c - d) * t**2
                + (-a + 3 * b - 3 * c + d) * t**3
            )
        )
    return np.vstack(o)


def grid(V, nu, nv, name, flip=False):
    i = np.arange(nu - 1)[:, None]
    j = np.arange(nv - 1)[None, :]
    a = (i * nv + j).ravel()
    b = a + 1
    c = a + nv
    d = c + 1
    F = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, c], 1)])
    F = F[:, ::-1] if flip else F
    G = V.reshape(nu, nv, 3)
    du = np.gradient(G, axis=0)
    dv = np.gradient(G, axis=1)
    # closed direction: wrap the gradient so there is no seam
    if np.allclose(G[:, 0], G[:, -1]):
        dv[:, 0] = dv[:, -1] = (G[:, 1] - G[:, -2]) / 2
    N = np.cross(du, dv)
    L = np.linalg.norm(N, axis=2, keepdims=True)
    N = np.where(L > 1e-12, N / np.maximum(L, 1e-12), [0, 0, 1.0])
    N = -N if not flip else N
    N = (-N).reshape(-1, 3)
    K[0] += 1
    f = os.path.join(WORK, f"m{K[0]}_{name}.ply")
    va = np.empty(len(V), dtype=[(k, "<f4") for k in ("x", "y", "z", "nx", "ny", "nz")])
    for q, k in enumerate("xyz"):
        va[k] = V[:, q]
        va["n" + k] = N[:, q]
    fa = np.empty(len(F), dtype=[("n", "u1"), ("i", "<i4", (3,))])
    fa["n"] = 3
    fa["i"] = F
    with open(f, "wb") as h:
        h.write(
            (
                "ply\nformat binary_little_endian 1.0\nelement vertex %d\n" % len(V)
                + "".join("property float %s\n" % k for k in ("x", "y", "z", "nx", "ny", "nz"))
                + "element face %d\nproperty list uchar int vertex_indices\nend_header\n" % len(F)
            ).encode()
        )
        h.write(va.tobytes())
        h.write(fa.tobytes())
    return f


# meshes and textures of one run
WORK = tempfile.mkdtemp(prefix="pantheon-")
atexit.register(shutil.rmtree, WORK, ignore_errors=True)
K = [0]


def lathe(P, flute=None, smooth=True, nv=385, twist=0):
    P = (
        spline(P, 40)
        if smooth
        else np.vstack([np.linspace(P[i], P[i + 1], 6) for i in range(len(P) - 1)]).astype(float)
    )
    a = np.linspace(0, 2 * np.pi, nv)
    nu = len(P)
    r = P[:, 0][:, None] * np.ones((1, nv))
    if flute is not None:
        k, d = flute
        t = np.linspace(0, 1, nu)[:, None]
        w = np.sin(np.pi * np.clip(t * 1.02, 0, 1)) ** 0.6
        r = r * (1 + d * w * (np.abs(np.cos(k * (a[None, :] + twist * t) / 2)) - 0.6))
    V = np.stack([r * np.cos(a), r * np.sin(a), P[:, 1][:, None] * np.ones((1, nv))], 2).reshape(
        -1, 3
    )
    return grid(V, nu, nv, "l")


def tube(C, rad, nv=49):
    C = spline(C, 30)
    n = len(C)
    t = np.gradient(C, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    b = np.array([0, 1.0, 0])
    u = np.cross(t, b)
    u /= np.linalg.norm(u, axis=1)[:, None]
    R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rad)), rad)[:, None, None]
    a = np.linspace(0, 2 * np.pi, nv)[None, :, None]
    V = C[:, None] + R * (np.cos(a) * u[:, None] + np.sin(a) * b[None, None])
    return grid(V.reshape(-1, 3), n, nv, "t")


def metal(rgb, al):
    return {
        "type": "roughconductor",
        "material": "none",
        "alpha": al,
        "distribution": "ggx",
        "specular_reflectance": {"type": "rgb", "value": rgb},
    }


GOLD = [0.93, 0.70, 0.385]
SILVER = [0.86, 0.86, 0.87]
STONE = {
    "type": "principled",
    "base_color": {"type": "rgb", "value": [0.012, 0.011, 0.010]},
    "roughness": 0.16,
    "specular": 0.55,
}


class Cup:
    def __init__(s, x=0, y=0, z=0, sc=1, rot=0, rgb=GOLD, al=0.085):
        s.o = []
        s.tr = T().translate([x, y, z]).rotate([0, 0, 1], rot).scale(sc)
        s.m = twos(metal(rgb, al))

    def add(s, f, m=None):
        s.o.append({"type": "ply", "filename": f, "to_world": s.tr, "bsdf": m or s.m})
        return s

    def L(s, *a, **k):
        return s.add(lathe(*a, **k))

    def ring(s, r, z, h=0.03, b=0.03):
        return s.L(
            [
                (r - 0.02, z - h),
                (r + b * 0.75, z - h * 0.7),
                (r + b, z),
                (r + b * 0.75, z + h * 0.7),
                (r - 0.02, z + h),
            ]
        )

    def handles(s, C, rad):
        for g in (1, -1):
            s.add(tube([(g * x, 0, z) for x, z in C], rad))
        return s

    def plinth(s, r=0.62, h=0.42):
        s.add(
            lathe(
                [(r + 0.028, 0.075), (r + 0.045, 0.08), (r + 0.045, 0.1), (r + 0.028, 0.105)],
                smooth=False,
            )
        )
        s.add(
            lathe(
                [
                    (r - 0.022, h - 0.1),
                    (r - 0.005, h - 0.095),
                    (r - 0.005, h - 0.075),
                    (r - 0.022, h - 0.07),
                ],
                smooth=False,
            )
        )
        s.add(
            lathe(
                [
                    (0, 0),
                    (r, 0),
                    (r + 0.03, 0.02),
                    (r + 0.03, 0.07),
                    (r, 0.1),
                    (r - 0.02, 0.12),
                    (r - 0.02, h - 0.05),
                    (r - 0.04, h),
                    (0, h),
                ],
                smooth=False,
            ),
            STONE,
        )
        return s


def twos(b):
    return {"type": "twosided", "bsdf": b}


def area(o, t, w, h, I, c=(1, 0.93, 0.82)):
    return {
        "type": "rectangle",
        "to_world": T().look_at(o, t, [0, 0, 1.0001]).scale([w, h, 1]),
        "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [I * v for v in c]}},
    }


def film(W, H, crop=None):
    """The whole picture, or only a part of it: x, y, width and height in its pixels."""
    f = {"type": "hdrfilm", "width": W, "height": H, "rfilter": {"type": "box"}}
    if crop:
        for k, v in zip(("offset_x", "offset_y", "width", "height"), crop):
            f["crop_" + k] = v
    return f


def render(
    objs, cam, tgt, fov, W, H, spp, out, lights, floor=True, floorm=None, exp=1.0, crop=None
):
    s = {
        "type": "scene",
        "integrator": {"type": "path", "max_depth": 9, "hide_emitters": True},
        "sensor": {
            "type": "perspective",
            "fov": fov,
            "fov_axis": "y",
            "to_world": T().look_at(cam, tgt, [0, 0, 1]),
            "film": film(W, H, crop),
            "sampler": {"type": "independent", "sample_count": spp},
        },
        "env": {"type": "constant", "radiance": {"type": "rgb", "value": [0.006, 0.0055, 0.005]}},
    }
    for i, l in enumerate(lights):
        s[f"l{i}"] = l
    n = 0
    for c in objs:
        for o in (c.o if isinstance(c, Cup) else [c]):
            s[f"o{n}"] = o
            n += 1
    if floor:
        s["floor"] = {
            "type": "rectangle",
            "to_world": T().scale([40, 40, 1]),
            "bsdf": floorm
            or {
                "type": "principled",
                "base_color": {"type": "rgb", "value": [0.006, 0.0055, 0.005]},
                "roughness": 0.3,
                "specular": 0.45,
            },
        }
    a = np.array(mi.render(mi.load_dict(s), spp=spp))[..., :3] * exp
    a = den(a)
    tone(a, out)


def tone(a, out, bg=(9, 9, 9)):
    from PIL import Image

    x = np.maximum(a, 0)
    x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)
    x = np.clip(x, 0, 1)
    s = np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - 0.055)
    b = np.array(bg) / 255
    Image.fromarray((255 * (b + np.clip(s, 0, 1) * (1 - b))).astype(np.uint8)).save(out + ".png")
