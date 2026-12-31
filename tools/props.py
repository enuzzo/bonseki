"""Objects for src/props from a set modelled in Blender: a GLB and its atlas.

    python tools/props.py <folder with set.glb, colour.png, normal.png, orm.png> <name>

Writes src/props/<name>.bin (tenths of a millimetre, one shared atlas) and two
pictures: colour, with the cut-out of the leaves in its alpha, and relief, which
holds the normal in red and green and the roughness in blue. The small shadows
between threads and grains go into the colour, where a browser reads them free.
"""

import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

folder, name = Path(sys.argv[1]), sys.argv[2]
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
    assert v.get("byteStride", w * kind.itemsize) == w * kind.itemsize
    return np.frombuffer(data, kind, a["count"] * w, at).reshape(-1, w)


names, sizes, parts = [], [], []
for node in sorted((n for n in gltf["nodes"] if "mesh" in n), key=lambda n: n["name"]):
    assert not {"translation", "rotation", "scale", "matrix"} & node.keys(), node["name"]
    (piece,) = gltf["meshes"][node["mesh"]]["primitives"]
    at = piece["attributes"]
    P, N, U = (read(at[k]) for k in ("POSITION", "NORMAL", "TEXCOORD_0"))
    I = read(piece["indices"]).ravel()
    assert abs(P).max() < 3.27 and len(P) < 65536 and U.min() >= 0 and U.max() <= 1
    names.append(node["name"])
    sizes.append([len(P), len(I)])
    # The normal is stored with a fourth byte so that every row stays aligned.
    parts += [
        np.round(P * 1e4).astype("<i2").tobytes(),
        np.round(U * 65535).astype("<u2").tobytes(),
        np.pad(np.round(N * 127).astype("i1"), ((0, 0), (0, 1))).tobytes(),
        I.astype("<u2").tobytes(),
    ]
head = json.dumps({"names": names, "sizes": sizes}, separators=(",", ":")).encode()
head += b" " * (-(len(head) + 4) % 4)
# Halves of a word: positions and indices come in odd numbers.
body = b"".join(p + b"\0" * (-len(p) % 4) for p in parts)
out.mkdir(exist_ok=True)
(out / f"{name}.bin").write_bytes(struct.pack("<I", len(head)) + head + body)

colour = np.asarray(Image.open(folder / "colour.png").convert("RGBA"), np.float32)
normal = np.asarray(Image.open(folder / "normal.png").convert("RGB"))
orm = np.asarray(Image.open(folder / "orm.png").convert("RGB"), np.float32)
rgb = colour[..., :3] * (0.35 + 0.65 * orm[..., :1] / 255)
cut = colour[..., 3].min() < 250
sheet = np.dstack([rgb, colour[..., 3]]) if cut else rgb
Image.fromarray(sheet.round().astype("u1")).save(out / f"{name}-colour.webp", quality=88, method=6, exact=True)
relief = np.dstack([normal[..., 0], normal[..., 1], orm[..., 1].round().astype("u1")])
Image.fromarray(relief).save(out / f"{name}-relief.webp", quality=90, method=6)
print(name, len(names), "objects", sum(s[1] for s in sizes) // 3, "triangles")
