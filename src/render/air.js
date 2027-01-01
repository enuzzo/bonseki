// The air over the plate, between the lens and the things.
//
// A ray crosses the box of air above the plate and asks at every step whether
// the sun gets there, in the same maps that shade the ground. Beams between two
// houses, the shade a tower casts through the haze and the paler distance all
// come out of that one question. Then what a real lens adds: the light that
// strays in the glass around a bright window, and motes that catch the sun.
import * as T from "three";
import { plateGLSL } from "../land/plate.mjs";
import { canopyShade } from "./canopyLight.js";
import { behind } from "./backdrop.js";

const { exp } = Math;

const flat = `void main(){gl_Position=vec4(position.xy,0.,1.);}`;

const world = `
uniform highp sampler2D distances;
uniform mat4 clipToWorld;
uniform vec4 lensRange;
vec3 placeOf(vec2 uv,float d){
  vec4 p=clipToWorld*vec4(vec3(uv,d)*2.-1.,1.);
  return p.xyz/p.w;
}
float metres(float d){return lensRange.w/(lensRange.y-lensRange.z*d);}
`;
const sunThrough = `
uniform highp sampler2DShadow solarDepth;
uniform mat4 solarMatrix;
${canopyShade}
float sunAt(vec3 p){
  vec4 q=solarMatrix*vec4(p,1.);
  vec3 t=q.xyz/q.w;
  if(any(lessThan(t,vec3(0.)))||any(greaterThan(t,vec3(1.))))return 1.;
  float open=texture(solarDepth,vec3(t.xy,t.z-.0006));
  return canopyPower>0.?open*(1.-canopyPower*underLeaves(p,2.)):open;
}`;

const march = `
${world}
${plateGLSL}
${sunThrough}
uniform vec3 eyeAt,sun,keyLight,fillLight;
uniform vec4 airShape; // extinction per metre, scale height, floor, ceiling
uniform float time;
uniform vec2 breeze,size;
float grain(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 n=i.x+i.y*57.+113.*i.z+vec4(0.,57.,113.,170.);
  vec4 a=fract(sin(n)*43758.5453),b=fract(sin(n+1.)*43758.5453);
  vec4 x=mix(a,b,f.x);
  vec2 y=mix(x.xz,x.yw,f.y);
  return mix(y.x,y.y,f.z);
}
float thick(vec3 p){
  // It thins out towards the cut faces: a box of fog would show its corners.
  vec2 rim=(plateSpan.xy-abs(p.xz))/plateSpan.xy;
  float inside=smoothstep(0.,.35,rim.x)*smoothstep(0.,.35,rim.y);
  float up=exp(-max(0.,p.y-airShape.z)/airShape.y);
  vec3 q=p/airShape.y;
  q.xz-=breeze*time*.004;
  return inside*up*(.55+.9*grain(q*2.3+vec3(0.,time*.006,0.)));
}
float lobe(float c,float g){
  float k=1.+g*g-2.*g*c;
  return (1.-g*g)/(12.566*k*sqrt(k));
}
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  float d=texture2D(distances,uv).r;
  vec3 end=placeOf(uv,min(d,.99999));
  vec3 way=end-eyeAt;
  float reach=length(way);
  way/=reach;
  if(d>=.99999)reach=1e5;
  vec3 low=vec3(-plateSpan.x,airShape.z-6.,-plateSpan.y);
  vec3 high=vec3(plateSpan.x,airShape.w,plateSpan.y);
  vec3 inv=1./(way+vec3(1e-6));
  vec3 a=(low-eyeAt)*inv,b=(high-eyeAt)*inv;
  vec3 n=min(a,b),f=max(a,b);
  float from=max(0.,max(n.x,max(n.y,n.z))),to=min(reach,min(f.x,min(f.y,f.z)));
  gl_FragColor=vec4(0.,0.,0.,1.);
  if(to<=from)return;
  const int steps=20;
  float stride=(to-from)/float(steps);
  float at=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float towards=dot(way,sun);
  float phase=.72*lobe(towards,.68)+.28*lobe(towards,-.18);
  vec3 gathered=vec3(0.);
  float clear=1.;
  for(int i=0;i<steps;i++){
    vec3 p=eyeAt+way*(from+(float(i)+at)*stride);
    float left=exp(-airShape.x*thick(p)*stride);
    vec3 light=keyLight*phase*sunAt(p)+fillLight;
    gathered+=clear*(1.-left)*light;
    clear*=left;
  }
  gl_FragColor=vec4(gathered,clear);
}`;

