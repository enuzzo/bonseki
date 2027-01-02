"""Makes src/land/scans/ from scanned cliffs, for src/land/scans.mjs to read.

Two steps, because Blender's Python has no Pillow:

  Blender -b --factory-startup -P tools/scans.py -- light ROCK SCANS WORK
  python3 tools/scans.py pack ROCK SCANS WORK src/land/scans

ROCK is a name of the list below.
SCANS holds one folder for each scan, as Poly Haven delivers it (4k glTF, CC0).
Before a scan enters this list, compare its rock with photographs of the site.
"""
import struct
import sys

import numpy as np

# Name, triangles kept and, for a long cliff, the parts it is cut into, as shares of
# its length. Every part is a face of its own, all on one photograph. The order is the
# number a place uses for a face.
ROCKS = {
    "granite": [("namaqualand_cliff_01", 9000), ("namaqualand_cliff_02", 22000)],
    # Lava of Isla del Coco: massive, rough, without beds.
    "basalt": [
        # The last part, the whole cliff, is the one that lines a cave.
        ("coastal_cliff_02", 36000, (0, 0.36), (0.32, 0.68), (0.64, 1), (0, 1)),
        ("coastal_cliff_04", 40000, (0.38, 0.63), (0.6, 0.84), (0.78, 1)),
    ],
}
SIDE = 2048


