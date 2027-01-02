"""Objects for src/props from a set modelled in Blender: a GLB and its atlas.

    python tools/props.py <folder with set.glb, colour.png, normal.png, orm.png> <name> [side] [metal] [without=a,b]

Writes src/props/<name>.bin (tenths of a millimetre, or as fine as the largest
object allows, one shared atlas) and two pictures: colour, with the cut-out of
the leaves in its alpha, and relief, which holds the normal in red and green and
the roughness in blue. The small shadows between threads and grains go into the
colour, where a browser reads them free. Roughness 1 is kept for the glass and
the paper of lamps: in a set with `lamps` in props.js that is what shines at
night, so nothing else in it may come near. A set with an emissive.png gets that
mark from it, wherever the picture is not black. With `metal` the relief gets an
alpha: 1 where the thing is painted or of cloth, one half where it is bare metal
(a browser may lose the colours under an alpha of nothing). `without` leaves out the objects
that did not stand up to the photographs, and wipes their part of the atlas.
"""

import json
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

folder, name = Path(sys.argv[1]), sys.argv[2]
# A number is the side of the two pictures, when the atlas came larger.
side = next((int(w) for w in sys.argv[3:] if w.isdigit()), None)
out = Path(__file__).resolve().parent.parent / "src/props"
blob = (folder / "set.glb").read_bytes()
size = struct.unpack("<I", blob[12:16])[0]
gltf = json.loads(blob[20 : 20 + size])
data = blob[28 + size :]
KIND = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read(i):
    a = gltf["accessors"][i]
    v = gltf["bufferViews"][a["bufferView"]]
    w, kind = WIDE[a["type"]], np.dtype(KIND[a["componentType"]])
    at = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    step = v.get("byteStride", w * kind.itemsize)
    # Some exporters weave the attributes together: every row is then `step` bytes from the last.
    return np.ndarray((a["count"], w), kind, data, at, (step, kind.itemsize)).copy()


# panes.json beside the set: glass that the engine draws itself, with a room behind it.
# {"of": [objects], "at": [x, y, width, height] of the glass in the atlas}.
panes = folder / "panes.json"
panes = json.loads(panes.read_text()) if panes.exists() else {"of": []}
bare = set(panes["of"])
for node in gltf["nodes"]:
    # The light twin of balcony_long_a is called balcony_long_far_a.
    drop = node["name"] in bare
    node["name"] = re.sub(r"^(.+?)_far_(.+)_([a-z])$", r"\1_\2_far_\3", node["name"])
    node["glazed"] = drop
nodes = sorted((n for n in gltf["nodes"] if "mesh" in n), key=lambda n: n["name"])
failed = next((a[8:].split(",") for a in sys.argv[3:] if a.startswith("without=")), [])
assert set(failed) <= {n["name"] for n in nodes}, failed
failed, nodes = ([n for n in nodes if (n["name"] in failed) == k] for k in (True, False))
pieces = [p for n in nodes for p in gltf["meshes"][n["mesh"]]["primitives"]]
reach = max(abs(read(p["attributes"]["POSITION"])).max() for p in pieces)
unit = max(1, int(np.ceil(reach / 3.27))) / 1e4
tinted = any("COLOR_0" in p["attributes"] for p in pieces)
names, sizes, parts = [], [], []
for node in nodes:
    assert not {"translation", "rotation", "scale", "matrix"} & node.keys(), node["name"]
    (piece,) = gltf["meshes"][node["mesh"]]["primitives"]
    at = piece["attributes"]
    P, N, U = (read(at[k]) for k in ("POSITION", "NORMAL", "TEXCOORD_0"))
    I = read(piece["indices"]).ravel()
    if node["glazed"]:
        x, y, w, h = np.array(panes["at"]) / 2048
        glass = np.all((U > (x, y)) & (U < (x + w, y + h)), 1)
        I = I.reshape(-1, 3)
        I = I[~glass[I].all(1)].ravel()
    assert len(P) < 65536 and U.min() >= 0 and U.max() <= 1
    names.append(node["name"])
    sizes.append([len(P), len(I)])
    # The normal is stored with a fourth byte so that every row stays aligned.
    parts += [
        np.round(P * round(1 / unit)).astype("<i2").tobytes(),
        np.round(U * 65535).astype("<u2").tobytes(),
        np.pad(np.round(N * 127).astype("i1"), ((0, 0), (0, 1))).tobytes(),
        I.astype("<u2").tobytes(),
    ]
    if tinted:
        C = read(at["COLOR_0"]) if "COLOR_0" in at else np.ones((len(P), 4), "<f4")
        if C.dtype.kind == "u":
            C = C / np.iinfo(C.dtype).max
        C = np.pad(C[:, :3], ((0, 0), (0, 1)), constant_values=1)
        parts.append(np.round(C.clip(0, 1) * 255).astype("u1").tobytes())
