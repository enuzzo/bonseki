"""Real steam, second half: droplets and the light that crosses them. Runs in Blender's Python, which reads OpenVDB.

    Blender -b --factory-startup -P tools/steam_light.py -- <cache> <out.npz> <wide> <tall> <first> <frames> <blend> <share> <ink>

Where hot wet air mixes with the room, water condenses; where the mixture is too thin, the room drinks it. That is the
curve in `droplets`. Then the plume is lit from five sides in turn, looking at it from the front, and each side is kept
apart: whoever draws it mixes them as the lamps of the place command.
"""
import glob
import sys

import numpy as np
import openvdb

cache, out, *n = sys.argv[sys.argv.index("--") + 1 :]
W, H, first, frames, blend = map(int, n[:5])
share, ink = map(float, n[5:7])
files = sorted(glob.glob(cache + "/data/*.vdb"))


def vapour(celsius):  # saturation pressure, Magnus
    return 6.112 * np.exp(17.62 * celsius / (243.12 + celsius))


def droplets(f, room=14.0, damp=0.8, hot=92.0):
    f = np.clip(f, 0, 1)
    wet = damp * vapour(room)
    return np.maximum(0, wet + f * (vapour(hot) - wet) - vapour(room + f * (hot - room))) / 250


def load(i):
    with_, flow = openvdb.read(files[i], "density"), openvdb.read(files[i], "velocity")
    size = tuple(with_.metadata["file_base_resolution"])
    f = np.zeros(size, np.float32)
    with_.copyToArray(f)
    v = np.zeros(size + (3,), np.float32)
    flow.copyToArray(v)
    # The open walls of the box are not air: let everything fade before them.
    for axis, n in enumerate(size):
        edge = np.minimum(np.arange(n), np.arange(n)[::-1]) / n
        fade = np.clip(edge / 0.2, 0, 1) if axis < 2 else np.clip(np.arange(n)[::-1] / n / 0.2, 0, 1)
        fade = (fade * fade * (3 - 2 * fade)).astype(np.float32)
        f *= fade.reshape([-1 if a == axis else 1 for a in range(3)])
    return f, v


def resize(a):  # (x, z) to (H, W), top row first, by area then linearly
    for axis, n in ((0, W), (1, H)):
        m = a.shape[axis]
        x = (np.arange(n) + 0.5) * m / n - 0.5
        lo = np.clip(np.floor(x).astype(int), 0, m - 1)
        hi = np.clip(lo + 1, 0, m - 1)
        t = np.clip(x - lo, 0, 1).reshape([-1 if k == axis else 1 for k in range(a.ndim)])
        a = np.take(a, lo, axis) * (1 - t) + np.take(a, hi, axis) * t
    return np.swapaxes(a, 0, 1)[::-1].astype(np.float32)


# Light goes straight, and what is scattered more than once reaches deeper.
def through(depth):
    return 0.55 * np.exp(-depth) + 0.45 * np.exp(-0.22 * depth)


def side(s, axis, back=False):
    s = np.flip(s, axis) if back else s
    c = through(np.cumsum(s, axis) - s / 2)
    return np.flip(c, axis) if back else c


pictures, flows = [], []
for k in range(frames):
    f, v = load(first + k)
    if k < blend:  # the first frames come out of the ones after the last: no seam
        a = k / blend
        f0, v0 = load(first + frames + k)
        f, v = f0 * (1 - a) + f * a, v0 * (1 - a) + v * a
    s = droplets(f * share) * (ink / f.shape[0])
    seen = np.exp(-(np.cumsum(s, 1) - s / 2)) * s
    total = seen.sum(1)
    safe = np.maximum(total, 1e-5)
    light = [
        (seen * side(s, 0)).sum(1),
        (seen * side(s, 0, True)).sum(1),
        (seen * side(s, 2, True)).sum(1),
        (seen * side(s, 1)).sum(1),
        (seen * side(s, 1, True)).sum(1),
    ]
    tau = s.sum(1)
    thick = np.maximum(tau, 1e-5)
    fresh = (s * f).sum(1) / thick
    layers = [tau, total, *light]
    pictures.append(resize(np.stack(layers + [tau * fresh], -1)))
    u = (s * v[..., 0]).sum(1)
    w = (s * v[..., 2]).sum(1)
    flows.append(resize(np.stack([u, w, tau], -1)))
np.savez(out, pictures=np.array(pictures, np.float16), flows=np.array(flows, np.float16))
print("lit", np.array(pictures).shape)
