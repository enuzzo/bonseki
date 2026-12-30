import bpy, math, random
from pathlib import Path
from mathutils import noise
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3)
obj=bpy.context.object
for v in obj.data.vertices:
    p=v.co
    s=1+noise.noise(p*2.7)*.18+noise.noise(p*7)*.07
    for i in range(3):
        p[i]=math.copysign(abs(p[i])**.72,p[i])*s*.5
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1] / 'public' / 'stone.glb'),export_format='GLB')
