import { MeshStandardMaterial, DoubleSide } from "three";
import { tactile } from "../render/material";

// The same polar coordinates run around all the instances. A unit pair
// keeps the last facet continuous with the first. Distances along the
// stem come from its actual scale, independently of camera and world y.
export function palmSurface(u) {
  const mat = new MeshStandardMaterial({
    roughness: 0.87,
    side: DoubleSide,
    vertexColors: true,
  });
  mat.customProgramCacheKey = () => "cocos-fibre-1";
  mat.onBeforeCompile = (s) => {
    for (const k of ["slopes", "grainPower", "rain"]) s.uniforms[k] = u[k];
    const varyings = `varying vec4 stemSkin;
      varying vec3 stemSeed;
    `;
    s.vertexShader =
      `attribute vec3 palmSurface;
    ` +
      varyings +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vec3 origin=instanceMatrix[3].xyz;
      float lengthM=length(instanceMatrix[1].xyz);
      stemSkin=vec4(palmSurface.xy,palmSurface.z*lengthM,palmSurface.z);
      stemSeed=fract(vec3(origin.xz*.287 + origin.zx*.941,dot(origin.xz,vec2(4.151,.371))));
    `,
      );
    s.fragmentShader =
      tactile +
      varyings +
      `
      uniform highp sampler3D slopes;
      uniform float rain;
      float crackKey(float u) {
        float a=fract(mod(u,29.)*.1031+stemSeed.y);
        a*=a+23.47;
        return fract((a+a)*a);
      }
    ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      vec2 n=normalize(stemSkin.xy);
      float y=stemSkin.z;
      vec3 origin=vec3(n.x,y,n.y);
      // Anisotropic noise preserves short vertical bundles through a strip
      // of paler epidermis. Filter before sampling the shadow of each cut.
      float footprint=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
      vec4 chips=texture(slopes,stemSeed+origin*vec3(.27,.61,.27));
      vec4 fibre=texture(slopes,stemSeed+origin*vec3(.83,.78,.83));
      vec4 fleck=texture(slopes,stemSeed+origin*vec3(1.39,3.54,1.39));
      float reliefMask=1.-smoothstep(.007,.039,footprint);
      float age=1.-smoothstep(.0,.37,stemSkin.w);
      float height=y*(8.1+3.4*stemSeed.z);
      float roll=height*(.61+.23*stemSeed.x)+17.5*stemSeed.y;
      float tier=height+.5*sin(height*.53+stemSeed.x*6.28)
          +.36*dot(n,vec2(cos(roll),sin(roll)))
          +.71*(chips.a-.5)+.367*(fibre.a-.5)+.333*(fleck.r-.5);
      float pitch=fract(tier);
      float scarSize=.063+min(.3,footprint*4.2);
      float scar=1.-smoothstep(.012,scarSize+.047,min(pitch,1.-pitch));
      float rim=1.-smoothstep(.0,scarSize+.076,abs(pitch-.14));
      float resolved=1.-smoothstep(.019,.087,footprint);
      float band=cos(6.283185*(tier-.30));
      // Long fissures bend around the lip of consecutive scars. Periodic
      // cell hashing, without differentiating across the atan discontinuity.
      float meridian=atan(n.y,n.x)*4.61549335+14.5;
      float flow=meridian+.55*(chips.g-.5)+.47*(fibre.a-.5)+.21*(fleck.b-.5)+.053*band;
      float id=floor(flow);
      float split=crackKey(id);
      float gap=abs(fract(flow)-(.18+.64*split));
      float gash=(1.-smoothstep(.006,.041+footprint*9.,gap))*
        smoothstep(.43,.71, .58*chips.a+.44*fibre.b+.19*split)*reliefMask;
      float lip=clamp(.24+.54*chips.r+.33*fleck.a+.24*fibre.g,.24,1.1);
      float dry=.42+.56*fibre.a+.33*chips.a+.076*(split-.5)*resolved;
      vec3 epidermis=mix(diffuseColor.rgb,vec3(.4,.287,.178),.28+stemSeed.x*.18);
      epidermis*=mix(vec3(1.),vec3(.74,.67,.59),age*.7);
      vec4 grain=texture(slopes,stemSeed+origin*vec3(2.71,4.62,2.71));
      float pallor=smoothstep(.64,.85,.66*grain.a+.51*fibre.a+.19*chips.a);
      epidermis=mix(epidermis,vec3(.72,.621,.471),.51*pallor);
      float shade=(.46+.47*fibre.a+1.1*(fleck.a-.5)+.89*(grain.g-.5)+.54*chips.a);
      shade*=1.+resolved*(.13*band+.319*rim-.51*scar)*lip;
      float inner=smoothstep(.189,.36,y+.067*(chips.a-.5)+.058*(fibre.r-.5));
      float bloom=smoothstep(.44,.82,.62*grain.r+.49*fleck.g+.18*fibre.g);
      float old=smoothstep(.37,.79,.69*fibre.a+.31*chips.g+.22*fleck.b);
      epidermis=mix(epidermis,vec3(.75,.61,.49)*old, .41*bloom);
      diffuseColor.rgb=epidermis*dry*max(.1,shade)*(1.-.83*gash)*(.34+.66*inner)*(1.-.29*rain);
      float rindHeight=.0087*chips.a + .0069*fibre.a+.0088*fleck.a+.0046*grain.g
          +resolved*(.0019*rim-.0029*scar+.0016*band)-.0054*gash;
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      normal=tactileNormal(-vViewPosition,normal,rindHeight,.82);
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor, .41+.18*chips.a, rain);
    `,
        );
  };
  return mat;
}
