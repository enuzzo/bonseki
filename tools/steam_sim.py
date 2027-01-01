"""Real steam, first half: hot air rising from a source, solved by Blender's fluid engine.

    Blender -b --factory-startup -P tools/steam_sim.py -- <recipe> <resolution> <cache folder> [frames]

Nothing here knows what steam looks like. The solver carries one number, how much of the air in a cell came from the
pot (1 at the source, 0 in the room); tools/steam.py turns it into droplets, as the room's humidity would.
"""
import math
import random
import sys

import bpy

# Metres and seconds. `patch` is the size of the boiling patches, `gust` the restlessness of the room.
RECIPES = {
    "pot": dict(wide=1.0, deep=0.8, tall=1.6, radius=0.13, rise=0.1, heat=1.3, patch=0.09, spots=9, gust=0.05, seed=3),
    "bowl": dict(wide=0.34, deep=0.26, tall=0.6, radius=0.045, rise=0.03, heat=0.7, patch=0.03, spots=5, gust=0.012, seed=11),
    "plume": dict(wide=3.2, deep=2.6, tall=5.2, radius=0.24, rise=1.9, heat=1.5, patch=0.12, spots=1, gust=0.25, seed=23),
}
FPS = 15

name, res, cache, *more = sys.argv[sys.argv.index("--") + 1 :]
r, frames = RECIPES[name], int(more[0]) if more else 150
scene = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scene.render.fps, scene.frame_start, scene.frame_end = FPS, 1, frames

bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, r["tall"] / 2))
box = bpy.context.object
box.scale = (r["wide"], r["deep"], r["tall"])
bpy.ops.object.transform_apply(scale=True)
mod = box.modifiers.new("fluid", "FLUID")
mod.fluid_type = "DOMAIN"
d = mod.domain_settings
d.domain_type = "GAS"
d.resolution_max = int(res)
d.use_adaptive_domain = False
d.alpha, d.beta = 0.0, r["heat"]
d.vorticity = 0.02
d.use_noise = False
for side in ("front", "back", "left", "right", "top", "bottom"):
    setattr(d, f"use_collision_border_{side}", False)
d.cfl_condition = 3
d.timesteps_min, d.timesteps_max = 1, 8
d.cache_type = "ALL"
d.cache_data_format = "OPENVDB"
d.openvdb_data_depth = "16"
d.cache_directory = cache
d.cache_frame_start, d.cache_frame_end = 1, frames

# The liquid does not steam evenly: patches light up and die as the boil turns over.
boil = bpy.data.textures.new("boil", "CLOUDS")
boil.noise_scale, boil.noise_depth = r["patch"], 2
# A chimney draws without a pause: only its breath changes.
boil.contrast, boil.intensity = (2.4, 1.0) if r["spots"] > 1 else (0.5, 1.35)
dice, n = random.Random(r["seed"]), r["spots"]
for k in range(n):
    # A sunflower of patches, each a little astray; a single one fills the mouth.
    far = r["radius"] * math.sqrt((k + 0.35) / n) * 0.86 if n > 1 else 0
    turn = k * 2.39996 + dice.uniform(-0.4, 0.4)
    wide = r["radius"] * (dice.uniform(0.55, 1.1) / math.sqrt(n) if n > 1 else 1)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32, radius=wide, depth=r["tall"] * 0.014,
        location=(far * math.cos(turn), far * math.sin(turn), r["tall"] * 0.035),
    )
    mod = bpy.context.object.modifiers.new("fluid", "FLUID")
    mod.fluid_type = "FLOW"
    f = mod.flow_settings
    f.flow_type, f.flow_behavior, f.flow_source = "SMOKE", "INFLOW", "MESH"
    f.surface_distance, f.volume_density = 0.5, 1.0
    f.density, f.temperature = 1.0, 1.0
    f.use_absolute = True
    f.use_initial_velocity = True
    f.velocity_coord = (0, 0, r["rise"])
    f.subframes = 2
    f.use_texture, f.texture_map_type, f.noise_texture = True, "AUTO", boil
    f.texture_size = 1.0
    f.texture_offset = k * 3.7
    f.keyframe_insert("texture_offset", frame=1)
    f.texture_offset = k * 3.7 + frames / FPS * 1.3
    f.keyframe_insert("texture_offset", frame=frames)
    if n > 1:
        for at in range(1, frames + 1, 6):
            strong = dice.choice((0.25, 0.6, 1.0, 1.0))
            f.density = f.temperature = strong
            f.keyframe_insert("density", frame=at)
            f.keyframe_insert("temperature", frame=at)

# A room is never still.
bpy.ops.object.effector_add(type="TURBULENCE", location=(0, 0, 0))
t = bpy.context.object.field
t.strength, t.size, t.noise, t.seed, t.flow = r["gust"], r["wide"] * 0.35, 0.4, r["seed"], 0
for k in (1, frames):
    bpy.context.object.location = (0, 0, r["wide"] * 2.0 * k / frames)
    bpy.context.object.keyframe_insert("location", frame=k)

with bpy.context.temp_override(object=box, active_object=box):
    print("bake", bpy.ops.fluid.bake_all())
