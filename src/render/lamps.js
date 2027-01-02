// Small lamps of a garden or a terrace: a spot at the foot of a shrub, a lantern,
// a fire. Each has a place in space, so its light falls off along a wall as well
// as along the ground. They cost nothing by day, when the loop is not entered.
import * as T from "three";
import { LAMP } from "../props/lamplight.mjs";
export const most = 40;

export function lampUniforms() {
  return {
    lampAt: { value: Array.from({ length: most }, () => new T.Vector4()) },
    lampHue: { value: Array.from({ length: most }, () => new T.Vector3()) },
    lampCount: { value: 0 },
    // 1 when some of them burn by day too.
    lampNight: { value: 0 },
  };
}

export function setLamps(un, rows) {
  const n = Math.min(most, (rows?.length ?? 0) / LAMP);
  for (let i = 0; i < n; i++) {
    const [x, y, z, reach, r, g, b] = rows.subarray(i * LAMP, (i + 1) * LAMP);
    un.lampAt.value[i].set(x, y, z, reach);
    un.lampHue.value[i].set(r, g, b);
  }
  un.lampCount.value = n;
  un.lampNight.value = Number(un.lampAt.value.slice(0, n).some((v) => v.w < 0));
  return n;
}

// Wraps a lit material, as litPlane and throughWater do.
export function lampLit(material, un) {
  const amend = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "|lamps";
  material.onBeforeCompile = function (shader, renderer) {
    amend.call(material, shader, renderer);
    for (const k of ["lampAt", "lampHue", "lampCount", "lampNight"])
      shader.uniforms[k] = un[k];
    shader.uniforms.lampDay = un.lampHour ?? un.day;
    shader.uniforms.lampRooms = un.litRooms;
    shader.fragmentShader =
      `uniform vec4 lampAt[${most}]; uniform vec3 lampHue[${most}]; uniform int lampCount; uniform float lampDay,lampRooms,lampNight;\n` +
      shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        if(lampCount>0&&(lampDay<.98||lampNight>.5)){
          float dusk=lampRooms*(1.-smoothstep(.55,.98,lampDay));
          vec3 gathered=vec3(0.);
          for(int i=0;i<${most};i++){
            if(i>=lampCount)break;
            vec3 way=(viewMatrix*vec4(lampAt[i].xyz,1.)).xyz+vViewPosition;
            float far=dot(way,way),reach=lampAt[i].w;
            if(far>reach*reach)continue;
            float fade=1.-far/(reach*reach);
            // Small shades, not points: what faces a little away is lit too.
            float facing=max(0.,.78*dot(normal,way*inversesqrt(far+1e-4))+.22);
            gathered+=lampHue[i]*(facing*fade*fade/(far+.09)*(reach<0.?1.:dusk));
          }
          reflectedLight.directDiffuse+=diffuseColor.rgb*gathered;
        }`,
      );
  };
  return material;
}
