"""Makes src/land/scans/macigno* from scanned walls of upright beds.

    python tools/strata.py <out> <folder>[:turn] ...

Each folder holds the four maps of a surface that repeats: colour.jpg, height.png,
normal.jpg (OpenGL) and ao.jpg; `turn` stands lying beds upright. Towards its left
and right border every wall passes into the first one, bed by bed, so any of them
stands beside any other; top and bottom are mirrored by the engine. Writes the
colours, the relief (slope across, slope up, crevices) and a coarse relief for the
geometry, 3 cm to a step (src/land/strata.mjs).
"""
import struct
import sys

import numpy as np
from PIL import Image

SIDE, COARSE = 2048, 256
# The stone of the site, in the light: grey, with ochre where it weathers.
MEAN = np.float32([0.235, 0.2, 0.15])


def blur(a, sigma):
    """Gaussian blur of something that repeats."""
    for axis in (0, 1):
        k = np.exp(-2 * (np.pi * np.fft.rfftfreq(a.shape[axis]) * sigma) ** 2)
        k = k.reshape([-1 if i == axis else 1 for i in range(a.ndim)])
        a = np.fft.irfft(np.fft.rfft(a, axis=axis) * k, a.shape[axis], axis)
    return a.astype(np.float32)


def read(path, mode="RGB"):
    im = Image.open(path)
    if mode == "L" and im.mode.startswith("I"):
        a = np.asarray(im, np.float32)
        a = np.asarray(Image.fromarray(a, "F").resize((SIDE, SIDE), Image.LANCZOS))
        return a / 65535
    return np.asarray(im.convert(mode).resize((SIDE, SIDE), Image.LANCZOS), np.float32) / 255


def wall(spec):
    folder, _, turn = spec.partition(":")
    colour = read(f"{folder}/colour.jpg") ** 2.2
    height = read(f"{folder}/height.png", "L")
    normal = read(f"{folder}/normal.jpg") * 2 - 1
    ao = read(f"{folder}/ao.jpg", "L")
    if turn:
        # What pointed right now points up, what pointed up now points left.
        colour, height, normal, ao = (np.rot90(a) for a in (colour, height, normal, ao))
        normal = np.stack([-normal[..., 1], normal[..., 0], normal[..., 2]], -1)
    grey = colour @ np.float32([0.3, 0.55, 0.15])
    # Even light, and the hue of the site with half of the wall's own variety.
    grey_even = grey / blur(grey, 260) * grey.mean()
    hue = colour / np.maximum(grey, 1e-4)[..., None]
    hue = (hue / hue.mean((0, 1))) ** 0.75
    level = grey_even / grey_even.mean()
    colour = MEAN * hue * (level**0.85)[..., None]
    # Large swellings belong to the ground the wall is laid on.
    height = height - blur(height, 300)
    lo, hi = np.percentile(height, [1, 99])
    height = np.clip((height - lo) / (hi - lo), 0, 1)
    hollow = np.clip(ao * (1 + 1.1 * (height - blur(height, 24))), 0, 1)
    return [colour, normal[..., :2] * 0.5 + 0.5, hollow, height]


out, *specs = sys.argv[1:]
walls = [wall(s) for s in specs]
first = walls[0]
# Near a border what stands higher covers what lies deeper.
x = np.abs(np.linspace(-1, 1, SIDE, dtype=np.float32))[None, :]
share = np.clip((x - 0.72) / 0.24, 0, 1)
for w in walls[1:]:
    k = share + 0.9 * (blur(first[3], 2) - blur(w[3], 2)) * 4 * share * (1 - share)
    k = np.clip((k - 0.35) / 0.3, 0, 1)
    k = k * k * (3 - 2 * k)
    for i in range(4):
        m = k[..., None] if w[i].ndim == 3 else k
        w[i] = w[i] * (1 - m) + first[i] * m

colours = [np.clip(w[0], 0, 1) ** (1 / 2.2) for w in walls]
details = [np.concatenate([w[1], w[2][..., None]], -1) for w in walls]
step = SIDE // COARSE
coarse = [
    blur(w[3], 4).reshape(COARSE, step, COARSE, step).mean((1, 3)) for w in walls
]
for s, c in zip(specs, colours):
    print(s, "mean", (c.mean((0, 1)) * 255).round())

sheet = lambda a: Image.fromarray((np.concatenate(a) * 255 + 0.5).clip(0, 255).astype("u1"))
sheet(colours).save(f"{out}/macigno-colour.webp", quality=84, method=6)
sheet(details).save(f"{out}/macigno-detail.webp", quality=86, method=6)
with open(f"{out}/macigno.bin", "wb") as f:
    f.write(struct.pack("<2I", len(coarse), COARSE))
    f.write((np.concatenate(coarse) * 255 + 0.5).clip(0, 255).astype("u1").tobytes())
