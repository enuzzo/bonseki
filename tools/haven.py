"""A set for tools/props.py out of finished models, such as those of Poly Haven (CC0).

    Blender -b --factory-startup -P tools/haven.py -- <models> <recipe.json> <out>
    python3 tools/haven.py atlas <models> <recipe.json> <out>

<models> holds one folder for each asset, as it was downloaded (glTF). The recipe says
which things to take from it, how light each must be and how it stands:

    {"side": 4096, "tiles": {"material": 1024}, "usual": 512,
     "things": {"name": {"from": "asset", "only": "part of an object's name",
                         "but": "...", "keep": 6000, "roll": [x, y, z],
                         "scale": 1, "base": "floor" | "hook" | "as is"}}}

The first step writes set.glb, whose triangles already look at one atlas; the second
paints the atlas: colour.png, normal.png and orm.png.
"""
import json
import re
import sys
from pathlib import Path


def shelves(sizes, side):
    """Squares of falling size, row by row."""
    at, x, y, row = {}, 0, 0, 0
    for name, s in sorted(sizes.items(), key=lambda p: (-p[1], p[0])):
        if x + s > side:
            x, y, row = 0, y + row, 0
        assert y + s <= side, f"the atlas is full at {name}"
        at[name] = [x, y, s]
        x, row = x + s, max(row, s)
    return at


def models(root, recipe, out):
    import bpy
    from mathutils import Euler, Matrix, Vector

    side = recipe["side"]
    made, used = [], {}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, t in recipe["things"].items():
        before = set(bpy.context.scene.objects)
        (path,) = sorted((root / t["from"]).glob("*.gltf"))[:1]
        bpy.ops.import_scene.gltf(filepath=str(path))
        fresh = [o for o in bpy.context.scene.objects if o not in before]
        mine = [
            o
            for o in fresh
            if o.type == "MESH"
            and o.data.materials
            and re.search(t.get("only", "."), o.name)
            and not (t.get("but") and re.search(t["but"], o.name))
        ]
        assert mine, name
        for o in mine:
            o.data = o.data.copy()
            o.data.transform(o.matrix_world)
            o.parent = None
            o.matrix_world = Matrix()
            for m in o.data.materials:
                clean = re.sub(r"\.\d+$", "", m.name)
                used[clean] = recipe["tiles"].get(clean, recipe.get("usual", 512))
                m["sheet"] = clean
        bpy.ops.object.select_all(action="DESELECT")
        for o in mine:
            o.select_set(True)
        bpy.context.view_layer.objects.active = mine[0]
        if len(mine) > 1:
            bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        turn = Euler([a * 3.14159265 / 180 for a in t.get("roll", [0, 0, 0])]).to_matrix()
        o.data.transform((turn * t.get("scale", 1)).to_4x4())
        count = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if t.get("keep", count) < count:
            weld = o.modifiers.new("weld", "WELD")
            weld.merge_threshold = 1e-5
            thin = o.modifiers.new("thin", "DECIMATE")
            thin.ratio = t["keep"] / count
            for m in (weld, thin):
                bpy.ops.object.modifier_apply(modifier=m.name)
        v = [p.co for p in o.data.vertices]
        low = Vector([min(p[i] for p in v) for i in range(3)])
        high = Vector([max(p[i] for p in v) for i in range(3)])
        base = t.get("base", "floor")
        if base != "as is":
            z = high.z if base == "hook" else low.z
            o.data.transform(Matrix.Translation((-(low.x + high.x) / 2, -(low.y + high.y) / 2, -z)))
        o.name = o.data.name = name
        for f in fresh:
            if f not in mine:
                bpy.data.objects.remove(f)
        made.append(o)
        print("##", name, count, "->", sum(len(p.vertices) - 2 for p in o.data.polygons), [round(c, 2) for c in high - low])
    tiles = shelves(used, side)
    plain = bpy.data.materials.new("atlas")
    for o in made:
        layer = o.data.uv_layers.active.data
        for p in o.data.polygons:
            x, y, s = tiles[o.data.materials[p.material_index]["sheet"]]
            loops = [layer[i] for i in p.loop_indices]
            # A picture that repeats is brought back to its first copy, face by face.
            du = min(l.uv[0] for l in loops) // 1 if max(l.uv[0] for l in loops) > 1.0001 or min(l.uv[0] for l in loops) < -1e-4 else 0
            dv = min(l.uv[1] for l in loops) // 1 if max(l.uv[1] for l in loops) > 1.0001 or min(l.uv[1] for l in loops) < -1e-4 else 0
            for l in loops:
                a = min(0.999, max(0.001, l.uv[0] - du))
                b = min(0.999, max(0.001, l.uv[1] - dv))
                l.uv = ((x + a * s) / side, 1 - (y + (1 - b) * s) / side)
        for other in list(o.data.uv_layers):
            if other != o.data.uv_layers.active:
                o.data.uv_layers.remove(other)
        for p in o.data.polygons:
            p.material_index = 0
        o.data.materials.clear()
        o.data.materials.append(plain)
    bpy.ops.object.select_all(action="DESELECT")
    for o in made:
        o.select_set(True)
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(out / "set.glb"),
        use_selection=True,
        export_yup=True,
        export_materials="NONE",
        export_animations=False,
        export_vertex_color="NONE",
    )
    (out / "tiles.json").write_text(json.dumps(tiles, indent=1))


def atlas(root, recipe, out):
    import numpy as np
    from PIL import Image

    side = recipe["side"]
    tiles = json.loads((out / "tiles.json").read_text())
    sheets = {
        "colour": Image.new("RGBA", (side, side), (110, 100, 90, 255)),
        "normal": Image.new("RGB", (side, side), (128, 128, 255)),
        "orm": Image.new("RGB", (side, side), (255, 220, 0)),
    }
    wanted = {t["from"] for t in recipe["things"].values()}
    for gltf in (p for a in sorted(wanted) for p in sorted((root / a).glob("*.gltf"))[:1]):
        g = json.loads(gltf.read_text())
        for m in g["materials"]:
            if m["name"] not in tiles:
                continue
            x, y, s = tiles[m["name"]]
            pbr = m["pbrMetallicRoughness"]
            where = lambda t: gltf.parent / g["images"][g["textures"][t["index"]]["source"]]["uri"]
            size = lambda i: i.resize((s, s), Image.LANCZOS)
            colour = Image.open(where(pbr["baseColorTexture"]))
            cut = colour.getchannel("A") if "A" in colour.getbands() else None
            colour = size(colour.convert("RGB")).convert("RGBA")
            if cut:
                colour.putalpha(size(cut))
            sheets["colour"].paste(colour, (x, y))
            if "normalTexture" in m:
                sheets["normal"].paste(size(Image.open(where(m["normalTexture"])).convert("RGB")), (x, y))
            if "metallicRoughnessTexture" in pbr:
                orm = np.array(size(Image.open(where(pbr["metallicRoughnessTexture"])).convert("RGB")))
                if pbr.get("metallicFactor", 1) == 0:
                    orm[..., 2] = 0
                sheets["orm"].paste(Image.fromarray(orm), (x, y))
    for k, im in sheets.items():
        im.save(out / f"{k}.png")
    print(len(tiles), "pictures in the atlas")


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
step = atlas if args[0] == "atlas" else models
root, recipe, out = args[-3:]
step(Path(root), json.loads(Path(recipe).read_text()), Path(out))
