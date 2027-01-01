"""Steam and smoke for src/air/: a real fluid, photographed by the numbers.

    python3 tools/steam.py <folder for the simulations> [--fine 192] [--only pot,bowl,plume]

For every recipe of steam_sim.py it solves the fluid (once: a finished cache is kept), lights it (steam_light.py) and
writes three sheets of 8 x 8 moments, about four seconds that join end to end:

    <name>-body.webp    how thick, light from behind, light from above
    <name>-sides.webp   light from the left, from the right, from the front      (half size)
    <name>-flow.webp    where each thing goes until the next moment, and how wet  (quarter size)

Needs Blender and a Python with numpy and Pillow. The caches weigh gigabytes and can be made again: delete them after.
"""
import argparse
import pathlib
import subprocess

import numpy as np
from PIL import Image

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"
HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "src/air/plumes"
SIDE, FRAMES, WARM, BLEND = 8, 64, 48, 16
W, H = 224, 352
THICK, PUSH = 3.0, 40  # optical depth and pixels (of the full tile) that reach the ends of a byte
# How rich the mixture is at the source, and how dark its shadow.
LOOK = {"pot": (0.4, 7), "bowl": (0.2, 11), "plume": (0.6, 10)}


def blender(script, *args):
    done = subprocess.run([BLENDER, "-b", "--factory-startup", "-P", str(HERE / script), "--", *map(str, args)],
                          capture_output=True, text=True)
    if done.returncode or "Error" in done.stdout:
        raise SystemExit(done.stdout[-3000:] + done.stderr[-3000:])


def soft(a, n):  # a cheap blur that wraps nowhere
    for _ in range(n):
        for axis in (1, 2):
            p = np.concatenate([np.take(a, [0], axis), a, np.take(a, [-1], axis)], axis)
            m = a.shape[axis]
            a = (np.take(p, range(m), axis) + 2 * np.take(p, range(1, m + 1), axis) + np.take(p, range(2, m + 2), axis)) / 4
    return a


def spread(value, weight, times=5):
    """A ratio known only where there is steam, carried outwards so that no edge darkens when it is filtered."""
    top, low = value * weight[..., None], weight[..., None]
    out = top / np.maximum(low, 1e-4)
    for k in range(times):
        top, low = soft(top, 3 + 4 * k), soft(low, 3 + 4 * k)
        out = np.where(weight[..., None] > 0.02, out, top / np.maximum(low, 1e-5))
        weight = np.maximum(weight, (low[..., 0] > 1e-3) * 0.03)
    return out


def shrink(a, n):
    f, h, w, c = a.shape
    return a.reshape(f, h // n, n, w // n, n, c).mean((2, 4))


def sheet(a, name, quality):
    f, h, w, c = a.shape
    a = a.reshape(SIDE, SIDE, h, w, c).transpose(0, 2, 1, 3, 4).reshape(SIDE * h, SIDE * w, c)
    path = OUT / name
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, quality=quality, method=6)
    print(path.name, a.shape, path.stat().st_size // 1024, "kB")


def at(a, y, x):
    """`a` (frames, h, w) read between its pixels."""
    f, h, w = a.shape
    y, x = np.clip(y, 0, h - 1.001), np.clip(x, 0, w - 1.001)
    i, j = y.astype(np.int32), x.astype(np.int32)
    t, u, k = y - i, x - j, np.arange(f)[:, None, None]
    return (a[k, i, j] * (1 - u) + a[k, i, j + 1] * u) * (1 - t) + (a[k, i + 1, j] * (1 - u) + a[k, i + 1, j + 1] * u) * t


def motion(tau, hint):
    """Pixels from each moment to the next. The solver says roughly where; the pictures say exactly (Lucas-Kanade, from
    coarse to fine), because what is seen is many layers that move at different speeds."""
    now = np.sqrt(1 - np.exp(-tau))
    flow = np.zeros(now.shape + (2,), np.float32)
    for n in (16, 8, 4, 2):
        small = shrink(now[..., None], n)[..., 0]
        nxt = np.roll(small, -1, 0)
        f, h, w = small.shape
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        d = shrink(hint if n == 16 else flow, n) / n
        for _ in range(6):
            moved = at(nxt, y + d[..., 1], x + d[..., 0])
            mean = (moved + small) / 2
            gy, gx = np.gradient(mean, axis=(1, 2))
            e = moved - small
            a = soft(np.stack([gx * gx, gx * gy, gy * gy, gx * e, gy * e], -1), 10)
            floor = 2e-5
            xx, xy, yy, xe, ye = np.moveaxis(a, -1, 0)
            xx, yy = xx + floor, yy + floor
            det = xx * yy - xy * xy
            step = np.stack([-(yy * xe - xy * ye) / det, -(xx * ye - xy * xe) / det], -1)
            d = soft(d + np.clip(step, -1.5, 1.5), 2)
        flow = np.repeat(np.repeat(d, n, 1), n, 2) * n
        flow = soft(flow, n)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    nxt = np.roll(now, -1, 0)
    # As it will be drawn: half way, from both sides.
    a = at(now, y - flow[..., 1] / 2, x - flow[..., 0] / 2)
    b = at(nxt, y + flow[..., 1] / 2, x + flow[..., 0] / 2)
    print(f"moves {np.abs(flow)[now > 0.3].mean():.1f} px; halves disagree by {np.abs(a - b).mean() / np.abs(now - nxt).mean():.0%} of a plain blend")
    return flow


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument("folder", type=pathlib.Path)
    ask.add_argument("--fine", type=int, default=192)
    ask.add_argument("--only", default="pot,bowl,plume")
    a = ask.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    for name in a.only.split(","):
        cache, lit = a.folder / name, a.folder / f"{name}.npz"
        if len(list(cache.glob("data/*.vdb"))) < WARM + FRAMES + BLEND:
            blender("steam_sim.py", name, a.fine, cache, WARM + FRAMES + BLEND)
        blender("steam_light.py", cache, lit, W, H, WARM, FRAMES, BLEND, *LOOK[name])
        data = np.load(lit)
        p, flow = data["pictures"].astype(np.float32), data["flows"].astype(np.float32)
        tau, total = p[..., 0], p[..., 1]
        light = spread(p[..., 2:7] / np.maximum(total, 1e-4)[..., None], np.minimum(total * 4, 1))
        wet = spread((p[..., 7] / np.maximum(tau, 1e-4))[..., None], np.minimum(tau * 4, 1))
        hint = flow[..., :2] / np.maximum(flow[..., 2:], 1e-4) * (0.3, -0.3)
        move = motion(tau, spread(hint, np.minimum(tau * 4, 1)).astype(np.float32))
        left, right, top, front, back = np.moveaxis(light, -1, 0)
        deep = 1 - np.exp(-tau * 1.6 / THICK * 2)
        sheet(np.stack([np.sqrt(deep), back, top], -1), f"{name}-body.webp", 84)
        sheet(shrink(np.stack([left, right, front], -1), 2), f"{name}-sides.webp", 82)
        sheet(shrink(np.concatenate([0.5 + move / (2 * PUSH), wet], -1), 4), f"{name}-flow.webp", 92)


main()
