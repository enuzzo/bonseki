// Small lamps of a garden or a terrace: a spot at the foot of a shrub, a lantern,
// a fire. Each has a place in space, so its light falls off along a wall as well
// as along the ground. They cost nothing by day, when the loop is not entered.
import * as T from "three";
import { LAMP } from "../props/lamplight.mjs";
export const most = 48;

export function lampUniforms() {
  return {
    lampAt: { value: Array.from({ length: most }, () => new T.Vector4()) },
    lampHue: { value: Array.from({ length: most }, () => new T.Vector3()) },
    lampCount: { value: 0 },
    // 1 when some of them burn by day too.
    lampNight: { value: 0 },
    // The one lamp whose shadows are drawn, or -1.
    keyLamp: { value: -1 },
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

// A street lamp that is alone in the dark casts true shadows. By then the sun has
// gone and its shadow map is free: the lamp borrows it, looking straight down
// from under its hood, so that flat ground gets even detail from edge to edge.
const STREET = 14;
export function lampShadow(sun, un) {
  const open = sun.shadow.camera,
    hood = new T.PerspectiveCamera(150, 1, 0.5, 45),
    { radius, bias, normalBias } = sun.shadow;
  return (dark) => {
    const key = dark
      ? un.lampAt.value.findIndex(
          (l, i) => i < un.lampCount.value && l.w > STREET,
        )
      : -1;
    un.keyLamp.value = key;
    sun.shadow.camera = key < 0 ? open : hood;
    sun.shadow.radius = key < 0 ? radius : 1.4;
    sun.shadow.normalBias = key < 0 ? normalBias : 0.11;
    sun.shadow.bias = key < 0 ? bias : 4 * bias;
    if (key < 0) return false;
    const { x, y, z } = un.lampAt.value[key];
    sun.position.set(x, y, z);
    sun.target.position.set(x, y - 1, z);
    sun.target.updateMatrixWorld();
    return true;
  };
}
// Under its hood a street lamp throws its light down and a little sideways; what
// stands above it gets only what strays. `down` is the cosine from straight below.
export const hoodGLSL =
  "float hooded(float down){return mix(.035,1.,smoothstep(.06,.46,down));}\n";
const seen = T.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap.*: 1\.0);/,
  "sunSeen = $1;\ndirectLight.color *= sunSeen;",
);
if (!seen.includes("sunSeen"))
  throw new Error("Verificare le luci con questa versione di Three.");

// Wraps a lit material, as litPlane and throughWater do.
export function lampLit(material, un) {
  const amend = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "|lamps";
  material.onBeforeCompile = function (shader, renderer) {
    amend.call(material, shader, renderer);
    for (const k of ["lampAt", "lampHue", "lampCount", "lampNight", "keyLamp"])
      shader.uniforms[k] = un[k];
    shader.uniforms.lampDay = un.lampHour ?? un.day;
    shader.uniforms.lampRooms = un.litRooms;
    shader.fragmentShader =
      `uniform vec4 lampAt[${most}]; uniform vec3 lampHue[${most}]; uniform int lampCount,keyLamp; uniform float lampDay,lampRooms,lampNight; float sunSeen=1.;\n` +
      hoodGLSL +
      shader.fragmentShader
        .replace("#include <lights_fragment_begin>", seen)
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
        if(lampCount>0&&(lampDay<.98||lampNight>.5)){
          float dusk=lampRooms*(1.-smoothstep(.55,.98,lampDay));
          vec3 gathered=vec3(0.);
          for(int i=0;i<${most};i++){
            if(i>=lampCount)break;
            vec3 way=(viewMatrix*vec4(lampAt[i].xyz,1.)).xyz+vViewPosition;
            float far=dot(way,way),reach=lampAt[i].w;
            // A lamp in a lane lights its own wall, and the wall lights the others: what
            // comes back is soft, goes far and dies towards the roofs and the sea.
            if(reach>10.&&i!=keyLamp){
              float broad=1.-far/(reach*reach*6.);
              if(broad>0.){
                float below=dot(way,viewMatrix[1].xyz);
                gathered+=lampHue[i]*vec3(.85,1.06,1.5)*(.2*broad*broad*(.45+.55*max(0.,dot(normal,way*inversesqrt(far+1e-4))))*(1.-smoothstep(3.,8.,below))/(far*.16+9.)*dusk);
              }
            }
            if(far>reach*reach)continue;
            float fade=1.-far/(reach*reach);
            // Small shades, not points: what faces a little away is lit too.
            float facing=max(0.,.78*dot(normal,way*inversesqrt(far+1e-4))+.22);
            // Shadows beside a lamp are never black: snow and walls return some light.
            if(i==keyLamp)facing*=hooded(dot(way,viewMatrix[1].xyz)*inversesqrt(far+1e-4))*mix(.03,1.,sunSeen);
            gathered+=lampHue[i]*(facing*fade*fade/(far+.09)*(reach<0.?1.:dusk));
          }
          reflectedLight.directDiffuse+=diffuseColor.rgb*gathered;
        }`,
        );
  };
  return material;
}
