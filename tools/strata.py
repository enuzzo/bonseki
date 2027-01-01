"""Makes src/land/scans/macigno* from flat photographs of a wall of upright beds.

    python tools/strata.py <out> <picture a> <picture b>

Each picture is 8 by 8 m of rock under an even sky, so what is dark lies deep: the
relief is read from there. Left and right are cut in the darkest gap between two
beds, and top and bottom are mirrored by the engine, so any picture stands beside
any other. Writes the colours, the relief (slope across, slope down, crevices) and
a coarse relief for the geometry, 3 cm to a step (src/land/strata.mjs).
"""
import struct
import sys

import numpy as np
from PIL import Image

SIDE, COARSE, SPAN, DEEP = 2048, 256, 8.0, 0.16



def blur(a, sigma):
    """Gaussian blur; the picture goes on past its borders as in a mirror."""
    for axis, size in enumerate(np.broadcast_to(sigma, a.ndim)):
        n = a.shape[axis]
        wide = np.concatenate([a, np.flip(a, axis)], axis)
        k = np.exp(-2 * (np.pi * np.fft.rfftfreq(2 * n) * size) ** 2)
        k = k.reshape([-1 if i == axis else 1 for i in range(a.ndim)])
        wide = np.fft.irfft(np.fft.rfft(wide, axis=axis) * k, 2 * n, axis)
        a = np.take(wide, range(n), axis).astype(np.float32)
    return a


out, *pictures = sys.argv[1:]
colours, details, coarse = [], [], []
for path in pictures:
    im = np.asarray(Image.open(path).convert("RGB"), np.float32) / 255
    h, w, _ = im.shape
    grey = im @ np.float32([0.3, 0.55, 0.15])
    # The cut: a gap near each border that stays dark from top to bottom.
    column = blur(grey.mean(0), 3)
    edge = w // 12
    a, b = int(column[:edge].argmin()), w - edge + int(column[-edge:].argmin())
    im = im[:, max(a, 5) : min(b, w - 6) + 1]
    im = np.asarray(
        Image.fromarray((im * 255).astype("u1")).resize((SIDE, SIDE), Image.LANCZOS),
        np.float32,
    ) / 255
    linear = im**2.2
    grey = linear @ np.float32([0.3, 0.55, 0.15])
    wide = blur(grey, 200)
    linear *= (grey.mean() / wide)[..., None]
    grey *= grey.mean() / wide
    tone = np.log(np.maximum(grey, 0.004))
    # Three sizes of relief: beds, their blocks, the grain of the stone.
    bed = blur(tone, (40, 7))
    block = blur(tone, 5) - bed
    grain = blur(tone, 1.2) - bed - block
    relief = bed + 0.7 * block + 0.16 * grain
    lo, hi = np.percentile(relief, [2, 97])
    relief = np.clip((relief - lo) / (hi - lo), 0, 1) ** 0.8
    metre = SIDE / SPAN
    dy, dx = np.gradient(relief * DEEP * metre)
    length = np.sqrt(dx**2 + dy**2 + 1)
    hollow = np.clip(1 + 2.2 * (relief - blur(relief, 22)), 0, 1)
    print(path, "cut", a, b, "mean", (linear.mean((0, 1)) ** (1 / 2.2) * 255).round())
    colours.append(np.clip(linear, 0, 1) ** (1 / 2.2))
    details.append(np.stack([0.5 - 0.5 * dx / length, 0.5 + 0.5 * dy / length, hollow], -1))
    step = SIDE // COARSE
    soft = blur(relief, 4)
    coarse.append(soft.reshape(COARSE, step, COARSE, step).mean((1, 3)))

sheet = lambda a: Image.fromarray((np.concatenate(a) * 255 + 0.5).astype("u1"))
sheet(colours).save(f"{out}/macigno-colour.webp", quality=84, method=6)
sheet(details).save(f"{out}/macigno-detail.webp", quality=86, method=6)
with open(f"{out}/macigno.bin", "wb") as f:
    f.write(struct.pack("<2I", len(coarse), COARSE))
    f.write((np.concatenate(coarse) * 255 + 0.5).astype("u1").tobytes())
