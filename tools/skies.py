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
SHARP = {"sunset", "sea", "moonlit", "summer", "forest", "woods"}
# The meadow would lend its green to everything in front of it.
COLOUR = {"meadow": 0.62, "lake": 0.9}
# Codex draws a forest as a wide lens sees it, its horizon too low and its trees
# far too large for a full turn. Where the horizon stands in the picture, from the
# top: it goes to half height, the trees shrink to a quarter, and the turn holds
# the picture four times, every other one mirrored.
LOW = {"forest": 0.592, "woods": 0.589}


def levelled(a, low):
    # Any glow in the sky would come four times: take the slow changes out.
    n = W // 5 | 1
    wide = np.pad(a, ((0, 0), (n // 2 + 1, n // 2), (0, 0)), "wrap").cumsum(1)
    slow = (wide[:, n:] - wide[:, :-n]) / n
    a = a * a.mean(1, keepdims=True) / slow
    h, w = 1024, 512
    e = (np.arange(h) + 0.5) / h * 2 - 1
    up = -np.sign(e) * (1 - (1 - np.abs(e)) ** 4)
    row = np.where(up > 0, low * (1 - up), low - (1 - low) * up) * H - 0.5
    row = row.clip(0, H - 1.001)
    k = row.astype(int)
    t = (row - k).astype(np.float32)[:, None, None]
    a = (a[k] * (1 - t) + a[k + 1] * t).reshape(h, w, W // w, 3).mean(2)
    return np.concatenate([a, a[:, ::-1]] * 2, 1)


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
    if name in LOW:
        body = levelled(body, LOW[name])
    # Lossless: a few of these pixels fill the screen, and a lossy file shows its
    # squares there. The shader smooths between them, and the film adds the grain.
    Image.fromarray((body + 0.5).clip(0, 255).astype(np.uint8)).save(
        out / f"{name}.webp", lossless=True, quality=100, method=6
    )
    print(name, im.size, (out / f"{name}.webp").stat().st_size // 1024, "kB")