// Back to full size. The air of a neighbour counts only if it ends at about
// the same distance, so a roof does not carry a halo of the street behind it.
const breathe = `
${world}
${behind}
uniform vec3 eyeAt;
uniform sampler2D film,haze;
uniform vec2 res,size;
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec4 c=texture2D(film,uv);
  if(!(c.r<64.&&c.g<64.&&c.b<64.&&c.r>=0.&&c.g>=0.&&c.b>=0.))c=texture2D(film,uv+vec2(2.5/res.x,0.));
  c=clamp(c,0.,24.);
  if(staged>.5&&c.a<.999)
    c=vec4(c.rgb+(1.-c.a)*backdrop(normalize(placeOf(uv,.9)-eyeAt),0.),1.);
  float z=metres(texture2D(distances,uv).r);
  vec4 sum=vec4(0.);
  float total=0.;
  for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
    vec2 tap=(floor(uv*size-.5)+vec2(float(i),float(j))+.5)/size;
    float t=metres(texture2D(distances,tap).r);
    float w=1./(.02+abs(t-z)/z);
    sum+=w*texture2D(haze,tap);
    total+=w;
  }
  sum/=total;
  gl_FragColor=vec4(c.rgb*sum.a+sum.rgb,1.-(1.-c.a)*sum.a);
}`;

const shrink = `
uniform sampler2D from;
uniform float tame;
uniform vec2 size;
void main(){
  vec2 uv=gl_FragCoord.xy/size,h=.5/size;
  vec4 c=vec4(0.);
  for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
    vec4 t=texture2D(from,uv+h*vec2(float(i),float(j)));
    // One burning pixel must not flicker through the whole chain. Once is
    // enough: weighed at every level, a small lamp would never glow.
    c+=t/(1.+tame*max(t.r,max(t.g,t.b)));
  }
  c*=.25;
  gl_FragColor=c/max(.2,1.-tame*max(c.r,max(c.g,c.b)));
}`;
const grow = `
uniform sampler2D from,under;
uniform vec2 size;
uniform float share;
void main(){
  vec2 uv=gl_FragCoord.xy/size,h=1./size;
  vec4 c=.25*texture2D(from,uv);
  c+=.125*(texture2D(from,uv+vec2(h.x,0.))+texture2D(from,uv-vec2(h.x,0.))+
           texture2D(from,uv+vec2(0.,h.y))+texture2D(from,uv-vec2(0.,h.y)));
  c+=.0625*(texture2D(from,uv+h)+texture2D(from,uv-h)+
            texture2D(from,uv+vec2(h.x,-h.y))+texture2D(from,uv+vec2(-h.x,h.y)));
  gl_FragColor=mix(texture2D(under,uv),c,share);
}`;

// The meter of the camera. It reads the set and hardly the background, in
// stops, and follows a change of light as an eye does.
const measure = `
uniform sampler2D from,before;
uniform highp sampler2D distances;
uniform float follow;
void main(){
  float sum=0.,total=0.;
  for(int j=0;j<9;j++)for(int i=0;i<12;i++){
    vec2 uv=(vec2(float(i),float(j))+.5)/vec2(12.,9.);
    vec3 c=texture2D(from,uv).rgb;
    vec2 off=uv-.5;
    float w=exp(-3.5*dot(off,off))*(texture2D(distances,uv).r<.99999?1.:.12);
    sum+=w*log2(dot(c,vec3(.2126,.7152,.0722))+.002);
    total+=w;
  }
  float now=sum/total,old=texture2D(before,vec2(.5)).r;
  gl_FragColor=vec4(follow>=1.?now:mix(old,now,follow),0.,0.,1.);
}`;

const moteVertex = `
${plateGLSL}
${sunThrough}
uniform vec3 eyeAt,sun,keyLight,heart;
uniform vec4 airShape,plane,optic;
uniform sampler2D focusing;
uniform vec2 res,breeze;
uniform float time,span;
uniform highp sampler2D distances;
uniform vec4 lensRange;
attribute float key;
varying float glow;
varying vec3 tint;
varying float rim;
void main(){
  // A cloud of motes around what the lens looks at, always the same number.
  vec3 k=fract(key*vec3(1.,57.31,911.7));
  float slow=time*.012;
  vec3 p=k*span+vec3(breeze.x,-.25,breeze.y)*slow*(.6+k.y);
  p+=.05*span*vec3(sin(slow*5.+k.x*40.),sin(slow*4.+k.z*37.),cos(slow*4.6+k.y*51.));
  p=mod(p-heart+.5*span,vec3(span))+heart-.5*span;
  vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_Position=clip;
  float z=clip.w;
  // Defocus of the thin lens at this depth: few motes are ever sharp.
  vec4 ring=texture2D(focusing,vec2(.5));
  float at=ring.x+ring.y;
  float blur=optic.x/(1.-optic.y*min(at+.5*optic.z,1./max(plane.x,1.04*optic.y)));
  blur*=abs(1./z-at-optic.z*(clip.y/z*.5+.5));
  float disc=max(1.1,min(blur,plane.z));
  gl_PointSize=2.*disc+1.;
  rim=disc;
  vec3 way=normalize(p-eyeAt);
  float c=dot(way,sun);
  float g=.7,q=1.+g*g-2.*g*c;
  float phase=(1.-g*g)/(q*sqrt(q));
  float edge=step(abs(p.x),plateSpan.x)*step(abs(p.z),plateSpan.y)*step(airShape.z,p.y);
  float far=smoothstep(.5,.3,length(p-heart)/span);
  float lit=edge*far*sunAt(p);
  float deep=textureLod(distances,clip.xy/clip.w*.5+.5,0.).r;
  lit*=step(z,lensRange.w/(lensRange.y-lensRange.z*deep));
  tint=keyLight/max(.001,max(keyLight.r,max(keyLight.g,keyLight.b)));
  glow=lit*min(1.,phase*.55)*(.35+.65*k.z)/pow(disc,1.25)*min(1.,max(keyLight.r,keyLight.g)*.3);
  if(glow<.004)gl_Position=vec4(2.,2.,2.,1.);
}`;
const moteFragment = `
uniform float dust;
varying float glow;
varying vec3 tint;
varying float rim;
void main(){
  float r=length(gl_PointCoord-.5)*(2.*rim+1.);
  float disc=1.-smoothstep(rim-.6,rim+.6,r);
  float v=disc*glow*dust;
  gl_FragColor=vec4(tint*v,v);
}`;

