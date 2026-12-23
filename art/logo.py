"""Renders the site's logo, a temple with the trophy in it, in the medals' gold relief.

    python art/logo.py

The drawing is art/masks/logo.png: white on black, 1000 x 1000. Writes src/assets/logo.webp
for the header and art/logo.png, from which scripts/brand.ts draws the app icons.
"""

import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
from medals import HERE, ML, bevel, field, shoot
from studio import WORK

if __name__ == "__main__":
    m = np.asarray(Image.open(os.path.join(HERE, "masks/logo.png")).convert("L")) / 255.0
    H = gf((bevel(m, 14) * 0.6 + bevel(m, 46) * 0.4) * 0.1, 1.5)
    out = os.path.join(WORK, "logo")
    mesh = field(H, 1, 1, "logo")
    shoot(mesh, None, None, 1.0, 1.0, 1000, 1000, out, ML, spp=128, enamel=False, al=0.16)
    im = Image.open(out + ".png").convert("RGB")
    im.putalpha(Image.fromarray((m * 255).astype(np.uint8)))
    im.resize((640, 640), Image.LANCZOS).save(os.path.join(HERE, "logo.png"), optimize=True)
    im.resize((192, 192), Image.LANCZOS).save(
        os.path.join(HERE, "../src/assets/logo.webp"), quality=90, method=6
    )
