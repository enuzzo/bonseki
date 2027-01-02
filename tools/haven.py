"""A set for tools/props.py out of finished models, such as those of Poly Haven (CC0).

    Blender -b --factory-startup -P tools/haven.py -- <models> <recipe.json> <out>
    python3 tools/haven.py atlas <models> <recipe.json> <out>

<models> holds one folder for each asset, as it was downloaded (glTF). The recipe says
which things to take from it, how light each must be and how it stands:

    {"side": 4096, "tiles": {"material": 1024}, "usual": 512,
     "things": {"name": {"from": "asset", "only": "part of an object's name",
                         "but": "...", "keep": 6000, "roll": [x, y, z],
                         "scale": 1, "base": "floor" | "hook" | "as is",
                         "skin": "part of a material's name", "crown": [leaves, 20],
                         "far": {"light_name": 900}}}}

`without` takes loose parts away: those that lie whole within a distance of a line, each
[[x, y, z], [x, y, z], metres] in the axes of Blender and the size of the original.
`swell` thickens what wears a material, {"rigging": 0.012}: a rope thinner than a pixel
comes and goes in the picture.
`glow`, beside "things", lights the dark panes of a lantern from behind: {"material": 0.16}
says under which brightness its picture is glass. They go into emissive.png as well.
`skin` keeps what wears one material: the wood of a tree without its million leaves.
`crown` says where those leaves were, as so many balls of them, in crowns.json.
`laid`, beside "things", puts photographs of our own on the empty part of the atlas, for a
shader that lays them in metres: {"picture.png": [x, y, width, height]}, beside the recipe.
`far` adds a lighter copy of the same thing, for when the camera is away.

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


def label(material):
    """Blender numbers a name it has already seen."""
    return re.sub(r"\.\d+$", "", material.name)


def only(mesh, pick):
    """The same mesh with nothing but the faces whose material is in `pick`."""
    import bpy
    import numpy as np

    n = len(mesh.polygons)
    kind, at, loops, uv = (np.empty(k, t) for k, t in ((n, "i4"), (3 * len(mesh.vertices), "f4"), (3 * n, "i4"), (6 * n, "f4")))
    mesh.polygons.foreach_get("material_index", kind)
    mesh.vertices.foreach_get("co", at)
    mesh.loops.foreach_get("vertex_index", loops)
    mesh.uv_layers.active.data.foreach_get("uv", uv)
    keep = np.isin(kind, pick)
    used, loops = np.unique(loops.reshape(-1, 3)[keep], return_inverse=True)
    loops, count = loops.reshape(-1), int(keep.sum())
    new = bpy.data.meshes.new("part")
    new.vertices.add(len(used))
    new.vertices.foreach_set("co", at.reshape(-1, 3)[used].ravel())
    new.loops.add(3 * count)
    new.loops.foreach_set("vertex_index", loops)
    new.polygons.add(count)
    new.polygons.foreach_set("loop_start", np.arange(count) * 3)
    new.uv_layers.new(name="uv").data.foreach_set("uv", uv.reshape(-1, 6)[keep].ravel())
    new.update()
    new.materials.append(mesh.materials[pick[0]])
    new.polygons.foreach_set("use_smooth", np.ones(count, bool))
    return new


def crown(mesh, count):
    """Where the leaves are: `count` balls, each with its middle and its size."""
    import numpy as np

    at = np.empty(3 * len(mesh.vertices), "f4")
    mesh.vertices.foreach_get("co", at)
    rng = np.random.default_rng(7)
    p = at.reshape(-1, 3)[rng.integers(0, len(at) // 3, 30000)]
    c = p[rng.integers(0, len(p), 1)]
    while len(c) < count:
        far = np.min(((p[:, None] - c[None]) ** 2).sum(2), 1)
        c = np.vstack([c, p[far.argmax()]])
    for _ in range(12):
        near = ((p[:, None] - c[None]) ** 2).sum(2).argmin(1)
        c = np.array([p[near == k].mean(0) for k in range(count)])
    size = [np.sqrt(((p[near == k] - c[k]) ** 2).sum(1).mean()) for k in range(count)]
    # Axes of the engine: y up.
    return [[round(float(v), 3) for v in (x, z, -y, s)] for (x, y, z), s in zip(c, size)]


def thinner(o, keep):
    import bpy

    thin = o.modifiers.new("thin", "DECIMATE")
    thin.ratio = min(1, keep / sum(len(p.vertices) - 2 for p in o.data.polygons))
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=thin.name)


def parts(mesh):
    """The loose parts of a mesh, as lists of vertices. Both sides of a seam count as one."""
    import bmesh

    b = bmesh.new()
    b.from_mesh(mesh)
    b.verts.ensure_lookup_table()
    near = {}
    for v in b.verts:
        near.setdefault(tuple(round(c, 4) for c in v.co), []).append(v)
    seen = [False] * len(b.verts)
    for start in b.verts:
        if seen[start.index]:
            continue
        seen[start.index] = True
        todo, mine = [start], []
        while todo:
            v = todo.pop()
            mine.append(v.index)
            around = [e.other_vert(v) for e in v.link_edges] + near[tuple(round(c, 4) for c in v.co)]
            for w in around:
                if not seen[w.index]:
                    seen[w.index] = True
                    todo.append(w)
        yield mine
    b.free()


def without(mesh, lines):
    import bmesh
    from mathutils import Vector
    from mathutils.geometry import intersect_point_line

    def near(p, a, c, reach):
        q, t = intersect_point_line(p, a, c)
        return (p - (a if t < 0 else c if t > 1 else q)).length < reach

    lines = [(Vector(a), Vector(c), r) for a, c, r in lines]
    gone = set()
    for part in parts(mesh):
        if any(all(near(mesh.vertices[i].co, *line) for i in part) for line in lines):
            gone.update(part)
    b = bmesh.new()
    b.from_mesh(mesh)
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.index in gone], context="VERTS")
    b.to_mesh(mesh)
    b.free()


def swell(mesh, by):
    from mathutils import Vector

    push = {}
    key = lambda v: tuple(round(c, 4) for c in v.co)
    for p in mesh.polygons:
        for i in p.vertices:
            push.setdefault(key(mesh.vertices[i]), Vector()).__iadd__(p.normal * p.area)
    moves = [push.get(key(v), Vector()).normalized() * by for v in mesh.vertices]
    for v, m in zip(mesh.vertices, moves):
        v.co += m


def models(root, recipe, out):
    import bpy
    from mathutils import Euler, Matrix, Vector

    side = recipe["side"]
    made, used, crowns = [], {}, {}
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
            if "crown" in t:
                leaves, balls = t["crown"]
                pick = [k for k, m in enumerate(o.data.materials) if re.search(leaves, label(m))]
                crowns[name] = crown(only(o.data, pick), balls)
            o.data = o.data.copy()
            if "skin" in t:
                o.data = only(o.data, [k for k, m in enumerate(o.data.materials) if re.search(t["skin"], label(m))])
            o.data.transform(o.matrix_world)
            if "without" in t:
                without(o.data, t["without"])
            for wears, by in t.get("swell", {}).items():
                if re.search(wears, label(o.data.materials[0])):
                    swell(o.data, by)
            o.parent = None
            o.matrix_world = Matrix()
            for m in o.data.materials:
                clean = label(m)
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
            bpy.ops.object.modifier_apply(modifier=weld.name)
            thinner(o, t["keep"])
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
        for light, keep in t.get("far", {}).items():
            twin = o.copy()
            twin.data = o.data.copy()
            bpy.context.scene.collection.objects.link(twin)
            thinner(twin, keep)
            twin.name = twin.data.name = light
            made.append(twin)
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
    if crowns:
        (out / "crowns.json").write_text(json.dumps(crowns))


def lit(picture, under):
    """A flame behind dirty glass: hot in the middle of a pane, amber towards its soot."""
    import numpy as np
    from PIL import Image, ImageFilter

    grey = np.asarray(picture.convert("L"), np.float32) / 255
    pane = np.clip((under - grey) / (0.4 * under), 0, 1)
    wide = Image.fromarray((pane * 255).astype("u1"))
    deep = np.asarray(wide.filter(ImageFilter.GaussianBlur(picture.width * 0.055)), np.float32) / 255
    heat = np.clip((deep - 0.45) / 0.5, 0, 1)[..., None] ** 1.6
    amber, flame = np.float32([196, 82, 18]), np.float32([255, 214, 138])
    dirt = (1 - 1.4 * grey)[..., None]
    shine = (amber + (flame - amber) * heat) * dirt
    k = np.clip(pane * 1.5, 0, 1)[..., None]
    own = np.asarray(picture.convert("RGB"), np.float32)
    return Image.fromarray((own + (shine - own) * k).clip(0, 255).astype("u1")), Image.fromarray(((pane > 0.5) * 255).astype("u1"))


def laid(path, w, h, edge=64):
    """A photograph that repeats sideways, with a margin for the small copies a graphics card
    makes, and its relief read from its light: what is pale stands out, seams are deep."""
    import numpy as np
    from PIL import Image, ImageFilter

    inner, band = w - 2 * edge, (w - 2 * edge) // 6
    a = np.asarray(Image.open(path).convert("RGB").resize((inner + band, h), Image.LANCZOS), np.float32)
    t = np.linspace(0, 1, band)[None, :, None]
    a = np.concatenate([a[:, :band] * t + a[:, inner:] * (1 - t), a[:, band:inner]], 1)
    a = np.concatenate([a[:, -edge:], a, a[:, :edge]], 1)
    picture = Image.fromarray(a.clip(0, 255).astype("u1"))
    grey = picture.convert("L")
    soft = lambda r: np.asarray(grey.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
    high = 5 * soft(1.2) + 9 * (soft(4) - soft(40))
    up, along = np.gradient(high)
    n = np.dstack([-along, up, np.ones_like(high)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    normal = Image.fromarray(((n * 0.5 + 0.5) * 255).round().astype("u1"))
    hollow = (0.5 + 2.2 * (soft(3) - soft(24))).clip(0, 1)
    orm = np.dstack([170 + 85 * hollow, np.full_like(hollow, 205), np.zeros_like(hollow)])
    return picture, normal, Image.fromarray(orm.astype("u1"))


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
    glows = recipe.get("glow", {})
    if glows:
        sheets["emissive"] = Image.new("RGB", (side, side))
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
            if m["name"] in glows:
                colour, pane = lit(colour, glows[m["name"]])
                sheets["emissive"].paste(pane, (x, y))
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
    for name, (x, y, w, h) in recipe.get("laid", {}).items():
        for k, im in zip(("colour", "normal", "orm"), laid(out.parent / name, w, h)):
            sheets[k].paste(im, (x, y))
    for k, im in sheets.items():
        im.save(out / f"{k}.png")
    print(len(tiles), "pictures in the atlas")


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
step = atlas if args[0] == "atlas" else models
root, recipe, out = args[-3:]
step(Path(root), json.loads(Path(recipe).read_text()), Path(out))
