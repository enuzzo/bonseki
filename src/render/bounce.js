// What the light does after its first landing.
//
// A block of air over the plate holds a grid of points. From each one, rays
// leave in every direction over the relief seen from the zenith. A ray that
// escapes brings the sky; one that ends on something brings the colour of that
// thing, if the sun reaches it. The sun's own view of the set, in colour, says
// how bright every sunlit face is. So a red wall warms the paving at its foot
// and the end of a narrow street gets dark, from one and the same question.
//
// The grid is filled over a few frames whenever the set or the sun changes, and
// kept. Turning the camera costs only the reading.
import * as T from "three";
import { plateGLSL, plateIn, skies } from "../land/plate.mjs";

const LAYERS = 16,
  ACROSS = 4,
  TURNS = 8;
const flat = `void main(){gl_Position=vec4(position.xy,0.,1.);}`;
// Low layers are closer together: that is where the streets are.
const grid = `
uniform vec3 probeCells; // across, along, metres per cell
uniform vec2 probeRise; // the lowest layer, and how far up the last one is
float riseOf(float k){return probeRise.x+probeRise.y*pow((k+.5)/${LAYERS}.,1.45);}
float layerAt(float y){
  return pow(clamp((y-probeRise.x)/probeRise.y,0.,1.),1./1.45)*${LAYERS}.-.5;
}
`;
const cast = `
${plateGLSL}
${grid}
uniform sampler2D snowMap,sunFilm;
uniform highp sampler2DShadow solarDepth;
uniform mat4 solarMatrix;
uniform vec3 skyDome;
layout(location=1) out vec4 warmth;
layout(location=2) out vec4 leaning;
const int RAYS=56,STEPS=17;
vec3 landed(vec3 p,vec3 before,float stride){
  vec4 q=solarMatrix*vec4(mix(before,p,.35),1.);
  vec3 t=q.xyz/q.w;
  // In the shade a surface still returns some of the sky.
  vec3 dim=skyDome*.045;
  if(any(lessThan(t,vec3(.002)))||any(greaterThan(t,vec3(.998))))return dim;
  float open=texture(solarDepth,vec3(t.xy,t.z-.0012));
  vec3 bright=textureLod(sunFilm,t.xy,clamp(log2(stride*6.),1.,4.)).rgb;
  return dim+open*min(bright,vec3(4.));
}
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy),n=ivec2(probeCells.xy);
  ivec2 tile=at/n;
  vec2 cell=vec2(at-tile*n)+.5;
  float k=float(tile.x+tile.y*${ACROSS});
  // The survey from above looks at the plate with z turned over.
  vec3 p=vec3((cell/probeCells.xy-.5)/plateSpan.zw,0.).xzy;
  p.y=riseOf(k);
  float ground=roofAt(snowMap,plateUV(vec2(p.x,-p.z)));
  // A point inside the hill or a house knows nothing.
  float valid=step(ground,p.y+.02);
  vec4 open=vec4(0.);
  vec3 sum=vec3(0.),lean=vec3(0.);
  float edge=max(plateSpan.x,plateSpan.y),top=probeRise.x+probeRise.y*1.3;
  float first=.45*probeCells.z;
  float grow=pow(min(70.,1.1*edge)/first,1./float(STEPS));
  if(valid>0.)for(int i=0;i<RAYS;i++){
    float u=(float(i)+.5)/float(RAYS),a=float(i)*2.39996323;
    float y=1.-2.*u,r=sqrt(max(0.,1.-y*y));
    vec3 d=vec3(cos(a)*r,y,sin(a)*r);
    float t=0.,next=first;
    vec3 before=p;
    float free=1.;
    for(int j=0;j<STEPS;j++){
      t=next;
      vec3 q=p+d*t;
      vec2 uv=plateUV(vec2(q.x,-q.z));
      if(q.y>top||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
      if(roofAt(snowMap,uv)>q.y){
        vec3 light=landed(q,before,t*(1.-1./grow));
        sum+=light;
        lean+=d*dot(light,vec3(.3,.5,.2));
        free=0.;
        break;
      }
      before=q;
      next=t*grow;
    }
    open+=free*vec4(d,1.);
  }
  open/=float(RAYS);
  sum/=float(RAYS);
  lean/=float(RAYS);
  gl_FragColor=vec4(open.xyz*2.,open.w);
  warmth=vec4(sum,valid);
  leaning=vec4(2.*lean/max(.0001,dot(sum,vec3(.3,.5,.2))),1.);
}`;

