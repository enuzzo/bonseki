"""Scanned boulders (Poly Haven, CC0) made light enough to be heaped by the hundred.

  Blender -b --factory-startup -P tools/boulders.py -- mesh SCANS WORK
  python3 tools/boulders.py atlas SCANS WORK
  python3 tools/props.py WORK boulders

SCANS holds one folder for each scan, as Poly Haven delivers it (2k glTF). The
pictures of the two scans stand side by side in one atlas, so nothing is baked again.
"""
import sys

SCANS = ["rock_moss_set_01", "rock_moss_set_02"]
# Triangles near the camera, and far from it.
KEEP = {"": 900, "far_": 170}


def mesh(scans, work):
    import bpy
    from mathutils import Matrix, Vector

    bpy.ops.wm.read_factory_settings(use_empty=True)
    made, n = [], 0
    for k, name in enumerate(SCANS):
        bpy.ops.import_scene.gltf(filepath=f"{scans}/{name}/{name}_2k.gltf")
        rocks = [o for o in bpy.context.selected_objects if o.type == "MESH"]
        for rock in sorted(rocks, key=lambda o: o.name):
            rock.data.transform(rock.matrix_world)
            rock.parent = None
            rock.matrix_world = Matrix()
            at = [v.co for v in rock.data.vertices]
            low = Vector([min(v[i] for v in at) for i in range(3)])
            high = Vector([max(v[i] for v in at) for i in range(3)])
            # The widest side measures two metres: a place says how big it wants it.
            wide = max(high[0] - low[0], high[1] - low[1])
            rock.data.transform(
                Matrix.Scale(2 / wide, 4) @ Matrix.Translation(-(low + high) / 2)
            )
            for loop in rock.data.uv_layers[0].data:
                loop.uv[0] = min(0.9999, max(0, loop.uv[0])) / 2 + k / 2
                loop.uv[1] = min(1, max(0, loop.uv[1]))
            for far, keep in KEEP.items():
                o = rock.copy()
                o.data = rock.data.copy()
                o.name = f"boulder_{far}{chr(97 + n)}"
                bpy.context.collection.objects.link(o)
                less = o.modifiers.new("less", "DECIMATE")
                less.ratio = min(1, keep / len(o.data.loop_triangles or o.data.polygons))
                for face in o.data.polygons:
                    face.use_smooth = True
                made.append(o)
            n += 1
    bpy.ops.object.select_all(action="DESELECT")
    for o in made:
        o.select_set(True)
        o.data.materials.clear()
    bpy.ops.export_scene.gltf(
        filepath=f"{work}/set.glb",
        use_selection=True,
        export_apply=True,
        export_materials="NONE",
    )


def atlas(scans, work):
    import numpy as np
    from PIL import Image

    def pair(kind):
        return np.hstack(
            [
                np.asarray(
                    Image.open(f"{scans}/{n}/textures/{n}_{kind}_2k.jpg")
                    .convert("RGB")
                    .resize((1536, 1536), Image.LANCZOS),
                    np.float32,
                )
                for n in SCANS
            ]
        )

    colour = pair("diff") / 255
    # Quarried blocks bleached by the sun: paler than those of a wood, less green.
    grey = colour @ np.float32([0.2126, 0.7152, 0.0722])[:, None]
    colour = (grey + 0.34 * (colour - grey)) * np.float32([0.985, 1.0, 1.0])
    for half in np.split(colour, 2, axis=1):
        lit = half[half.max(axis=2) > 0.03]
        half *= 0.62 / np.median(lit.mean(axis=1))
    rough = pair("rough")
    orm = np.dstack([np.full_like(rough[..., :1], 255), rough[..., :1].clip(120, 240), 0 * rough[..., :1]])
    for name, a in [("colour", colour.clip(0, 1) * 255), ("normal", pair("nor_gl")), ("orm", orm)]:
        Image.fromarray(a.round().astype("u1")).save(f"{work}/{name}.png")


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
{"mesh": mesh, "atlas": atlas}[args[0]](*args[1:])
