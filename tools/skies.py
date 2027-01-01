"""Panoramas for src/render/skies from the pictures Codex made.

    python3 tools/skies.py <folder> meadow=giorno lake=oro city=notte ...

Brings each to 2:1, closes the seam between its two edges and writes a small
webp: they are out of focus, 1536 pixels hold everything there is.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

W, H, SEAM = 1536, 768, 220
# Clouds that are read as clouds keep their edges.
SHARP = {"sunset", "sea", "moonlit", "summer"}
# The meadow would lend its green to everything in front of it.
COLOUR = {"meadow": 0.62, "lake": 0.9}
out = Path(__file__).resolve().parent.parent / "src/render/skies"
out.mkdir(exist_ok=True)
folder = Path(sys.argv[1])
for pair in sys.argv[2:]:
    name, source = pair.split("=")
    im = Image.open(folder / f"{source}.png").convert("RGB")
    wide = im.resize((W + SEAM, H), Image.LANCZOS).filter(
        ImageFilter.GaussianBlur(0.6 if name in SHARP else 1.2)
    )
    a = np.asarray(wide, np.float32)
    # Spread the difference between the two edges over the whole turn, so that
    # the light changes slowly instead of jumping.
    def edge(at):
        column = a[:, at : at + SEAM].mean(1, keepdims=True)
        pad = np.pad(column, ((60, 60), (0, 0), (0, 0)), "edge")
        return np.stack([np.convolve(pad[:, 0, c], np.ones(121) / 121, "valid") for c in range(3)], -1)[:, None]

    step = edge(0) - edge(W)
    x = np.arange(W + SEAM, dtype=np.float32)[None, :, None] / W
    a = a + step * (x - 0.5)
    grey = a @ np.array([0.3, 0.55, 0.15], np.float32)
    a = grey[..., None] + (a - grey[..., None]) * COLOUR.get(name, 1)
    # Then dissolve the last columns, which continue the first, into them.
    t = np.linspace(0, 1, SEAM, dtype=np.float32)[None, :, None]
    t = t * t * (3 - 2 * t)
    body = a[:, :W].copy()
    body[:, :SEAM] = a[:, W:] * (1 - t) + body[:, :SEAM] * t
    # Lossless: a few of these pixels fill the screen, and a lossy file shows its
    # squares there. The shader smooths between them, and the film adds the grain.
    Image.fromarray((body + 0.5).clip(0, 255).astype(np.uint8)).save(
        out / f"{name}.webp", lossless=True, quality=100, method=6
    )
    print(name, im.size, (out / f"{name}.webp").stat().st_size // 1024, "kB")