// Reads the grid for a surface. Points that fell inside something are left
// out, and where none is left the light stays as it was: the engine knows
// nothing of what is under a bridge.
export const bounced = `
${grid}
uniform highp sampler2D probeOpen,probeWarm,probeLean;
uniform float probePower;
// Share of its half of the sky, light from things nearby, and confidence.
float lightAround(vec3 p,vec3 n,out float sky,out vec3 near){
  p+=n*.55*probeCells.z;
  vec2 at=clamp((p.xz*plateSpan.zw+.5)*probeCells.xy-.5,vec2(0.),probeCells.xy-1.001);
  float up=clamp(layerAt(p.y),0.,${LAYERS}.-1.001);
  ivec3 i=ivec3(at,up);
  vec3 f=vec3(at,up)-vec3(i);
  ivec2 size=ivec2(probeCells.xy);
  vec4 open=vec4(0.);
  vec3 warm=vec3(0.),lean=vec3(0.);
  float total=0.;
  for(int c=0;c<8;c++){
    ivec3 o=ivec3(c&1,(c>>1)&1,c>>2);
    ivec3 q=i+o;
    ivec2 at=min(q.xy,size-1)+size*ivec2(q.z%${ACROSS},q.z/${ACROSS});
    vec4 w=texelFetch(probeWarm,at,0);
    vec3 s=mix(1.-f,f,vec3(o));
    float weight=s.x*s.y*s.z*w.a;
    open+=weight*texelFetch(probeOpen,at,0);
    warm+=weight*w.rgb;
    lean+=weight*texelFetch(probeLean,at,0).xyz;
    total+=weight;
  }
  float known=1./max(total,.0001);
  sky=clamp((open.w+dot(open.xyz,n))*known,0.,1.);
  near=max(vec3(0.),warm*known*max(0.,1.+dot(lean*known,n)));
  return smoothstep(.04,.3,total)*probePower;
}
`;

export function bounce(renderer, scene, un, sun) {
  let film, probes, laid;
  let turn = TURNS;
  un.probeCells = { value: new T.Vector3(1, 1, 1) };
  un.probeRise = { value: new T.Vector2(0, 24) };
  un.probeOpen = { value: null };
  un.probeWarm = { value: null };
  un.probeLean = { value: null };
  un.probePower = { value: 0 };
  un.skyDome = { value: new T.Vector3() };
  un.sunFilm = { value: null };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: un,
      vertexShader: flat,
      fragmentShader: cast,
    }),
  );
  quad.frustumCulled = false;
  const view = new T.Camera();
  function lay(p) {
    laid = p;
    // About six thousand columns, however long the plate is.
    const side = Math.sqrt((p.width * p.length) / 6000);
    const nx = Math.max(12, Math.round(p.width / side)),
      nz = Math.max(12, Math.round(p.length / side));
    un.probeCells.value.set(nx, nz, side);
    probes?.dispose();
    probes = new T.WebGLRenderTarget(nx * ACROSS, (nz * LAYERS) / ACROSS, {
      count: 3,
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
    [un.probeOpen.value, un.probeWarm.value, un.probeLean.value] =
      probes.textures;
  }
  function photographFromSun() {
    film ??= new T.WebGLRenderTarget(768, 768, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    const eye = sun.shadow.camera,
      layers = eye.layers.mask;
    eye.layers.set(0);
    renderer.setRenderTarget(film);
    try {
      renderer.render(scene, eye);
    } finally {
      eye.layers.mask = layers;
    }
    un.sunFilm.value = film.texture;
  }
  // True while there is something new to show.
  return {
    // After the main view of the set, which has just drawn the shadows.
    refresh(changed, level) {
      const p = plateIn(un);
      if (laid !== p) {
        lay(p);
        changed = true;
      }
      if (changed && un.snowMap.value) {
        un.probeRise.value.set(
          // Under deep snow the lowest points would be buried, and blind.
          un.snowTop?.value ?? level - 0.6,
          p.air > skies[0] ? p.air - 6 : 0.38 * p.air + 8,
        );
        photographFromSun();
        turn = 0;
      }
      if (turn >= TURNS) return false;
      // A strip at a time: nobody waits for the whole block.
      const { width, height } = probes,
        from = Math.floor((height * turn) / TURNS),
        to = Math.floor((height * ++turn) / TURNS);
      probes.scissorTest = true;
      probes.scissor.set(0, from, width, to - from);
      probes.viewport.set(0, 0, width, height);
      const auto = renderer.autoClear,
        old = renderer.getRenderTarget();
      renderer.autoClear = false;
      renderer.setRenderTarget(probes);
      renderer.render(quad, view);
      renderer.setRenderTarget(old);
      renderer.autoClear = auto;
      if (turn === TURNS) un.probePower.value = 1;
      return turn === TURNS;
    },
    stale: () => turn < TURNS,
  };
}
