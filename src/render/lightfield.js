import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";
import { canopyShade } from "./canopyLight.js";
import { waterIndex } from "../water/refraction.mjs";
import { span, planes, limit, projectionGain } from "./lightfield.mjs";

// A periodic 12 m tile of rays. Two receiving depths share the same slopes
// as the visible surface. Subtract the translation of the average ray so a
// low sun doesn't exhaust the border. Restore it for the actual receiver.
const beamVertex = `
  uniform sampler2D s2;
  uniform vec3 sun;
  uniform float power;
  varying vec2 origin;
  varying vec2 bands;
  void main() {
    vec2 p=position.xy;
    vec2 gradient=textureLod(s2,p,0.).xy*power;
    vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
    vec3 ray=refract(-sun,n,1./${waterIndex});
    vec2 tilt=ray.xz/max(.01,-ray.y)+sun.xz*inversesqrt(${waterIndex * waterIndex - 1}+sun.y*sun.y);
    float deep=float(gl_InstanceID);
    float distance=mix(${planes[0]},${planes[1]},deep);
    vec2 miss=clamp(tilt*distance,vec2(-.73),vec2(.73));
    vec2 target=p+miss/${span}.;
    origin=p*dimensions;
    bands=vec2(1.-deep,deep);
    gl_Position=vec4(target*2.-1.,0.,1.);
  }
`;
const beamFragment = `
  varying vec2 origin;
  varying vec2 bands;
  void main(){
    // Inverse area of a projected triangle, in light-map pixels.
    // Keep the determinant, even when the two gradients are oblique.
    vec2 x=dFdx(origin),y=dFdy(origin);
    float ratio=abs(x.x*y.y-x.y*y.x);
    gl_FragColor=vec4(bands*min(1.,ratio/${limit}.),.0,.0);
  }
`;
const cardVertex = `
  varying vec2 p;
  void main(){
    p=position.xy;
    gl_Position=vec4(p,.0,1.);
  }
`;
const maskFragment = `${plateGLSL}
  uniform highp sampler2DShadow solarDepth;
  uniform mat4 worldToSun;
  uniform float sea;
  varying vec2 p;
  ${canopyShade}
  void main(){
    vec3 site=vec3(p.x*plateSpan.x,sea+.033,p.y*plateSpan.y);
    vec3 uv=(worldToSun*vec4(site,1.)).xyz;
    float sky=texture(solarDepth,uv);
    if(canopyPower>0.)sky*=1.-underLeaves(site,1.05);
    gl_FragColor=vec4(0.,0.,0.,sky);
  }
`;
function lightSheet(resolution) {
  // 8 extra rows on each side supply the rays entering from adjacent tiles.
  const grid = 128;
  const pad = 8;
  const size = grid + pad * 2;
  const beamGrid = new T.InstancedBufferGeometry();
  const mesh = new T.PlaneGeometry(size / grid, size / grid, size, size);
  mesh.translate(0.5 + 0.5 / grid, 0.5 + 0.5 / grid, 0);
  beamGrid.setIndex(mesh.index);
  beamGrid.setAttribute("position", mesh.attributes.position);
  beamGrid.instanceCount = 2;
  const ray = new T.Mesh(
    beamGrid,
    new T.ShaderMaterial({
      uniforms: {
        s2: { value: null },
        power: { value: 0 },
        sun: { value: null },
      },
      vertexShader: `const float dimensions=${resolution}.;\n` + beamVertex,
      fragmentShader: beamFragment,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendEquation: T.AddEquation,
    }),
  );
  ray.material.forceSinglePass = true;
  ray.frustumCulled = false;
  return ray;
}

export function projectLight(un, sun) {
  const resolution = 384;
  const camera = new T.Camera();
  const scene = new T.Scene();
  const rays = lightSheet(resolution);
  const u = rays.material.uniforms;
  const mask = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...un, worldToSun: { value: sun.shadow.matrix } },
      vertexShader: cardVertex,
      fragmentShader: maskFragment,
      depthWrite: false,
      depthTest: false,
      blending: T.NoBlending,
    }),
  );
  mask.frustumCulled = false;
  scene.add(mask, rays);
  const map = new T.WebGLRenderTarget(resolution, resolution, {
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
  });
  return function project(renderer) {
    rays.visible = un.river.value < 0.5;
    u.s2.value = un.s2.value;
    u.sun.value = un.sun.value;
    u.power.value = projectionGain(un.amp.value, un.lake.value);
    const old = renderer.getRenderTarget();
    const shadows = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    try {
      renderer.setRenderTarget(map);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.needsUpdate = shadows;
    }
    return map.texture;
  };
}
