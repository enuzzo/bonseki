"""Turn photographs and scans of surfaces into the two sheets the engine reads.

python tools/surfaces.py <folder with the photographs and scans> [<out>]

Each photograph becomes a square that repeats without a seam, holding only how
every point differs from its surroundings: colour as a ratio, one is the middle,
and relief guessed from fine light and shade. The engine keeps its own colours.
A scan (Poly Haven, CC0) repeats already and brings its measured relief.
"""

import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

# In the order of src/render/surfaces.js.
NAMES = "intonaco legno pietra terracotta asfalto cemento roccia metallo terreno".split()
SCANS = "wood_textured_concrete wood_planks_grey sakura_bark".split()
SIDE = 1024
BAND = 0.2  # how much of the picture is spent on closing it


def soften(a, sigma):
    """A Gaussian on a picture that repeats, through its spectrum."""
    fy = np.fft.fftfreq(a.shape[0])[:, None]
    fx = np.fft.rfftfreq(a.shape[1])[None]
    k = np.exp(-2 * (np.pi * sigma) ** 2 * (fx**2 + fy**2))
    return np.fft.irfft2(np.fft.rfft2(a, axes=(0, 1)) * k[..., None], a.shape[:2], (0, 1))


def close(a):
    """Join the right edge to the left one. The two sides are different sand:
    dividing by the length of the weights keeps their contrast while they mix."""
    n = a.shape[1]
    band = int(n * BAND)
    t = np.linspace(0, 1, band)[None, :, None]
    t = t * t * (3 - 2 * t)
    a = a.copy()
    a[:, :band] = (a[:, :band] * t + a[:, n - band :] * (1 - t)) / np.hypot(t, 1 - t)
    return a[:, : n - band]


def sheet(path):
    im = Image.open(path).convert("RGB")
    s = min(im.size)
    im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2))
    c = (np.asarray(im, float) / 255) ** 2.2
    lit = np.log(c + 0.004)
    # Reflect before removing the broad shades, or the edges bend.
    wide = np.pad(lit, ((s, s), (s, s), (0, 0)), "symmetric")
    lit = lit - soften(wide, s / 9)[s : 2 * s, s : 2 * s]
    lit = close(close(lit).transpose(1, 0, 2)).transpose(1, 0, 2)
    lit = np.stack(
        [
            np.asarray(Image.fromarray(lit[..., i].astype("f4")).resize((SIDE, SIDE), Image.LANCZOS), float)
            for i in range(3)
        ],
        -1,
    )
    # Under a sun of our own the shade between the grains comes from the relief:
    # what the photograph already holds of it is kept low.
    lit *= min(1, 0.3 / (lit @ [0.3, 0.55, 0.15]).std())
    grey = lit @ [0.3, 0.55, 0.15]
    fine = grey[..., None]
    relief = (0.55 * (soften(fine, 0.7) - soften(fine, 9)) + 0.6 * (soften(fine, 5) - soften(fine, 40)))[..., 0]
    relief = 0.5 + 0.5 * np.tanh(relief / (2.2 * relief.std()))
    # A little less colour than the photograph: the walls have their own.
    ratio = np.exp(grey[..., None] + 0.75 * (lit - grey[..., None]))
    ratio /= ratio.mean((0, 1))
    seam = np.abs(grey[:, 0] - grey[:, -1]).mean() / np.abs(np.diff(grey, axis=1)).mean()
    print(f"{path.stem}: contrast {grey.std():.2f}, seam {seam:.2f} of a normal step")
    return (np.clip(ratio / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"), (relief * 255).round().astype("u1")


def scanned(folder, name):
    c = Image.open(folder / f"{name}-diffuse.jpg").convert("RGB").resize((SIDE, SIDE), Image.LANCZOS)
    lit = np.log((np.asarray(c, float) / 255) ** 2.2 + 0.004)
    # Only the broadest shade goes: streaks and stains are what a scan is for.
    lit -= soften(lit, SIDE / 5)
    ratio = np.exp(np.clip(lit, -1.6, 0.69))
    ratio /= ratio.mean((0, 1))
    h = Image.open(folder / f"{name}-displacement.jpg").convert("F").resize((SIDE, SIDE), Image.LANCZOS)
    h = np.asarray(h, float)[..., None]
    h = (h - soften(h, SIDE / 14))[..., 0]
    relief = 0.5 + 0.5 * np.tanh(h / (3 * h.std()))
    print(f"{name}: contrast {(lit @ [0.3, 0.55, 0.15]).std():.2f}")
    return (np.clip(ratio / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"), (relief * 255).round().astype("u1")


def stains(path):
    """What water has written on a wall, against its cleanest parts. It repeats
    sideways only: the top is the coping and the bottom is under water. Where the
    others hold relief, this one says how rough: algae shine, dry lime does not."""
    im = Image.open(path).convert("RGB").resize((round(SIDE / (1 - BAND)), SIDE), Image.LANCZOS)
    lit = np.log((np.asarray(im, float) / 255) ** 2.2 + 0.004)
    # The slow drift of the light goes, sideways only.
    broad = lit.mean(0, keepdims=True)
    broad = soften(np.pad(broad, ((0, 0), (SIDE, SIDE), (0, 0)), "symmetric"), SIDE / 5)[:, SIDE:-SIDE]
    lit = close(lit - broad)
    lit -= np.percentile(lit, 72, axis=(0, 1))
    grey = lit @ [0.3, 0.55, 0.15]
    ratio = np.exp(np.clip(lit, -2.6, 0.6))
    low = np.linspace(0, 1, SIDE)[:, None]
    wet = np.clip((low - 0.72) / 0.2, 0, 1) * np.clip(-grey / 0.8, 0, 1)
    print(f"{path.stem}: contrast {grey.std():.2f}")
    rough = 0.5 * (1 - 0.6 * wet)
    return (np.clip(ratio / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"), (rough * 255).round().astype("u1")


def main(folder, out="src/render/surfaces"):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    pairs = [sheet(Path(folder) / f"{n}.png") for n in NAMES]
    pairs += [scanned(Path(folder), n) for n in SCANS]
    pairs.append(stains(Path(folder) / "colature.png"))
    with tempfile.TemporaryDirectory() as tmp:
        for name, i, q in (("colour", 0, 82), ("relief", 1, 80)):
            png = Path(tmp) / f"{name}.png"
            Image.fromarray(np.concatenate([p[i] for p in pairs])).save(png)
            subprocess.run(
                ["cwebp", "-quiet", "-q", str(q), "-m", "5", str(png), "-o", str(out / f"{name}.webp")], check=True
            )
            print(name, (out / f"{name}.webp").stat().st_size // 1024, "kB")


if __name__ == "__main__":
    main(*sys.argv[1:])
