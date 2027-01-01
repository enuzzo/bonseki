import { onPlate } from "../land/plate.mjs";
// One homogeneous medium under a mean plane. A metre in the scene is a
// centimetre on the physical miniature; the ratio of indices is unitless.
export const waterIndex = 1.333;
export function apparentDepth(h, height, range, index = waterIndex) {
  if (height <= 0 || h <= 0) return h;
  const n2 = index * index;
  // At grazing incidence a fixed point iteration is slow. Newton starts
  // at the upper bound h/n and stays above the physical root.
  const k = (n2 - 1) * range * range;
  let d = h / index;
  for (let i = 0; i < 4; i++) {
    const a = height + d;
    const r = 1 / Math.sqrt(n2 * a * a + k);
    const v = h * r;
    d += (a * v - d) / (1 - v * k * r * r);
  }
  return d;
}

// Solve Snell's law per vertex of the cached dry pass. The mirror, shadow
// and inspection passes always use the physical mesh. The perimeter is
// eased into the side view, where the ray meets the vertical wall first.
export function throughWater(material, uniforms) {
  const modify = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "|through-water";
  material.onBeforeCompile = (shader, renderer) => {
    modify.call(material, shader, renderer);
    shader.uniforms.datum = uniforms.sea;
    shader.uniforms.coastal = uniforms.beach;
    shader.uniforms.waveScale = uniforms.amp;
    shader.uniforms.refractBed = uniforms.refractBed;
    shader.uniforms.openSide = uniforms.openSide;
    shader.vertexShader =
      "uniform float datum,refractBed,openSide,coastal,waveScale;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
      vec4 physical=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        physical=instanceMatrix*physical;
      #endif
      physical=modelMatrix*physical;
      // Do not lift the beach through a passing trough. Only the part
      // guaranteed to remain submerged is cached in apparent space.
      float basePlane=datum-.16*coastal*waveScale;
      float airHeight=cameraPosition.y-basePlane;
      float sub=basePlane-physical.y;
      if(refractBed>0. && sub>.0 && cameraPosition.y>datum){
        vec2 lateral=cameraPosition.xz-physical.xz;
        const float index2=${waterIndex * waterIndex};
        float k=dot(lateral,lateral)*(index2-1.);
        float d=sub/${waterIndex};
        for(int i=0;i<4;i++){
          float h=airHeight+d;
          float r=inversesqrt(index2*h*h+k);
          float v=sub*r;
          d+=(v*h-d)/max(.001,1.-v*k*r*r);
        }
        float edge=plateMargin(physical.xz);
        float w=smoothstep(.04,min(10.,.68+sub*1.14),edge)*refractBed;
        // Only the free surface lifts what lies below it. A ray that comes in
        // through the cut side of the plate goes straight on. Near the edge a
        // point can be seen both ways but is drawn once, so what stands there
        // stretches between the two: only places with schools ask for it.
        vec2 entry=mix(cameraPosition.xz,physical.xz,airHeight/(airHeight+sub));
        float steep=airHeight/max(.1,distance(cameraPosition.xz,physical.xz));
        float lifted=max(smoothstep(-.4,2.5,plateMargin(entry)),smoothstep(.27,.42,steep));
        w*=mix(1.,lifted,openSide);
        mvPosition+=viewMatrix[1]*((sub-d)*w);
        gl_Position=projectionMatrix*mvPosition;
      }`,
      );
    onPlate(shader, uniforms);
  };
}
