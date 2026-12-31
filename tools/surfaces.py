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


def main(folder, out="src/render/surfaces"):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    pairs = [sheet(Path(folder) / f"{n}.png") for n in NAMES]
    pairs += [scanned(Path(folder), n) for n in SCANS]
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
