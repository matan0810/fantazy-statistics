"""The four trophies turning, for whoever turns one with a finger: every step of the turn in one
sheet, for each look. Writes public/spins/<look>/<competition>.webp, and for the three in the
hero picture hero-<layout>-<competition>.webp.

    SP=40 python art/spins.py light:euro dark:euro    # a sheet each, two minutes
    SP=40 python art/spins.py light:hero-wide-ucl     # the cup in the hero picture, as on a wide screen

The renderer holds on to memory: more than two sheets in one run may use all of it.

The first picture is the trophy as its still shows it. The two cups look the same after half a
turn, so half is drawn. The salver has a plain back: it swings to each side instead, and its
still is the middle picture. In the hero picture the whole scene is drawn at every step and only
the part around the trophy is kept (src/domain/heroSpots.json), so what stands in front of it, the
shadows and what the others mirror stay true. src/domain/spin.ts knows the same steps (a test compares sizes).
"""

import gc
import json
import os
import sys
import drjit as dr
import numpy as np
from PIL import Image
import daylight
import finish
import trophies as t
from studio import WORK, render

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../public/spins")
SPOTS = json.load(open(os.path.join(HERE, "../src/domain/heroSpots.json")))
SP = int(os.environ.get("SP", "40"))
W, H, COLUMNS = 360, 405, 6
STEPS = {
    "ucl": [i * 7.5 for i in range(24)],
    "euro": [i * 7.5 for i in range(24)],
    "world-cup": [i * 10 for i in range(36)],
    "ligat-haal": [i * 8 for i in range(-6, 7)],
}
CAMERA = ([0, -8.4, 2.0], [0, 0, 1.5], 24.6)


def melted(path, size, crop=None, ends=None):
    """As finish.py does for the stills: the floor goes into the page's black."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    left, top, w, h = crop or (0, 0, *size)
    x = np.linspace(0, 1, size[0])[None, left : left + w, None]
    y = np.linspace(0, 1, size[1])[top : top + h, None, None]
    k = np.clip((1 - y) / 0.07, 0, 1) * finish.light(a)
    k = k * np.clip((ends - x if ends else np.minimum(x, 1 - x)) / (0.05 if ends else 0.04), 0, 1)
    return Image.fromarray((finish.BG + (a - finish.BG) * k).round().clip(0, 255).astype("uint8"))


def frame(look, name, make, turn):
    if look == "light":
        daylight.OUT, daylight.SP = WORK, SP
        daylight.picture("spin", [make(rot=turn, rgb=daylight.METAL[name])], *CAMERA, W, H)
        return Image.open(os.path.join(WORK, "spin.webp")).convert("RGBA")
    out = os.path.join(WORK, "spin")
    render([make(rot=turn)], *CAMERA, W, H, SP * 2, out, t.HK, floorm=t.FL)
    return melted(out + ".png", (W, H))


def hero_frame(look, layout, name, turn):
    """The scene with one trophy turned, around it, at three quarters of the still's size."""
    spot = SPOTS[layout]
    size = [spot[k] * 3 // 4 for k in ("width", "height")]
    crop = [v * 3 // 4 for v in spot[name]]
    target, fov = (daylight.HERO if layout == "wide" else daylight.PHONE)[:2]
    camera = ([0, -9.2, 1.5], target, fov, *size)
    if look == "light":
        daylight.SP = SP
        return daylight.drawn(daylight.fam(**{name: turn}), *camera, crop=crop)
    out = os.path.join(WORK, "spin")
    render(t.fam({name: turn}), *camera, SP * 2, out, t.HK, floorm=t.FL, crop=crop)
    return melted(out + ".png", size, crop, 0.60 if layout == "wide" else None)


def drawn(look, what):
    if what.startswith("hero-"):
        _, layout, name = what.split("-", 2)
        return [lambda s=s: hero_frame(look, layout, name, s) for s in STEPS[name]]
    make, rest = {n: (make, rest) for n, make, rest in t.NEW}[what]
    return [lambda s=s: frame(look, what, make, rest + s) for s in STEPS[what]]


if __name__ == "__main__":
    for look, what in (w.split(":") for w in sys.argv[1:]):
        sheet = None
        frames = drawn(look, what)
        for i, draw in enumerate(frames):
            im = draw()
            w, h = im.size
            sheet = sheet or Image.new(
                im.mode,
                (w * COLUMNS, h * -(-len(frames) // COLUMNS)),
                (0, 0, 0, 0) if look == "light" else (9, 9, 9),
            )
            sheet.paste(im, (i % COLUMNS * w, i // COLUMNS * h))
            gc.collect()
            dr.flush_malloc_cache()
        os.makedirs(os.path.join(OUT, look), exist_ok=True)
        path = os.path.join(OUT, look, what + ".webp")
        sheet.save(path, quality=74, method=6, alpha_quality=80)
        print("sheet", path, sheet.size, os.path.getsize(path), flush=True)
