"""A person for src/people from a figure finished in Blender.

    python tools/people.py <folder with figure.glb and figure.json> <figure> <name>

The GLB holds one rigged body, its clothes and one clip that closes on itself.
Writes src/people/<name>.bin (shape, weights and motion) and two pictures, the
colour (alpha cuts the hair) and the relief (normal in red and green, roughness
in blue). The motion is what each joint does to the resting shape, a turn and a
step, fifteen times a second: the graphics card does the rest. What a figure
holds (meshes marked `held`, such as chopsticks or a phone) gets joints of its
own. When the JSON says where in the hand, the last joint is an umbrella's.
Cloth has no picture of its own weave here: the fourth byte of a normal says
which cloth it is (0 none, 1 linen, 2 silk) and the shader lays a real one on it.

    python tools/people.py umbrellas <paper.png> <wood.jpg> <linen normal.jpg>

Writes the sheet of the umbrellas (src/people/umbrellas.mjs says where each
matter lies on it) and the weave that every cloth wears.
"""

import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

out = Path(__file__).resolve().parent.parent / "src/people"


def umbrellas(paper, wood, linen):
    disc, edge, side = 896, 128, 1024
    sheet = Image.new("RGB", (side, side), (22, 38, 74))
    rough = Image.new("RGB", (side, side), (128, 128, 158))
    a = np.asarray(Image.open(paper).convert("RGB").resize((disc, disc), Image.LANCZOS), np.float32)
    grey = a @ np.float32([0.2126, 0.7152, 0.0722])[:, None]
    a = (grey + (a - grey) * 0.34) * 1.06
    # Red lacquer on the crown and on the hem, and the paper still shows its fibres.
    y, x = np.mgrid[:disc, :disc] / (disc - 1) * 2 - 1
    far = np.hypot(x, y)
    red = np.clip((0.17 - far) * 160, 0, 1) + np.clip((far - 0.93) * 160, 0, 1)
    a *= 1 - red[..., None] * (1 - np.float32([0.68, 0.29, 0.24]))
    sheet.paste(Image.fromarray(a.clip(0, 255).round().astype("u1")), (0, 0))
    rough.paste((128, 128, 128), (0, 0, disc, disc))
    grain = Image.open(wood).convert("L").resize((256, 128), Image.LANCZOS)
    g = np.asarray(grain, np.float32)[..., None] / np.asarray(grain, np.float32).mean()
    for k, (rgb, shine, wide) in enumerate([((214, 184, 132), 140, 256), ((96, 52, 32), 97, 256), ((196, 200, 204), 72, 128), ((34, 22, 20), 112, 128), ((232, 232, 228), 90, 128), ((54, 56, 62), 80, 128)]):
        x0 = [0, 256, 512, 640, 768, 896][k]
        t = (np.float32(rgb) * (0.45 + 0.55 * g[:, :wide] if k < 2 else np.ones((edge, wide, 1)))).clip(0, 255)
        sheet.paste(Image.fromarray(t.round().astype("u1")), (x0, disc))
        rough.paste((128, 128, shine), (x0, disc, x0 + wide, side))
    sheet.save(out / "umbrellas-colour.webp", quality=90, method=6)
    rough.save(out / "umbrellas-relief.webp", quality=90, method=6)
    Image.open(linen).convert("RGB").resize((512, 512), Image.LANCZOS).save(out / "weave.webp", quality=88, method=6)


if sys.argv[1] == "umbrellas":
    umbrellas(*sys.argv[2:5])
    sys.exit()
folder, figure, name = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
blob = (folder / f"{figure}.glb").read_bytes()
held = json.loads((folder / f"{figure}.json").read_text())
size = struct.unpack("<I", blob[12:16])[0]
gltf = json.loads(blob[20 : 20 + size])
data = blob[28 + size :]
KIND = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
RATE, SHEET = 15, 2048

# What the garments are dyed, woven of, and how rough they are: sRGB, cloth, roughness.
CLOTH = {
    "Jacket_1": ("#2b3a52", 1, 0.9),
    "Pants_1": ("#39404d", 1, 0.88),
    "Shirt_1": ("#8d9aa3", 1, 0.9),
    "Belts_1": ("#1b191f", 2, 0.6),
    "tabi": ("#e2e1dc", 1, 0.95),
}

