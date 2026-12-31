import { plateIn, sunAim, sunReach } from "../land/plate.mjs";
import * as T from "three";

// The plate uses either one or four samples per pixel. Fully shaded
// samples must still encode >3/4, so resolving to RGBA8 preserves four
// disjoint coverage intervals. An untagged, fully covered sample is 255.
export const beamBand = { base: 197, span: 54 };
export const coverageGLSL = `
float plateCoverage(float a){
  return ceil(max(a-.006,0.)*4.)*.25;
}
`;
// In the dry pass keep the share of sunlight after the static shadow
// test. This avoids a second sun lookup per moving leaf.
export function cacheSunFraction(material, pass) {
  const modify = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "|direct-share";
  material.onBeforeCompile = function (shader, renderer) {
    modify.call(material, shader, renderer);
    shader.uniforms.cacheBeam = pass;
    shader.fragmentShader =
      `uniform bool cacheBeam;
      ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        #include <opaque_fragment>
        if(cacheBeam){
          const vec3 luma=vec3(.2126,.7152,.0722);
          float directAmount=dot(luma,reflectedLight.directDiffuse+reflectedLight.directSpecular);
          float sunPart=clamp(directAmount/max(.0001,dot(luma,outgoingLight)),.0,1.);
          gl_FragColor.a=(${beamBand.base}.+${beamBand.span}.*sunPart)/255.;
        }`,
      );
  };
  return material;
}

// The static light already pays for a depth buffer. Make it readable
// without a second draw. Keep the packed colour for slope-corrected PCF
// on buildings and terrain, where even a tiny bias detaches a railing.
export function solarDepth(light) {
  const { x, y } = light.shadow.mapSize;
  const depth = new T.DepthTexture(x, y, T.UnsignedIntType);
  depth.compareFunction = T.LessEqualCompare;
  depth.minFilter = depth.magFilter = T.LinearFilter;
  light.shadow.map = new T.WebGLRenderTarget(x, y, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthTexture: depth,
  });
  light.shadow.camera.updateProjectionMatrix();
  return { value: depth };
}

// Four bilinear visibility samples. The footprint remains close to
// the second moment of the 17 point-sampled taps on the moving leaves.
const sunlight = `
 vec2 arm=.584*shadowRadius/shadowMapSize;
 vec3 u=vec3(arm,0.), v=vec3(arm.x,-arm.y,0.);
 shadow=.25*(texture(solarDepth,shadowCoord.xyz+u)+
             texture(solarDepth,shadowCoord.xyz-u)+
             texture(solarDepth,shadowCoord.xyz+v)+
             texture(solarDepth,shadowCoord.xyz-v));
`;
function leafShadow() {
  const source = T.ShaderChunk.shadowmap_pars_fragment;
  const pos = source.indexOf("float getShadow(");
  const pcf = source.indexOf("#if defined( SHADOWMAP_TYPE_PCF )", pos);
  const start = source.indexOf("\n", pcf);
  const end = source.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", start);
  if (Math.min(pos, pcf, start, end) < 0)
    throw new Error(
      "Verificare il filtro del fogliame con questa versione di Three.",
    );
  return (
    "uniform highp sampler2DShadow solarDepth;\n" +
    source.slice(0, start) +
    sunlight +
    source.slice(end)
  );
}
export const solarShadow = leafShadow();

// Moving casters are a few batches. Project only these, independently of
// the expensive static shadow and terrain cache. Hardware comparison gives
// four small bilinear sets of samples in the receiving shader.
export const canopyShade = `
uniform highp sampler2DShadow crownDepth;
uniform mat4 crownMatrix;
uniform float canopyPower;
float underLeaves(vec3 site,float softness){
  vec3 t=(crownMatrix*vec4(site,1.)).xyz*.5+.5;
  if(any(lessThan(t,vec3(.001)))||any(greaterThan(t,vec3(.999))))return 0.;
  t.z-=.00052;
  vec2 a=(softness/1536.)*vec2(.65,.27);
  vec2 b=vec2(-a.y,a.x);
  return 1.-.25*(
    texture(crownDepth,t+vec3(a,0.))+
    texture(crownDepth,t-vec3(a,0.))+
    texture(crownDepth,t+vec3(b,0.))+
    texture(crownDepth,t-vec3(b,0.)));
}`;
export function canopyLight(renderer, un) {
  const n = 1536;
  const depth = new T.DepthTexture(n, n, T.UnsignedIntType);
  depth.minFilter = depth.magFilter = T.LinearFilter;
  depth.compareFunction = T.LessEqualCompare;
  const target = new T.WebGLRenderTarget(n, n, {
    format: T.RedFormat,
    depthTexture: depth,
  });
  // The receiving shader still declares a sampler2DShadow when the
  // forest is empty. WebGL checks its type even on an untaken branch.
  renderer.initRenderTarget(target);
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.5, 165);
  let laid;
  eye.layers.set(2);
  un.crownDepth = { value: depth };
  un.crownMatrix = { value: new T.Matrix4() };
  un.canopyPower = { value: 0 };
  return (scene, forest, active, refresh, shoots) => {
    un.canopyPower.value = active
      ? (1 - 0.78 * un.cloud.value) *
        (0.28 + 0.72 * un.day.value) *
        Math.min(1, un.beam.value)
      : 0;
    if (!refresh || !active) return;
    const p = plateIn(un);
    if (laid !== p) {
      laid = p;
      const r = sunReach(p) + 1;
      eye.left = eye.bottom = -(eye.right = eye.top = r);
      eye.far = 165 * Math.max(1, r / 46);
      eye.updateProjectionMatrix();
    }
    eye.position
      .copy(un.sun.value)
      .multiplyScalar(74 * Math.max(1, eye.right / 46));
    eye.position.y += sunAim(p);
    eye.lookAt(0, sunAim(p), 0);
    eye.updateMatrixWorld();
    un.crownMatrix.value.multiplyMatrices(
      eye.projectionMatrix,
      eye.matrixWorldInverse,
    );
    const shadows = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    for (const b of shoots) {
      b.userData.normalMaterial = b.material;
      b.material = b.customDepthMaterial;
    }
    for (const mesh of forest)
      if (mesh?.customDepthMaterial) {
        mesh.userData.normalMaterial = mesh.material;
        mesh.material = mesh.customDepthMaterial;
      }
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
    } finally {
      renderer.setRenderTarget(null);
      renderer.shadowMap.needsUpdate = shadows;
      for (const b of shoots) b.material = b.userData.normalMaterial;
      for (const mesh of forest)
        if (mesh?.customDepthMaterial)
          mesh.material = mesh.userData.normalMaterial;
    }
  };
}