export function air(renderer, un, shared) {
  const half = () =>
    new T.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      type: T.HalfFloatType,
    });
  const haze = half(),
    aired = half();
  const down = Array.from({ length: 6 }, half),
    up = Array.from({ length: 5 }, half);
  const uniforms = {
    ...shared,
    plateSpan: un.plateSpan,
    plateGrid: un.plateGrid,
    plateSky: un.plateSky,
    solarDepth: un.solarDepth,
    solarMatrix: un.solarMatrix,
    crownDepth: un.crownDepth,
    crownMatrix: un.crownMatrix,
    canopyPower: un.canopyPower,
    keyLight: un.keyLight,
    fillLight: un.fillLight,
    airShape: un.airShape,
    breeze: un.breeze,
    time: un.time,
    sun: un.sun,
    eyeAt: { value: new T.Vector3() },
    heart: { value: new T.Vector3() },
    span: { value: 1 },
    dust: { value: 0 },
    film: { value: null },
    haze: { value: haze.texture },
    from: { value: null },
    under: { value: null },
    size: { value: new T.Vector2() },
    share: { value: 0.6 },
    tame: { value: 0 },
    before: { value: null },
    follow: { value: 1 },
  };
  const camera = new T.Camera(),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const pass = (fragmentShader) =>
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: flat,
      fragmentShader,
    });
  const marching = pass(march),
    breathing = pass(breathe),
    shrinking = pass(shrink),
    growing = pass(grow),
    measuring = pass(measure);
  let meter = half(),
    read = half(),
    last = 0;
  const count = 2600;
  const motes = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      uniforms,
      vertexShader: moteVertex,
      fragmentShader: moteFragment,
    }),
  );
  motes.geometry.setAttribute(
    "key",
    new T.BufferAttribute(
      Float32Array.from({ length: count }, (_, i) => (i * 0.61803398875) % 1),
      1,
    ),
  );
  motes.geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  motes.frustumCulled = false;
  const draw = (material, target, w = target.width, h = target.height) => {
    quad.material = material;
    uniforms.size.value.set(w, h);
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
  };
  return {
    // The film with its air.
    breathe(film, view, x, y) {
      haze.setSize(Math.ceil(x / 2), Math.ceil(y / 2));
      aired.setSize(x, y);
      uniforms.eyeAt.value.copy(view.position);
      uniforms.film.value = film.texture;
      draw(marching, haze);
      draw(breathing, aired, haze.width, haze.height);
      return aired.texture;
    },
    // The light that strays in the glass, and what the meter reads.
    glare(picture, x, y) {
      let w = x,
        h = y,
        from = picture;
      for (const level of down) {
        uniforms.tame.value = from === picture ? 0.25 : 0;
        w = Math.max(2, Math.ceil(w / 2));
        h = Math.max(2, Math.ceil(h / 2));
        level.setSize(w, h);
        uniforms.from.value = from.texture;
        draw(shrinking, level);
        from = level;
      }
      // The fourth level: a few hundred pixels, each already an average.
      const now = un.time.value,
        dt = now - last;
      last = now;
      [meter, read] = [read, meter];
      uniforms.from.value = down[3].texture;
      uniforms.before.value = read.texture;
      uniforms.follow.value = dt > 0 && dt < 0.5 ? 1 - exp(-dt * 3.5) : 1;
      draw(measuring, meter);
      for (let i = up.length - 1; i >= 0; i--) {
        up[i].setSize(down[i].width, down[i].height);
        uniforms.from.value = from.texture;
        uniforms.under.value = down[i].texture;
        draw(growing, up[i]);
        from = up[i];
      }
      return {
        stray: from.texture,
        near: down[2].texture,
        meter: meter.texture,
      };
    },
    // Into the light of the picture, each with its own defocus.
    float(view, centre, picture) {
      if (!(uniforms.dust.value > 0)) return;
      uniforms.heart.value.copy(centre);
      uniforms.span.value = Math.min(
        2 * Math.max(...un.plateSpan.value.slice(0, 2)),
        1.1 * view.position.distanceTo(centre),
      );
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(picture);
      renderer.render(motes, view);
      renderer.autoClear = auto;
    },
    uniforms,
  };
}