# What is put on over the clothes painted on a body: woven too, in the colour it comes with.
OVER = {"cuff": 1, "apron": 1, "apron_tie": 1, "towel": 1, "cap": 1}


def read(i):
    a = gltf["accessors"][i]
    v = gltf["bufferViews"][a["bufferView"]]
    w, kind = WIDE[a["type"]], np.dtype(KIND[a["componentType"]])
    at = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    return np.frombuffer(data, kind, a["count"] * w, at).reshape(-1, w)


def picture(texture, mode):
    image = gltf["images"][gltf["textures"][texture["index"]]["source"]]
    v = gltf["bufferViews"][image["bufferView"]]
    at = v.get("byteOffset", 0)
    return Image.open(io.BytesIO(data[at : at + v["byteLength"]])).convert(mode)


def srgb(c):
    c = np.asarray(c, float)
    return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)


# The sheet: a big square for each of three pictures, the hands and the plain
# colours in the fourth quarter.
colour = Image.new("RGBA", (SHEET, SHEET), (90, 80, 76, 255))
relief = Image.new("RGB", (SHEET, SHEET), (128, 128, 200))
half, plain = SHEET // 2, []
seats, quarter = {}, {"head": (0, 0), "opacity": (half, 0), "cloth": (0, half), "hands": (half, half), "body": (0, half)}
# Who wears the clothes painted on the body shows all of it: it takes the lower half.
dressed = any(m["name"] in CLOTH or m["name"].startswith("mat") for m in gltf["materials"])


def seat(material, uv):
    """Where a material's picture goes, as a function of its own coordinates."""
    m = gltf["materials"][material]
    pbr, title = m["pbrMetallicRoughness"], m["name"]
    rough = round(255 * CLOTH.get(title, (0, 0, pbr.get("roughnessFactor", 1)))[2])
    texture = pbr.get("baseColorTexture")
    if texture is None:
        if title not in seats:
            ink = CLOTH.get(title, [None])[0]
            rgb = [int(ink[i : i + 2], 16) for i in (1, 3, 5)] if ink else (srgb(pbr["baseColorFactor"][:3]) * 255).round().astype(int).tolist()
            x, y = half + 64 * len(plain), SHEET - 64
            plain.append(title)
            colour.paste((*rgb, 255), (x, y, x + 64, y + 64))
            relief.paste((128, 128, rough), (x, y, x + 64, y + 64))
            seats[title] = ((x + 32) / SHEET, (y + 32) / SHEET, 0, 0)
        return seats[title]
    key = gltf["textures"][texture["index"]]["source"]
    if key not in seats:
        part = next((k for k in ("head", "opacity") if k in title), "cloth")
        if "body" in title:
            part = "hands" if dressed else "body"
        x, y = quarter[part]
        crop = (0.0, 0.0, 1.0, 1.0)
        wide, tall = half, half
        if part == "body":
            wide, tall = SHEET, half - 64
        if part == "hands":
            # Of the body only hands and wrists are seen, in a strip of their own.
            low, high = float(uv[:, 1].min()) - 0.004, float(uv[:, 1].max()) + 0.004
            crop = (0.0, low, 1.0, high)
            tall = min(half - 128, round(half * (high - low) * 1.6))
        skin = picture(texture, "RGBA")
        box = tuple(c * s for c, s in zip(crop, skin.size * 2))
        skin = skin.resize((wide, tall), Image.LANCZOS, box)
        if part != "opacity":
            skin.putalpha(255)
        colour.paste(skin, (x, y))
        if "normalTexture" in m:
            n = picture(m["normalTexture"], "RGB").resize((wide, tall), Image.LANCZOS, box)
        else:
            n = Image.new("RGB", (wide, tall), (128, 128, 255))
        r, g, _ = n.split()
        relief.paste(Image.merge("RGB", (r, g, Image.new("L", n.size, rough))), (x, y))
        seats[key] = (x / SHEET, y / SHEET, wide / SHEET, tall / SHEET / (crop[3] - crop[1]))
        seats[key] = (seats[key][0], seats[key][1] - crop[1] * seats[key][3], *seats[key][2:])
    return seats[key]


