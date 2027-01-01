"""Prepares a set of objects for tools/props.py: names and lighter twins.

    Blender -b --factory-startup -P tools/twins.py -- <folder>

Reads set.glb and twins.json in the folder, and replaces set.glb; the first time
it keeps the set as it came beside it, as set-full.glb. twins.json says what to
do with each object: {"old name": "new name"}, or null to leave it out. An object
renamed to `thing_a` also gets a twin, `thing_far_a`, for a camera that stands
farther than NEAR (src/props/props.mjs). The twin keeps the atlas and the outline
and loses what a few pixels cannot show: screws, bevels, backs, round bars.
"""

import json
import shutil
import sys
from pathlib import Path

import bmesh
import bpy

folder = Path(sys.argv[sys.argv.index("--") + 1])
plan = json.loads((folder / "twins.json").read_text())
full = folder / "set-full.glb"
if not full.exists():
    shutil.copy(folder / "set.glb", full)

TINY = 0.05  # A part no larger than this disappears.
THIN = 0.007  # So does a face no wider than this, on a part that is not a bar.
SHARE = 0.3  # What a twin may keep of the triangles, at most.
BAR = 0.06  # Two sides under this and a long third make a bar.


def parts_of(bm):
    seen = set()
    for v in bm.verts:
        if v in seen:
            continue
        seen.add(v)
        stack, part = [v], []
        while stack:
            a = stack.pop()
            part.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen:
                    seen.add(b)
                    stack.append(b)
        yield part


def width(face):
    return 2 * face.calc_area() / max(e.calc_length() for e in face.edges)


def lighten(mesh, free):
    """`free` things are seen from all around; the others hang on a wall."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv = bm.loops.layers.uv.active
    # Parts are found on welded points, but the seams of the atlas stay open.
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    gone, bars, leaves = [], [], 0
    for part in list(parts_of(bm)):
        faces = {f for v in part for f in v.link_faces}
        size = sorted(
            max(v.co[i] for v in part) - min(v.co[i] for v in part) for i in range(3)
        )
        if len(faces) <= 5 and size[2] < 0.2:
            # A leaf: every other one, larger.
            leaves += 1
            if leaves % 2:
                gone += faces
            else:
                middle = sum((v.co for v in part), part[0].co * 0) / len(part)
                for v in part:
                    v.co = middle + (v.co - middle) * 1.4
        elif size[2] < TINY:
            gone += faces
        elif size[1] < BAR and size[2] > 5 * size[1] and len(faces) > 12:
            bars.append((part, size[2]))
        else:
            for f in faces:
                if width(f) < THIN or (not free and f.normal.y > 0.35):
                    gone.append(f)
    # A round bar becomes a three-sided one; each corner keeps the picture of the
    # point it stands nearest to.
    for part, long in bars:
        faces = list({f for v in part for f in v.link_faces})
        axis = max(
            range(3),
            key=lambda i: max(v.co[i] for v in part) - min(v.co[i] for v in part),
        )
        low, high = min(v.co[axis] for v in part), max(v.co[axis] for v in part)
        ends = [
            [v for v in part if v.co[axis] < low + 0.03],
            [v for v in part if v.co[axis] > high - 0.03],
        ]
        if min(map(len, ends)) < 3:
            continue
        a, b = (i for i in range(3) if i != axis)
        rings = []
        for end in ends:
            ca = sum(v.co[a] for v in end) / len(end)
            cb = sum(v.co[b] for v in end) / len(end)
            r = max(max(abs(v.co[a] - ca), abs(v.co[b] - cb)) for v in end)
            z = low if end is ends[0] else high
            ring = []
            for da, db in ((0, -1), (0.87, 0.5), (-0.87, 0.5)):
                p = part[0].co.copy()
                p[axis], p[a], p[b] = z, ca + da * r, cb + db * r
                near = min(end, key=lambda v: (v.co - p).length)
                ring.append((bm.verts.new(p), near.link_loops[0][uv].uv.copy()))
            rings.append(ring)
        slot = faces[0].material_index
        for i in range(3):
            j = (i + 1) % 3
            corners = [rings[0][i], rings[0][j], rings[1][j], rings[1][i]]
            f = bm.faces.new([c[0] for c in corners])
            f.material_index = slot
            for loop, c in zip(f.loops, corners):
                loop[uv].uv = c[1]
        gone += faces
    bmesh.ops.delete(bm, geom=list(set(gone)), context="FACES")
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    if mesh.has_custom_normals:
        mesh.attributes.remove(mesh.attributes["custom_normal"])


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(full))
free = set(plan.pop("free", []))
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    name = plan.get(o.name, o.name)
    if name is None:
        bpy.data.objects.remove(o)
        continue
    first = o.name
    o.name = o.data.name = name
    if name[-2] != "_":
        continue
    twin = o.copy()
    twin.data = o.data.copy()
    bpy.context.collection.objects.link(twin)
    twin.name = twin.data.name = name[:-2] + "_far" + name[-2:]
    lighten(twin.data, first in free)
    left = SHARE * len(o.data.polygons) / len(twin.data.polygons)
    if left < 1:
        mod = twin.modifiers.new("fewer", "DECIMATE")
        mod.ratio = left
        bpy.context.view_layer.objects.active = twin
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for f in twin.data.polygons:
        f.use_smooth = True
    twin.data.set_sharp_from_angle(angle=0.7)
    print("##", twin.name, len(o.data.polygons), "->", len(twin.data.polygons))
bpy.ops.export_scene.gltf(
    filepath=str(folder / "set.glb"),
    export_format="GLB",
    export_apply=False,
    export_animations=False,
)
