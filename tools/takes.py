# From the recordings to the takes the mixer plays (src/sound/takes.mp3 and takes.mjs).
#
#   python tools/takes.py <recordings> [preview folder]
#
# <recordings> is $PAYLOAD_DIR/suoni/: public-domain (CC0) field recordings and the
# rendered voices of birds and insects, listed with their sources in CREDITI.md.
#
# Every take is one gesture: a ripple against stone, a wave on gravel, a knock of
# wood. Silence belongs between gestures, so nothing here is a hiss that never
# stops. Only `hull` and `leaves` are textures: the mixer overlaps random pieces
# of them, so they never repeat and need no seam.
import json, os, subprocess, sys
import numpy as np

src = sys.argv[1]
preview = sys.argv[2] if len(sys.argv) > 2 else None
RATE, GAP, MARK = 44100, 0.12, 0.1


def read(name, start=0, long=None):
    cut = ["-ss", str(start)] + (["-t", str(long)] if long else [])
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", *cut, "-i", f"{src}/{name}", "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, "<f4").astype(float)


def pure(x, low, high=16000):
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    g = 1 / np.sqrt(1 + (low / np.maximum(f, 1)) ** 8) / np.sqrt(1 + (f / high) ** 8)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def smooth(x, seconds):
    n = max(1, int(seconds * RATE))
    return np.convolve(x, np.hanning(n + 2)[1:-1] / np.hanning(n + 2).sum(), "same")


def edges(x, rise, fall):
    x = x.copy()
    a, b = int(rise * RATE), int(fall * RATE)
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


# The loudest 200 ms of every take stand at the same level, so that a gain in the
# mixer means the same thing for all of them.
def level(x, db=-16):
    p = np.sqrt(smooth(x * x, 0.2).max())
    x = x * 10 ** (db / 20) / p
    top = np.abs(x).max()
    return x if top < 0.84 else np.tanh(x / 0.84) * 0.84


def gestures(x, count, shortest, longest, drop, rise, fall):
    e = np.sqrt(smooth(x * x, 0.09))
    db = 20 * np.log10(e + 1e-7)
    free, found = np.ones(len(x), bool), []
    for i in np.argsort(-db[:: RATE // 100]) * (RATE // 100):
        if len(found) == count:
            break
        if not free[i]:
            continue
        a = b = i
        while a > 0 and free[a] and db[a] > db[i] - drop and i - a < longest * 0.4 * RATE:
            a -= 64
        while b < len(x) - 1 and free[b] and db[b] > db[i] - drop and b - i < longest * RATE:
            b += 64
        a, b = max(0, a), min(len(x), b)
        free[max(0, a - RATE // 20) : b + RATE // 20] = False
        if shortest <= (b - a) / RATE <= longest * 1.4:
            found.append((a, level(edges(x[a:b], rise, fall))))
    return [t for _, t in sorted(found, key=lambda f: f[0])]


takes = {}
takes["ripple"] = gestures(pure(read("riva.mp3", 8), 170), 12, 0.35, 1.5, 22, 0.05, 0.16)
takes["wave"] = gestures(pure(read("lago.mp3", 0, 64), 110), 8, 0.9, 2.6, 17, 0.28, 0.6)
takes["thud"] = gestures(pure(read("vela.mp3", 56, 60), 55, 2600), 5, 0.12, 0.6, 15, 0.012, 0.1)
takes["knock"] = gestures(pure(read("legno.mp3"), 50), 2, 0.06, 0.6, 26, 0.003, 0.08)
takes["hull"] = [level(edges(pure(read("vela.mp3", 9, 15), 90, 5200), 0.02, 0.02), -20)]
takes["leaves"] = [level(edges(pure(read("brezza.mp3", 9.5, 14), 260, 11000), 0.02, 0.02), -20)]
voices = {"tit": 2, "chaffinch": 2, "blackbird": 3, "chirp": 3, "cricket": 2, "drip": 4, "bubble": 5}
for name, n in voices.items():
    takes[name] = [level(edges(read(f"canti/{name}-{i + 1}.wav"), 0.002, 0.01)) for i in range(n)]

takes["timber"] = [level(read(f"legni/legno-{i + 1}.wav")) for i in range(6)]
# A click at the head: decoders disagree on how much silence an MP3 begins with.
parts = [np.zeros(int(MARK * RATE)), np.r_[0.8, -0.8, 0.8, np.zeros(int(GAP * RATE) - 3)]]
at, table = sum(map(len, parts)), {}
for name, list_ in takes.items():
    table[name] = []
    for x in list_:
        table[name].append([round(at / RATE, 4), round(len(x) / RATE, 4)])
        parts += [x, np.zeros(int(GAP * RATE))]
        at += len(parts[-1]) + len(x)
        if preview:
            os.makedirs(preview, exist_ok=True)
            subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", f"{preview}/{name}-{len(table[name])}.wav"], input=x.astype("<f4").tobytes(), check=True)
sprite = np.concatenate(parts).astype("<f4").tobytes()
out = os.path.join(os.path.dirname(__file__), "../src/sound/takes")
subprocess.run(
    ["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-fflags", "+bitexact", "-codec:a", "libmp3lame", "-q:a", "5", out + ".mp3"],
    input=sprite, check=True,
)
rows = ",\n".join(f"  {k}: {json.dumps(v)}" for k, v in table.items())
open(out + ".mjs", "w").write(
    "// Written by tools/takes.py: where each take begins in takes.mp3, and how long it is.\n"
    f"export const mark = {MARK};\nexport const takes = {{\n{rows},\n}};\n"
)
print({k: [round(b, 2) for _, b in v] for k, v in table.items()}, round(at / RATE, 1), "s", os.path.getsize(out + ".mp3"), "bytes")