rows = {k: [] for k in "PNUJW"}
faces, count = {"solid": [], "hair": []}, 0
nodes, things = gltf["nodes"], []
for n, node in enumerate(nodes):
    # The furniture of the set stays behind: the place has its own.
    if "mesh" not in node or not ("skin" in node or node.get("extras", {}).get("held")):
        continue
    for p in gltf["meshes"][node["mesh"]]["primitives"]:
        at = p["attributes"]
        P, N = read(at["POSITION"]), read(at["NORMAL"])
        if "skin" in node:
            J, W = read(at["JOINTS_0"]).astype(int), read(at["WEIGHTS_0"])
        else:
            # Held: one joint, numbered after those of the skeleton.
            J, W = np.zeros((len(P), 4), int), np.tile(np.float32([1, 0, 0, 0]), (len(P), 1))
            J[:, 0] = 1000 + len(things)
            things.append(n)
        U = read(at["TEXCOORD_0"]) if "TEXCOORD_0" in at else np.zeros((len(P), 2))
        title = gltf["materials"][p["material"]]["name"]
        if "opacity" in title and name == "elder":
            # His hair is cropped: the picture of the head already shows it.
            continue
        if title.startswith("mat"):
            # The maker of the yukata counts the rows of the cloth from the bottom:
            # read from the top, the red sash falls on bare black.
            U = np.column_stack([U[:, 0], 1 - U[:, 1]])
        if "opacity" in title and "grip" not in held:
            # Locks are flat cards: lit as one round head of hair, not one by one.
            away = P - P.mean(0) + [0, 0.02, 0]
            N = 0.75 * away / np.linalg.norm(away, axis=1, keepdims=True) + 0.25 * N
            N = N / np.linalg.norm(N, axis=1, keepdims=True)
        x, y, w, h = seat(p["material"], U)
        rows["P"].append(P)
        rows["U"].append(np.stack([x + U[:, 0] * w, y + U[:, 1] * h], 1))
        rows["N"].append(np.column_stack([N * 127, np.full(len(P), CLOTH.get(title, (0, 0))[1] or OVER.get(title, 0) or (1 if title.startswith("mat") else 0))]))
        rows["J"].append(J)
        rows["W"].append(W / W.sum(1, keepdims=True))
        faces["hair" if "opacity" in title else "solid"].append(read(p["indices"]).ravel() + count)
        count += len(P)
P, N, U, J, W = (np.concatenate(rows[k]) for k in "PNUJW")
assert count < 65536 and abs(P).max() < 3.27 and U.min() > -0.01 and U.max() < 1.01, (count, U.min(), U.max())
U = U.clip(0, 1)
W8 = np.floor(W * 255).astype(int)
W8[np.arange(count), W.argmax(1)] += 255 - W8.sum(1)
solid, hair = (np.concatenate(faces[k] or [np.zeros(0, int)]) for k in ("solid", "hair"))


# The motion: the matrices of the joints, all the way down the tree.
def turn(q):
    x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)


(clip,) = gltf["animations"]
seconds = held["seconds"]
frames = round(seconds * RATE)
time = np.arange(frames) / RATE
above = {c: i for i, n in enumerate(nodes) for c in n.get("children", [])}
ways = {}
for c in clip["channels"]:
    s = clip["samplers"][c["sampler"]]
    t, v = read(s["input"]).ravel(), read(s["output"]).astype(float).copy()
    if c["target"]["path"] == "rotation":
        for k in range(1, len(v)):
            if v[k] @ v[k - 1] < 0:
                v[k] *= -1
    ways[c["target"]["node"], c["target"]["path"]] = np.stack([np.interp(time, t - t[0], a) for a in v.T], 1)
worlds = {}


def world(i):
    if i not in worlds:
        n = nodes[i]
        assert "matrix" not in n
        get = lambda k, rest: ways.get((i, k), np.tile(np.float64(n.get(k, rest)), (frames, 1)))
        m = np.tile(np.eye(4), (frames, 1, 1))
        m[:, :3, :3] = turn(get("rotation", [0, 0, 0, 1])) * get("scale", [1, 1, 1])[:, None, :]
        m[:, :3, 3] = get("translation", [0, 0, 0])
        worlds[i] = world(above[i]) @ m if i in above else m
    return worlds[i]


