"""Leaves for src/plants/scrub.js from the sheet of branches Codex made.

    python tools/scrub.py <fronde.png> [branches | ivy | jungle | canopy]

The sheet holds eight branches in two rows of four, on a transparent ground.
Each becomes one layer; its colour runs on under the transparent part, or every
leaf would wear a dark outline when seen from far.
"""

import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# The canopy is cushions of leaves seen from above, as wide as they are tall.
name = sys.argv[2] if len(sys.argv) > 2 else "branches"
square = name == "canopy"
W, H = (448, 448) if square else (320, 640)
# Below this much alpha a pixel is the pale air around a leaf.
air, leaf = (0.42, 0.4) if square else (0.06, 0.86)
out = Path(__file__).resolve().parent.parent / "src/plants/scrub"
out.mkdir(exist_ok=True)
im = Image.open(sys.argv[1]).convert("RGBA")
w, h = im.width / 4, im.height / 2
layers = []
for k in range(8):
    x, y = (k % 4) * w, (k // 4) * h
    cell = np.asarray(im.crop((round(x), round(y), round(x + w), round(y + h))), np.float32) / 255
    a = np.clip((cell[..., 3] - air) / leaf, 0, 1)
    # Cut to the branch, stem on the lower edge, one empty pixel around it.
    ys, xs = np.where(a > 0.3)
    cell[..., 3] = a
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    rgb = Image.fromarray((np.dstack([cell[..., :3] * a[..., None], a]) * 255).astype("u1"), "RGBA")
    rgb = rgb.crop(box).resize((W - 8, H - 4), Image.LANCZOS)
    page = Image.new("RGBA", (W, H))
    page.paste(rgb, (4, 4))
    p = np.asarray(page, np.float32) / 255
    colour, alpha = p[..., :3], p[..., 3:]
    fill, weight = colour.copy(), alpha.copy()
    for r in (2, 5, 12, 40, 120):
        # Pillow blurs bytes only: colour already multiplied by its alpha.
        page = Image.fromarray((np.dstack([colour * alpha, alpha]) * 255).astype("u1"), "RGBA")
        soft = np.dstack([np.asarray(c.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255 for c in page.split()])
        gap = 1 - np.clip(weight * 6, 0, 1)
        fill += gap * soft[..., :3]
        weight += gap * soft[..., 3:]
    fill /= np.maximum(weight, 1e-4)
    solid = colour / np.maximum(alpha, 1e-4)
    mix = np.clip(alpha * 3 - 0.5, 0, 1)
    layers.append(np.dstack([solid * mix + fill * (1 - mix), alpha]))
    print(k, box, f"cover {alpha.mean():.2f}")
sheet = Image.fromarray((np.clip(np.concatenate(layers), 0, 1) * 255).round().astype("u1"), "RGBA")
with tempfile.TemporaryDirectory() as tmp:
    png = Path(tmp) / "branches.png"
    sheet.save(png)
    subprocess.run(
        ["cwebp", "-quiet", "-exact", "-q", "86", "-alpha_q", "90", "-m", "6", str(png), "-o", str(out / f"{name}.webp")],
        check=True,
    )
print((out / f"{name}.webp").stat().st_size // 1024, "kB")
