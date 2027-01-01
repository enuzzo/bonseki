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
# After the canal wall: a wall under the rain, sprayed stucco, blackened boards, iron, tiles, cedar, pavement slabs.
WALLS = "white_stucco_02 japanese_wooden_wall corrugated_iron_02".split()
BOARDS = ["japanese_cedar_planks"]
GROUND = ["concrete_pavement_02"]
# Floors of the shops and the shutter of a closed one, with how much of their own colour they keep.
FLOORS = {"old_wooden_floor_03": 1, "terrazzo_tiles": 1, "rounded_square_tiled_wall": 0.25, "painted_metal_shutter": 1}
# The ground of a street, after the floors: paint worn down to the stones, cracks and trenches, rust, a coarser asphalt.
STREET = "strada"
RUST = ["rusty_metal_sheet"]
COARSE = ["asphalt_pit_lane"]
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


def scanned(folder, name, hue=1):
    places = [folder, folder / "scansioni"]
    found = next((p for p in places if (p / f"{name}-diffuse.jpg").exists()), None)
    if found:
        colour, height = found / f"{name}-diffuse.jpg", found / f"{name}-displacement.jpg"
    else:
        found = folder / "libreria/scelte" / name
        colour, height = found / f"{name}_diff_2k.jpg", found / f"{name}_disp_2k.jpg"
    c = Image.open(colour).convert("RGB").resize((SIDE, SIDE), Image.LANCZOS)
    lit = np.log((np.asarray(c, float) / 255) ** 2.2 + 0.004)
    # Only the broadest shade goes: streaks and stains are what a scan is for.
    lit -= soften(lit, SIDE / 5)
    grey = lit @ [0.3, 0.55, 0.15]
    lit = grey[..., None] + hue * (lit - grey[..., None])
    ratio = np.exp(np.clip(lit, -1.6, 0.69))
    ratio /= ratio.mean((0, 1))
    h = Image.open(height).convert("F").resize((SIDE, SIDE), Image.LANCZOS)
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