(skin,) = {json.dumps(s["joints"]): s for s in gltf["skins"]}.values()
rest = read(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
# Things that move as one, like the strands of a mouthful, share a joint.
for k, n in enumerate(things):
    twin = next(i for i, m in enumerate(things) if abs(world(m) - world(n)).max() < 1e-5)
    J[J == 1000 + k] = 1000 + twin
used = np.unique(J[W8 > 0])
motion = [world(things[j - 1000]) if j >= 1000 else world(skin["joints"][j]) @ rest[j] for j in used]
# The umbrella: its own axis is y, its origin the crown, and it runs through the fist.
if "grip" in held:
    hand = world(next(i for i, n in enumerate(nodes) if n.get("name") == "Bip01_L_Hand" or n.get("name") == "Bip01 L Hand"))
    grip = (hand @ np.float64([*held["grip"], 1]))[:, :3]
    up = hand[:, :3, :3] @ np.float64(held["shaft"])
    up /= np.linalg.norm(up, axis=1, keepdims=True)
    over = np.tile(np.eye(4), (frames, 1, 1))
    q = np.stack([up[:, 2], 0 * up[:, 0], -up[:, 0], 1 + up[:, 1]], 1)
    over[:, :3, :3] = turn(q)
    over[:, :3, 3] = grip + 0.7 * up
    motion.append(over)
motion = np.stack(motion, 1)
R, T = motion[..., :3, :3], motion[..., :3, 3]
scale = np.linalg.norm(R, axis=-2)
assert abs(scale - 1).max() < 0.02, abs(scale - 1).max()
R = R / scale[..., None, :]


def quaternion(R):
    """The four ways of reading a rotation; the one with the largest part is safe."""
    t = np.stack([R[..., 0, 0], R[..., 1, 1], R[..., 2, 2]], -1)
    w = np.concatenate([1 + 2 * t - t.sum(-1, keepdims=True), 1 + t.sum(-1, keepdims=True)], -1)
    d = lambda a, b: (R[..., a, b] - R[..., b, a], R[..., a, b] + R[..., b, a])
    (xw, yz), (yw, xz), (zw, xy) = d(2, 1), d(0, 2), d(1, 0)
    table = np.stack([np.stack([w[..., 0], xy, xz, xw], -1), np.stack([xy, w[..., 1], yz, yw], -1), np.stack([xz, yz, w[..., 2], zw], -1), np.stack([xw, yw, zw, w[..., 3]], -1)], -2)
    q = np.take_along_axis(table, w.argmax(-1)[..., None, None], -2)[..., 0, :]
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


Q = quaternion(R)
assert abs(turn(Q) - R).max() < 2e-3, abs(turn(Q) - R).max()
for k in range(1, frames):
    Q[k] *= np.where((Q[k] * Q[k - 1]).sum(-1, keepdims=True) < 0, -1, 1)
near = np.searchsorted(used, J).clip(0, len(used) - 1)
span = float(np.ceil(abs(T).max() * 10) / 10)
about = {"count": count, "solid": len(solid), "hair": len(hair), "joints": motion.shape[1], "frames": frames, "rate": RATE, "span": span, "height": round(float(P[:, 1].max()), 3), **({} if "grip" in held or held.get("standing") else {"seated": True})}
head = json.dumps(about, separators=(",", ":")).encode()
head += b" " * (-(len(head) + 4) % 4)
parts = [
    np.round(P * 1e4).astype("<i2"),
    np.round(U * 65535).astype("<u2"),
    np.round(N).astype("i1"),
    np.where(W8 > 0, near, 0).astype("u1"),
    W8.astype("u1"),
    np.concatenate([solid, hair]).astype("<u2"),
    np.round(Q * 32767).astype("<i2"),
    np.round(T / span * 32767).astype("<i2"),
]
parts = [p.tobytes() for p in parts]
out.mkdir(exist_ok=True)
(out / f"{name}.bin").write_bytes(struct.pack("<I", len(head)) + head + b"".join(p + b"\0" * (-len(p) % 4) for p in parts))

# Under the cut of the hair its own colour goes on, or it would have a pale rim.
sheet = np.asarray(colour).astype(np.float32)
lock = sheet[:half, half:]
seen = lock[..., 3:] / 255
mean = (lock[..., :3] * seen).sum((0, 1)) / seen.sum()
lock[..., :3] = lock[..., :3] * np.minimum(1, seen * 1.6) + mean * (1 - np.minimum(1, seen * 1.6))
Image.fromarray(sheet.round().astype("u1")).save(out / f"{name}-colour.webp", quality=88, method=6, exact=True)
relief.save(out / f"{name}-relief.webp", quality=90, method=6)
print(name, about, "slots", plain)
