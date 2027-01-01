// What the snow on the roofs (roof-snow.mjs) is made of.
import * as T from "three";
import { skin } from "../render/surfaces.js";

export function blanketMaterial(un) {
  const mat = new T.MeshStandardMaterial({ color: 0xe9f1fb, roughness: 0.93 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.snow = un.snow;
    shader.uniforms.patina = un.noiseMap;
    shader.uniforms.skins = un.skins ?? { value: null };
    shader.uniforms.skinned = un.skinned ?? { value: 0 };
    shader.vertexShader =
      "attribute float winterLift; uniform float snow; varying vec3 sheetP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.y-=winterLift*(1.-smoothstep(.085,1.,snow));
        sheetP=transformed;`,
      );
    shader.fragmentShader =
      skin +
      "varying vec3 sheetP; uniform sampler2D patina; float sheetRelief;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec2 face=sheetP.xz+sheetP.y*vec2(.51,-.85);
        float salt=texture2D(patina,face*.153).g-.5;
        float lump=texture2D(patina,face*.014).r-.5;
        vec3 sheetN=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
        vec4 fallen=skinRound(sheetP,sheetN,36);
        sheetRelief=.28*fallen.a;
        diffuseColor.rgb*=(1.+.13*salt+.15*lump)*mix(vec3(1.),fallen.rgb,.5);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
        normal=bumped(-vViewPosition,normal,vec2(dFdx(sheetRelief),dFdy(sheetRelief)));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `// Soft shoulder for snow lit by both sun and sky.
        vec3 peak=max(outgoingLight-.54,vec3(0.));
        outgoingLight=min(outgoingLight,vec3(.54))+.46*peak/(.46+peak);
        #include <opaque_fragment>`,
        );
  };
  return mat;
}
