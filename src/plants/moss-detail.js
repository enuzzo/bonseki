import * as T from "three";
import { tips, limit, selectTufts } from "./moss.mjs";
import { seasons, winter } from "../weather/winter";
import { litPlane } from "../render/lit-plane";
import { throughWater } from "../water/refraction.mjs";
import { cacheSunFraction } from "../render/canopyLight";
import { rockStage } from "../render/material";

// Shrink each leaf to its attachment on the original triangulation
// before dropping a distant instance, including when a photo changes DPR.
function foliage(u) {
  const m = new T.MeshStandardMaterial({
    roughness: 0.93,
    vertexColors: true,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    seasons(s.uniforms, u);
    s.uniforms.sea = u.sea;
    s.uniforms.noiseMap = u.noiseMap;
    s.vertexShader =
      "attribute float emergence; attribute vec3 origin;varying vec3 tipP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
     vec3 scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     // A flat cushion still carries upright shoots with similar thickness.
     vec3 lift=clamp(.36*(scale.x+scale.z)/scale,vec3(.71),vec3(1.56));
     vec3 transformed=origin+(position-origin)*mix(vec3(1.),lift,smoothstep(-.18,.19,origin.y))*emergence;
     tipP=(instanceMatrix*vec4(transformed,1.)).xyz;`,
      );
    s.fragmentShader =
      winter +
      "uniform sampler2D noiseMap;uniform float sea;varying vec3 tipP;\n" +
      rockStage(s, u) +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
     float spray;
     float water=waterline(tipP,spray);
     float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
     float moist=max(spray,1.-smoothstep(-.05,.31,tipP.y-water));
     diffuseColor.rgb*=1.-.45*moist;
     if(snow>0.) {
       vec2 ice=texture2D(noiseMap,tipP.xz*.19).rg;
       float flake=driftCover(tipP,up,ice.r,ice.g,water)*(1.-smoothstep(.0,.45,spray));
       diffuseColor.rgb=mix(diffuseColor.rgb,firn(ice.r,ice.g),flake);
     }`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
     if(!gl_FrontFacing)normal=-normal;`,
        );
  };
  throughWater(litPlane(cacheSunFraction(m, u.cacheBeam), u.solarDepth), u);
  return m;
}

// One static, close draw per shape. Keep only plants large enough to expose
// individual shoots. Reuse transforms and colours across small movements.
export function mossDetails(scene, u, canvas) {
  const groups = [1, 2, 3].map((seed) => ({
    seed,
    sites: [],
    last: [],
    buffer: [],
  }));
  const projection = new T.Matrix4(),
    frustum = new T.Frustum();
  function set(packets) {
    for (const g of groups) {
      const source = packets[g.seed + 2];
      g.sites.length = g.last.length = g.buffer.length = 0;
      if (g.mesh) g.mesh.visible = false;
      if (!source?.moss) continue;
      const a = source.matrices;
      for (let i = 0; i < source.moss.length; i++) {
        if (!source.moss[i]) continue;
        const start = 16 * i;
        const width = Math.max(
          Math.hypot(a[start], a[start + 1], a[start + 2]),
          Math.hypot(a[start + 8], a[start + 9], a[start + 10]),
        );
        const height = Math.hypot(a[start + 4], a[start + 5], a[start + 6]);
        const bound = new T.Sphere(
          new T.Vector3().fromArray(a, start + 12),
          0.86 * Math.max(width, height),
        );
        g.sites.push({
          bound,
          width: Math.sqrt(width * height),
          growth: 0,
          score: 0,
          transform: a.subarray(start, start + 16),
          tint: source.colors.subarray(i * 3, i * 3 + 3),
        });
      }
    }
  }
  function select(camera, active) {
    const view = camera.matrixWorldInverse;
    const focal = 0.5 * u.res.value.y * camera.projectionMatrix.elements[5];
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, view),
    );
    let count = 0;
    for (const g of groups) {
      if (!active || !g.sites.length) {
        if (g.mesh) g.mesh.visible = false;
        continue;
      }
      const chosen = g.buffer;
      selectTufts(g.sites, chosen, view, frustum, focal, u.res.value);
      if (!g.mesh) {
        const geometry = tips(g.seed);
        geometry.setAttribute(
          "emergence",
          new T.InstancedBufferAttribute(new Float32Array(limit), 1).setUsage(
            T.DynamicDrawUsage,
          ),
        );
        g.mesh = new T.InstancedMesh(geometry, foliage(u), limit);
        g.mesh.frustumCulled = false;
        g.mesh.receiveShadow = true;
        g.mesh.instanceColor = new T.InstancedBufferAttribute(
          new Float32Array(3 * limit),
          3,
        );
        g.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        g.mesh.instanceColor.setUsage(T.DynamicDrawUsage);
        g.warm = true;
        scene.add(g.mesh);
      }
      const mesh = g.mesh;
      mesh.count = chosen.length;
      mesh.visible = mesh.count > 0 || g.warm;
      g.warm = false;
      count += mesh.count;
      const growth = mesh.geometry.attributes.emergence;
      for (let j = 0; j < mesh.count; j++) {
        const value = Math.fround(chosen[j].growth);
        if (growth.array[j] !== value) {
          growth.array[j] = value;
          growth.needsUpdate = true;
        }
      }
      if (
        chosen.length === g.last.length &&
        chosen.every((s, i) => s === g.last[i])
      )
        continue;
      g.buffer = g.last;
      g.last = chosen;
      for (let i = 0; i < mesh.count; i++) {
        mesh.instanceMatrix.array.set(chosen[i].transform, i * 16);
        mesh.instanceColor.array.set(chosen[i].tint, i * 3);
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
    if (canvas.dataset.moss !== String(count))
      canvas.dataset.moss = String(count);
  }
  return { set, select };
}
