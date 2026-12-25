"""The four trophies turning, for whoever turns one with a finger: every step of the turn in one
sheet, for each look. Writes public/spins/<look>/<competition>.webp.

    SP=40 python art/spins.py light:euro dark:euro    # a sheet each, two minutes

The renderer holds on to memory: more than two sheets in one run may use all of it.

The first picture is the trophy as its still shows it. The two cups look the same after half a
turn, so half is drawn. The salver has a plain back: it swings to each side instead, and its
still is the middle picture. src/domain/spin.ts knows the same steps (a test compares sizes).
"""

import os
import sys
import numpy as np
from PIL import Image
import daylight
import finish
import trophies as t
from studio import WORK, render

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../public/spins")
SP = int(os.environ.get("SP", "40"))
W, H, COLUMNS = 360, 405, 6
STEPS = {
    "ucl": [i * 7.5 for i in range(24)],
    "euro": [i * 7.5 for i in range(24)],
    "world-cup": [i * 10 for i in range(36)],
    "ligat-haal": [i * 8 for i in range(-6, 7)],
}
CAMERA = ([0, -8.4, 2.0], [0, 0, 1.5], 24.6)


def melted(path):
    """As finish.py does for the stills: the floor goes into the page's black."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(float)
    x = np.linspace(0, 1, a.shape[1])[None, :, None]
    y = np.linspace(0, 1, a.shape[0])[:, None, None]
    k = np.clip((1 - y) / 0.07, 0, 1) * finish.light(a)
    k = k * np.clip(np.minimum(x, 1 - x) / 0.04, 0, 1)
    return Image.fromarray((finish.BG + (a - finish.BG) * k).round().clip(0, 255).astype("uint8"))


def frame(look, name, make, turn):
    if look == "light":
        daylight.OUT, daylight.SP = WORK, SP
        daylight.picture("spin", [make(rot=turn, rgb=daylight.METAL[name])], *CAMERA, W, H)
        return Image.open(os.path.join(WORK, "spin.webp")).convert("RGBA")
    out = os.path.join(WORK, "spin")
    render([make(rot=turn)], *CAMERA, W, H, SP * 2, out, t.HK, floorm=t.FL)
    return melted(out + ".png")


if __name__ == "__main__":
    wanted = sys.argv[1:] or [f"{look}:{n}" for look in ("light", "dark") for n in STEPS]
    trophy = {n: (make, rest) for n, make, rest in t.NEW}
    for look, name in (w.split(":") for w in wanted):
        make, rest = trophy[name]
        steps = STEPS[name]
        rows = -(-len(steps) // COLUMNS)
        mode = "RGBA" if look == "light" else "RGB"
        blank = (0, 0, 0, 0) if look == "light" else (9, 9, 9)
        sheet = Image.new(mode, (W * COLUMNS, H * rows), blank)
        for i, step in enumerate(steps):
            sheet.paste(frame(look, name, make, rest + step), (i % COLUMNS * W, i // COLUMNS * H))
        os.makedirs(os.path.join(OUT, look), exist_ok=True)
        path = os.path.join(OUT, look, name + ".webp")
        sheet.save(path, quality=74, method=6, alpha_quality=80)
        print("sheet", path, sheet.size, os.path.getsize(path), flush=True)