def rained(path):
    """A wall between a roof slab and the street, against its cleanest parts:
    runs of water at the top, damp and moss at the foot. Repeats sideways."""
    im = Image.open(path).convert("RGB")
    w, h = im.size
    im = im.crop((0, round(h * 0.026), w, h)).resize((round(SIDE / (1 - BAND)), SIDE), Image.LANCZOS)
    lit = np.log((np.asarray(im, float) / 255) ** 2.2 + 0.004)
    broad = soften(np.pad(lit.mean(0, keepdims=True), ((0, 0), (SIDE, SIDE), (0, 0)), "symmetric"), SIDE / 5)
    lit = close(lit - broad[:, SIDE:-SIDE])
    lit -= np.percentile(lit, 60, axis=(0, 1))
    grey = lit @ [0.3, 0.55, 0.15]
    ratio = np.exp(np.clip(lit, -2.6, 0.6))
    # The grain has a scan of its own; here the relief says where the wall is wet.
    wet = np.clip(-soften(grey[..., None], 4)[..., 0] / 0.9, 0, 1)
    print(f"{path.stem}: contrast {grey.std():.2f}")
    return (np.clip(ratio / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"), (127.5 * (1 - wet)).round().astype("u1")


def paint(path):
    """Worn road paint: every point is either paint or road. The colour keeps the
    dirt of the paint alone; where the others hold relief, this holds the coat."""
    im = Image.open(path).convert("RGB").resize((round(SIDE / (1 - BAND)),) * 2, Image.LANCZOS)
    c = (np.asarray(im, float) / 255) ** 2.2
    grey = c @ [0.3, 0.55, 0.15]
    low, high = np.percentile(grey, 2), np.percentile(grey, 80)
    t = np.clip((grey - low) / (high - low), 0, 1)
    coat = np.clip((t - 0.38) / 0.16, 0, 1)
    # Joining two edges by mixing would leave grey paint: each point takes one side.
    def knit(a, pick):
        n = a.shape[1]
        band = int(n * BAND)
        k = np.linspace(0, 1, band)[None]
        left = k + 0.35 * (pick[:, :band] - 0.5) > 0.5
        a = a.copy()
        m = left[..., None] if a.ndim == 3 else left
        a[:, :band] = np.where(m, a[:, :band], a[:, n - band :])
        return a[:, : n - band]

    noise = np.random.default_rng(3).random(grey.shape)
    noise = soften(noise[..., None], 6)[..., 0]
    noise = 0.5 + (noise - noise.mean()) / (5 * noise.std())
    clean = np.where(coat > 0.9, grey, high)
    dirt = np.clip(clean / np.median(clean), 0.6, 1.15)
    for _ in range(2):
        dirt, coat, noise = (knit(a, noise).T for a in (dirt, coat, noise))
    print(f"{path.stem}: {100 * (1 - coat.mean()):.0f}% worn through")
    ratio = np.repeat(dirt[..., None], 3, 2)
    return (np.clip(ratio / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"), (coat * 255).round().astype("u1")


def bands(mortar, least):
    """Middles of the runs of mortar along a line."""
    on = np.concatenate([[False], mortar, [False]])
    edges = np.flatnonzero(on[1:] != on[:-1]).reshape(-1, 2)
    return [(a + b) / 2 for a, b in edges if b - a >= least]


def tiles(path, across=4, down=14):
    """A picture of tiles in running bond, laid again on an exact grid: every
    tile is cut out along the middle of its joints and put in its own cell."""
    im = Image.open(path).convert("RGB")
    a = np.asarray(im, float)
    # Mortar is grey, the glaze is not.
    grey = a.max(2) - a.min(2) < 0.5 * np.median(a.max(2) - a.min(2))
    rows = bands(grey.mean(1) > 0.6, 3)
    step = np.median(np.diff(rows))
    rows = [r for r in rows if 0 < r < im.height]
    w, h = SIDE // across, SIDE / down
    pool = []
    for y0, y1 in zip(rows, rows[1:]):
        if abs(y1 - y0 - step) > 0.2 * step:
            continue
        line = grey[int(y0 + 0.3 * step) : int(y0 + 0.7 * step)].mean(0) > 0.7
        cuts = bands(line, 3)
        for x0, x1 in zip(cuts, cuts[1:]):
            if 2 * step < x1 - x0 < 5 * step:
                pool.append((x0, y0, x1, y1))
    print(f"{path.stem}: {len(pool)} whole tiles")
    out = np.zeros((SIDE, SIDE, 3))
    order = np.random.default_rng(7).permutation(across * down) % len(pool)
    for k, i in enumerate(order):
        r, c = divmod(k, across)
        top, end = round(r * h), round((r + 1) * h)
        cell = im.resize((w, end - top), Image.LANCZOS, box=pool[i])
        x = (np.arange(w) + c * w + (w // 2 if r % 2 else 0)) % SIDE
        out[top:end, x] = np.asarray(cell, float)
    lit = np.log((out / 255) ** 2.2 + 0.004)
    lum = lit @ [0.3, 0.55, 0.15]
    # The flame's colours, half as strong: one sheet serves tiles of any glaze.
    lit -= np.median(lit, axis=(0, 1))
    ratio = np.exp(np.clip(0.5 * lit + 0.5 * (lum - np.median(lum))[..., None], -2, 0.69))
    # Joints are exactly on the grid: their depth is drawn, the glaze adds its ripples.
    y = np.abs((np.arange(SIDE) / h + 0.5) % 1 - 0.5) * h
    y = np.repeat(y[:, None], SIDE, 1)
    odd = (np.arange(SIDE) // h % 2)[:, None] * 0.5
    x = np.abs((np.arange(SIDE)[None] / w + odd + 0.5) % 1 - 0.5) * w
    edge = np.clip((np.minimum(x, y) - 3.5) / 5, 0, 1)
    fine = lum[..., None]
    fine = (soften(fine, 1) - soften(fine, 9))[..., 0]
    relief = 0.12 + (0.78 + 0.1 * np.tanh(fine / (2 * fine.std()))) * edge * (2 - edge)
    return (np.clip(ratio / 2, 0, 1) ** (1 / 2.2) * 255).round().astype("u1"), (np.clip(relief, 0, 1) * 255).round().astype("u1")


def main(folder, out="src/render/surfaces"):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    # The asphalt of 2027 takes the place of the first one, whose stones were those of granite.
    names = [f"{STREET}/asfalto-vecchio" if n == "asfalto" else n for n in NAMES]
    pairs = [sheet(Path(folder) / f"{n}.png") for n in names]
    pairs += [scanned(Path(folder), n) for n in SCANS]
    pairs.append(stains(Path(folder) / "colature.png"))
    pairs.append(rained(Path(folder) / "pioggia.png"))
    pairs += [scanned(Path(folder), n) for n in WALLS]
    pairs.append(tiles(Path(folder) / "piastrelle.png"))
    pairs += [scanned(Path(folder), n, 0.4) for n in BOARDS]
    pairs += [scanned(Path(folder), n) for n in GROUND]
    pairs += [scanned(Path(folder), n, hue) for n, hue in FLOORS.items()]
    street = Path(folder) / STREET
    pairs += [paint(street / "vernice.png"), sheet(street / "crepe.png")]
    pairs += [scanned(Path(folder), n) for n in RUST]
    pairs += [scanned(Path(folder), n, 0.5) for n in COARSE]
    # Two columns, read downwards: a WebP ends at 16383 pixels.
    if len(pairs) % 2:
        pairs.append([np.full_like(p, 128) for p in pairs[0]])
    half = len(pairs) // 2
    with tempfile.TemporaryDirectory() as tmp:
        for name, i, q in (("colour", 0, 82), ("relief", 1, 80)):
            png = Path(tmp) / f"{name}.png"
            column = [np.concatenate([p[i] for p in part]) for part in (pairs[:half], pairs[half:])]
            Image.fromarray(np.concatenate(column, 1)).save(png)
            subprocess.run(
                ["cwebp", "-quiet", "-q", str(q), "-m", "5", str(png), "-o", str(out / f"{name}.webp")], check=True
            )
            print(name, (out / f"{name}.webp").stat().st_size // 1024, "kB")


if __name__ == "__main__":
    main(*sys.argv[1:])
