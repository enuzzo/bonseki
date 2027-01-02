"""Falling water for src/water/tall-fall.js: four strips side by side, from a whole
veil to spray, photographed white on black. Makes the sheet repeat from top to
bottom and keeps only its brightness.

    python tools/falling.py <photograph.png>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SIDE, BLEND = 1024, 150

im = Image.open(sys.argv[1]).convert("L").resize((SIDE, SIDE + BLEND), Image.LANCZOS)
a = np.asarray(im, np.float32) / 255
# The last rows fade into the first ones, in light and not in density.
t = np.linspace(0, 1, BLEND)[:, None]
t = t * t * (3 - 2 * t)
out = a[:SIDE].copy()
out[:BLEND] = np.sqrt((a[:BLEND] ** 2) * t + (a[SIDE:] ** 2) * (1 - t))
out = np.clip((out - 0.025) / 0.975, 0, 1)
to = Path(__file__).parent.parent / "src/water/falling.webp"
Image.fromarray((out * 255).round().astype("u1")).save(to, quality=86, method=6)
print(to.stat().st_size // 1024, "kB")