def light(rock, scans, work):
    """Lay each face flat, thin it out, bake what is lost into a normal map."""
    import bmesh
    import bpy
    from mathutils import Matrix, Vector

    for name, keep, *parts in ROCKS[rock]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        bpy.ops.import_scene.gltf(filepath=f"{scans}/{name}/{name}_4k.gltf")
        full = next(o for o in bpy.context.selected_objects if o.type == "MESH")
        full.data.transform(full.matrix_world)
        full.parent = None
        full.matrix_world.identity()
        bm = bmesh.new()
        bm.from_mesh(full.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        rim = np.array([v.co[:] for v in bm.verts if v.is_boundary])
        bm.to_mesh(full.data)
        bm.free()
        # The plane of the torn border: x along it, y up, z out of the rock.
        centre = rim.mean(0)
        n = np.linalg.svd(rim - centre, full_matrices=False)[2][2]
        n = Vector(n if n[1] < 0 else -n)
        up = (Vector((0, 0, 1)) - n * n.z).normalized()
        axes = Matrix((up.cross(n), up, n))
        full.data.transform(axes.to_4x4() @ Matrix.Translation(-Vector(centre)))
        rim = (np.array(axes) @ (rim - centre).T).T

        thin = full.copy()
        thin.data = full.data.copy()
        scene.collection.objects.link(thin)
        mod = thin.modifiers.new("thin", "DECIMATE")
        mod.ratio = keep / sum(len(f.vertices) - 2 for f in full.data.polygons)
        mod.use_collapse_triangulate = True
        bpy.ops.object.select_all(action="DESELECT")
        thin.select_set(True)
        bpy.context.view_layer.objects.active = thin
        bpy.ops.object.modifier_apply(modifier=mod.name)

        image = bpy.data.images.new("normal", SIDE, SIDE)
        image.colorspace_settings.name = "Non-Color"
        material = bpy.data.materials.new("thin")
        material.use_nodes = True
        node = material.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        material.node_tree.nodes.active = node
        thin.data.materials.clear()
        thin.data.materials.append(material)
        for face in thin.data.polygons:
            face.use_smooth = True
        scene.render.engine = "CYCLES"
        scene.cycles.samples = 4
        gpu = bpy.context.preferences.addons["cycles"].preferences
        try:
            gpu.compute_device_type = "METAL"
            gpu.get_devices()
            for device in gpu.devices:
                device.use = True
            scene.cycles.device = "GPU"
        except TypeError:
            pass  # Another machine: the processor does it, only slower.
        full.select_set(True)
        bpy.ops.object.bake(
            type="NORMAL",
            use_selected_to_active=True,
            cage_extrusion=0.12,
            max_ray_distance=0.4,
            margin=12,
            normal_space="TANGENT",
        )
        image.filepath_raw = f"{work}/{name}-normal.png"
        image.file_format = "PNG"
        image.save()

        mesh = thin.data
        mesh.calc_loop_triangles()
        uvs = mesh.uv_layers.active.data
        where = np.array([v.co[:] for v in mesh.vertices])
        left, long = where[:, 0].min(), np.ptp(where[:, 0])
        for part, (a, b) in enumerate(parts or [(0, 1)]):
            seen, pos, uv, twin, index = {}, [], [], [], []
            edges = {}
            for tri in mesh.loop_triangles:
                middle = (where[list(tri.vertices), 0].mean() - left) / long
                if not a <= middle <= b:
                    continue
                for k in range(3):
                    e = tuple(sorted((tri.vertices[k], tri.vertices[k - 1])))
                    edges[e] = edges.get(e, 0) + 1
                for loop in tri.loops:
                    v = mesh.loops[loop].vertex_index
                    at = uvs[loop].uv
                    key = (v, round(at[0] * 4096), round(at[1] * 4096))
                    if key not in seen:
                        seen[key] = len(pos)
                        pos.append(where[v])
                        uv.append(at[:])
                        twin.append(v)
                    index.append(seen[key])
            pos = np.array(pos)
            if parts:
                # A part lies flat on its own border, and counts from its middle.
                rim = where[sorted({v for e, n in edges.items() if n == 1 for v in e})]
                centre = rim.mean(0)
                n = np.linalg.svd(rim - centre, full_matrices=False)[2][2]
                n = n if n[2] > 0 else -n
                up = np.array([0, 1, 0]) - n * n[1]
                up /= np.linalg.norm(up)
                axes = np.array([np.cross(up, n), up, n])
                pos, rim = (pos - centre) @ axes.T, (rim - centre) @ axes.T
                names = {v: k for k, v in enumerate(sorted(set(twin)))}
                twin = [names[v] for v in twin]
            edge = [np.sqrt(((rim[:, :2] - p[:2]) ** 2).sum(1)).min() for p in pos]
            print("##", name, part, len(pos), len(index) // 3, np.ptp(pos, 0).round(1))
            np.savez(
                f"{work}/{name}-{part}.npz",
                pos=pos, uv=uv, rim=edge, twin=twin, index=index,
            )


def pack(rock, scans, work, out):
    """One file of numbers, one picture of colours, one of relief and crevices."""
    from PIL import Image

    sizes, body = [], []
    count = len(ROCKS[rock])
    colour = Image.new("RGB", (SIDE, count * SIDE))
    detail = Image.new("RGB", (SIDE, count * SIDE))
    whole = lambda a, kind: np.round(a).astype(kind).tobytes()
    for i, (name, _, *parts) in enumerate(ROCKS[rock]):
        for part in range(len(parts) or 1):
            z = np.load(f"{work}/{name}-{part}.npz")
            n, m = len(z["pos"]), len(z["index"])
            sizes += [n, m]
            body += [
                whole(z["pos"] * 1000, "<i2"),
                whole(np.clip(z["uv"], 0, 1) * 65535, "<u2"),
                whole(np.clip(z["rim"] * 1000, 0, 65535), "<u2"),
                whole(z["twin"], "<u2"),
                whole(z["index"], "<u2") + b"\0\0" * (m % 2),
            ]
        photo = lambda what: (
            Image.open(f"{scans}/{name}/textures/{name}_{what}_4k.jpg")
            .convert("RGB")
            .resize((SIDE, SIDE), Image.LANCZOS)
        )
        colour.paste(photo("diff"), (0, i * SIDE))
        x, y, _ = Image.open(f"{work}/{name}-normal.png").convert("RGB").split()
        shade = photo("arm").split()[0]
        detail.paste(Image.merge("RGB", (x, y, shade)), (0, i * SIDE))
    with open(f"{out}/{rock}.bin", "wb") as f:
        f.write(struct.pack(f"<{1 + len(sizes)}I", len(sizes) // 2, *sizes) + b"".join(body))
    colour.save(f"{out}/{rock}-colour.webp", quality=84, method=6)
    detail.save(f"{out}/{rock}-detail.webp", quality=86, method=6)


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
{"light": light, "pack": pack}[args[0]](*args[1:])
