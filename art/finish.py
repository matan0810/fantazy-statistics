"""Melts the renders' floors into the page's black and writes them to src/assets/art."""

import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "../src/assets/art")
BG = np.array([9, 9, 9.0])
WIDTH = {
    "hero": 1600,
    "hero-phone": 1000,
    "trophy-ucl": 640,
    "trophy-world-cup": 520,
    "trophy-euro": 520,
    "trophy-ligat-haal": 520,
    **{f"medal-{c}-{p}": 320 for c in ("ucl", "world-cup", "euro", "ligat-haal") for p in (2, 3)},
    "podium-ucl": 1500,
    "podium-world-cup": 1400,
    "podium-euro": 1400,
    "podium-ligat-haal": 1400,
}


def light(a):
    """How much of each pixel to keep: nothing near the background, all of what shines."""
    t = np.clip(((a - BG).max(2, keepdims=True) - 5) / 9, 0, 1)
    return t * t * (3 - 2 * t)


def finish(folder):
    for name, width in WIDTH.items():
        f = os.path.join(folder, name + ".png")
        if not os.path.exists(f):
            continue
        im = Image.open(f).convert("RGB")
        a = np.asarray(im).astype(float)
        h, w = a.shape[:2]
        x = np.linspace(0, 1, w)[None, :, None]
        y = np.linspace(0, 1, h)[:, None, None]
        if name.startswith("podium"):
            top = np.where(x < 0.338, 0.70, np.where(x < 0.662, 0.58, 0.775))
            k = np.where(y < top, light(a), 1)
            k = np.where((x < 0.043) | (x > 0.957), 0, k)
        else:
            k = np.clip((1 - y) / 0.07, 0, 1) * light(a)
            k = k * (
                np.clip((0.60 - x) / 0.05, 0, 1)
                if name == "hero"
                else np.clip(np.minimum(x, 1 - x) / 0.04, 0, 1)
            )
        im = Image.fromarray((BG + (a - BG) * k).round().clip(0, 255).astype("uint8"))
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, name + ".webp"), quality=86, method=6)
        print(name, im.size)