about = {"names": names, "sizes": sizes}
if unit != 1e-4:
    about["unit"] = round(unit, 4)
if tinted:
    about["tinted"] = 1
head = json.dumps(about, separators=(",", ":")).encode()
head += b" " * (-(len(head) + 4) % 4)
# Halves of a word: positions and indices come in odd numbers.
body = b"".join(p + b"\0" * (-len(p) % 4) for p in parts)
out.mkdir(exist_ok=True)
(out / f"{name}.bin").write_bytes(struct.pack("<I", len(head)) + head + body)


def used(node, shape):
    """Where in the atlas an object looks, with a margin of four pixels."""
    tall, wide = shape[:2]
    (piece,) = gltf["meshes"][node["mesh"]]["primitives"]
    spot = read(piece["attributes"]["TEXCOORD_0"]) * (wide, tall)
    mask = Image.new("L", (wide, tall))
    pen = ImageDraw.Draw(mask)
    for face in read(piece["indices"]).reshape(-1, 3):
        pen.polygon([tuple(map(float, spot[k])) for k in face], fill=255)
    return np.asarray(mask.filter(ImageFilter.MaxFilter(9))) > 0


def fit(pixels):
    image = Image.fromarray(pixels)
    return image.resize((side, side), Image.LANCZOS) if side else image


colour = np.array(Image.open(folder / "colour.png").convert("RGBA"), np.float32)
normal = np.array(Image.open(folder / "normal.png").convert("RGB"))
orm = np.array(Image.open(folder / "orm.png").convert("RGB"), np.float32)
for node in failed:
    gone = used(node, colour.shape)
    colour[gone, :3] = 128
    normal[gone], orm[gone] = (128, 128, 255), (255, 204, 0)
rgb = colour[..., :3] * (0.35 + 0.65 * orm[..., :1] / 255)
cut = colour[..., 3].min() < 250
# tone.json beside the set calms what came out too bright or too gaudy:
# {"object": [saturation, brightness]}, over the part of the atlas it uses.
if (folder / "tone.json").exists():
    tone = json.loads((folder / "tone.json").read_text())
    tall, wide = rgb.shape[:2]
    keep = np.ones((tall, wide, 2), np.float32)
    for node in nodes:
        if node["name"] not in tone:
            continue
        inside = used(node, rgb.shape)
        keep[inside] = np.minimum(keep[inside], tone[node["name"]])
    grey = rgb @ np.float32([0.2126, 0.7152, 0.0722])[:, None]
    rgb = ((grey + (rgb - grey) * keep[..., :1]) * keep[..., 1:]).clip(0, 255)
sheet = np.dstack([rgb, colour[..., 3]]) if cut else rgb
fit(sheet.round().astype("u1")).save(out / f"{name}-colour.webp", quality=88, method=6, exact=True)
rough = orm[..., 1]
if (folder / "emissive.png").exists():
    # What shines may be painted at a lower resolution than the rest.
    shine = Image.open(folder / "emissive.png").convert("RGB")
    shine = shine.resize(rough.shape[::-1], Image.BILINEAR)
    glow = np.asarray(shine).max(axis=2) > 40
    # Wires and dirt in front of a light are dark in the colour already: a mark full
    # of pinholes breaks up into lace from a few metres away.
    mark = Image.fromarray((glow * 255).astype("u1"))
    mark = mark.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))
    rough = np.where(np.asarray(mark) > 0, 255, np.minimum(rough, 235))
relief = [normal[..., 0], normal[..., 1], rough.round().astype("u1")]
if "metal" in sys.argv[3:]:
    relief.append((255 - orm[..., 2] / 2).round().astype("u1"))
relief = np.dstack(relief)
fit(relief).save(out / f"{name}-relief.webp", quality=90, method=6, exact=True)
print(name, len(names), "objects", sum(s[1] for s in sizes) // 3, "triangles")
