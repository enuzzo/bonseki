import { plateGLSL, plateIn } from "../land/plate.mjs";
import * as T from "three";
import { surfaceDrift } from "../water/eddy.mjs";

import { rainPower } from "./rain-power.mjs";
export { rainPower };
// One drop per texel, and as many rows of them as the plate has room for.
const size = 256,
  mostRows = 4 * size;
export function speedInAir(diameterMM) {
  return 9.65 - 10.3 * Math.exp(-0.6 * diameterMM);
}
function spectra(rows) {
  const data = new Float32Array(size * rows * 4);
  let seed = 381249;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = rand();
    data[i + 1] = rand();
    data[i + 2] = 0.76 + 3.46 * rand() ** 2.5;
    data[i + 3] = speedInAir(data[i + 2]);
  }
  const lookup = new T.DataTexture(data, size, rows, T.RGBAFormat, T.FloatType);
  lookup.needsUpdate = true;
  return lookup;
}

const header = `
uniform highp sampler2D seedMap, stateMap;
uniform vec2 breeze;
uniform float windSpeed;
ivec2 cellAt(int i){return ivec2(i%${size},i/${size});}
vec3 fall(vec4 gene){
   vec2 v=breeze*windSpeed*(.58-.055*gene.z);
   return vec3(v.x,-gene.w,v.y);
}
`;

// State = xyz and flight stage. Negative means airborne. From 0 until 1
// is age in seconds of a water impact. From 2 to 3 is a solid hit.
// A contact stays put after the drop dies, even when a trough passes.
const integrate =
  header +
  surfaceDrift +
  `${plateGLSL}
uniform sampler2D snowMap,waves,flow,shore,cascades;
uniform float hasCascade;
uniform float dt,sea,river,flowPhase,speed,first,frameTime;
uniform vec4 vessel;
uniform vec3 drive;
vec3 waterNode(vec2 q){
  vec2 uv=clamp((q+plateSpan.xy)*plateGrid.xy*plateGrid.zw,vec2(.0),plateGrid.zw-1.0001);
  ivec2 ij=ivec2(uv);
  vec2 f=fract(uv);
  int h=1;
  if(f.x+f.y>1.){
    ij+=ivec2(1);
    f=vec2(1.)-f;
    h=-1;
  }
  vec3 A=texelFetch(waves,ij,0).xyz;
  vec3 B=texelFetch(waves,ij+ivec2(h,0),0).xyz;
  vec3 C=texelFetch(waves,ij+ivec2(0,h),0).xyz;
  return A+(B-A)*f.x+(C-A)*f.y;
}
float floorOfRain(vec2 q){
  return roofAt(snowMap,plateUV(vec2(q.x,-q.y)));
}
void main(){
  ivec2 ij=ivec2(gl_FragCoord.xy);
  vec4 gene=texelFetch(seedMap,ij,0);
  vec4 last=texelFetch(stateMap,ij,0);
  vec3 v=fall(gene);
  vec3 p=last.xyz;
  if(first>.5){
     p.xz=(gene.xy*2.-1.)*plateSpan.xy;
     p.y=sea-6.+28.*fallHeight()*fract(dot(gene.yx,vec2(45.65,79.21)));
  }else if(last.w>=0.){
    float age=mod(last.w,2.)+dt;
    if(age<.93){
       if(last.w<2. && (river>.5||hasCascade>.5)){
          vec2 uv=nodeUV(p.xz);
          vec3 local=hasCascade>.5?texture2D(cascades,uv).rgb:vec3(0.);
          if(local.r>.001) p.xz+=dt*local.gb;
          else if(river>.5) p.xz+=dt*speed*threadVelocity(p.xz,texture2D(flow,uv).xy,texture2D(shore,uv).ba,flowPhase);
       }
       gl_FragColor=vec4(p,last.w+dt);
       return;
    }
    // New position on every pass through the air column.
    p.xz=(fract(gene.xy*vec2(174.37,164.98)+vec2(.447,.271)*frameTime)*2.-1.)*plateSpan.xy;
    p.y=sea+21.*fallHeight()+4.*gene.y;
  }else{
    p+=v*dt;
    p.xz=mod(p.xz+plateSpan.xy,2.*plateSpan.xy)-plateSpan.xy;
  }
  float ground=floorOfRain(p.xz);
  // The three-metre shortcut assumes every ripple is near the datum.
  // In a high basin use the same height as the visible pool.
  if(hasCascade<.5 && p.y>sea+3. && p.y>ground){
    gl_FragColor=vec4(p,-1.);
    return;
  }
  vec3 hit=waterNode(p.xz);
  if(dot(hit.xz,hit.xz)>.0004)hit=waterNode(p.xz-hit.xz);
  float level=sea+hit.y;
  if(drive.x>=0.){
    vec2 d=p.xz-vessel.xy;
    vec2 local=vec2(dot(d,vessel.zw),dot(d,vec2(-vessel.w,vessel.z)));
    if(length(local/vec2(3.21,1.21))<1.)
       ground=max(ground,level+(length(local/vec2(1.63,.88))<1.?2.53:.84));
  }
  if(p.y>max(level,ground)){
     gl_FragColor=vec4(p,-1.);
     return;
  }
  float age=max(0.,(max(level,ground)-p.y)/gene.w);
  p.xz-=v.xz*min(age,first>.5?.92:dt);
  p.y=max(level,ground);
  gl_FragColor=vec4(p,(ground>level-.003?2.:0.)+min(.928,age));
}`;

const packets =
  header +
  `${plateGLSL}
varying vec4 packet;
uniform float resolution;
void main(){
   ivec2 ij=cellAt(gl_VertexID);
   vec4 state=texelFetch(stateMap,ij,0);
   gl_Position=vec4(2.,2.,2.,1.);
   gl_PointSize=1.;
   if(state.w<.0 || state.w>=.91)return;
   vec4 gene=texelFetch(seedMap,ij,0);
   float age=state.w;
   float strength=gene.z*.234;
   float leading=.041+(.316+.082*strength)*age;
   float bound=leading+.084;
   gl_Position=vec4(state.xz/plateSpan.xy,0.,1.);
   gl_PointSize=resolution*2.*plateSpan.z*bound;
   packet=vec4(bound,leading,age,strength);
}`;
const impact = `
varying vec4 packet;
void main(){
   vec2 d=(gl_PointCoord*2.-1.)*vec2(1.,-1.)*packet.x;
   float r=length(d), at=r-packet.y;
   float age=packet.z, strength=packet.w;
   float spread=.043+.091*age;
   float x=(at+.41*spread)/spread;
   float k=(.176+.43*strength)*exp(-1.6*x*x-1.23*age)*(1.-smoothstep(.59,.91,age));
   float slope=k*sin(at*(77.-21.*age)+.85*x*x);
   vec2 gradient=slope*d/max(.017,r);
   gl_FragColor=max(vec4(gradient,-gradient),0.);
}`;

const project =
  header +
  `${plateGLSL}
uniform sampler2D spillMap;
uniform vec2 res;
uniform vec3 sun,drive;
uniform vec4 vessel;
uniform float day,cloud,beam,litRooms,lanterns,exposure,rain,showTrack;
varying vec4 light;
varying vec3 uvw;
void main(){
   ivec2 ij=cellAt(gl_InstanceID);
   vec4 state=texelFetch(stateMap,ij,0);
   gl_Position=vec4(2.,2.,2.,1.);
   bool splash=state.w>=.0;
   float t=mod(state.w,2.);
   if(splash && t>.231)return;
   vec3 p=state.xyz;
   vec4 gene=texelFetch(seedMap,ij,0);
   float mass=gene.z*.234;
   vec3 v=fall(gene);
   float visible=1.;
   if(splash){
      bool hard=state.w>1.;
      float impulse=(hard?.48:.76)*(.47+1.02*mass);
      if(t>impulse/4.905)return;
      vec2 lateral=(gene.xy-.5)*.81+v.xz*.074;
      p.xz+=t*lateral;
      p.y+=t*(impulse-4.905*t)+.014;
      v=vec3(lateral.x,impulse-9.81*t,lateral.y);
      visible=(hard?1.12:2.68)*(1.-smoothstep(.0,impulse/4.905,t));
   }
   vec4 camera=viewMatrix*vec4(p,1.);
   if(camera.z>-.2)return;
   float metre=res.y*projectionMatrix[1][1]*.5/-camera.z;
   vec4 A=projectionMatrix*camera;
   if(any(greaterThan(abs(A.xy),vec2(A.w*1.14))))return;
   // At night the shutter stays open longer: a street lamp draws each drop as a
   // long faint thread, not as a short white dash.
   float open=exposure*(1.+(showTrack>1.5&&!splash?.85*(1.-smoothstep(0.,.6,day)):0.));
   vec4 B=projectionMatrix*(camera-viewMatrix*vec4(v*open,0.));
   vec2 segment=(B.xy/B.w-A.xy/A.w)*.5*res;
   float len=length(segment);
   vec2 unit=len<.01?vec2(0.,1.):segment/len;
   float width=max(.5,.42+gene.z*metre*.00042)*(splash?1.26:1.);
   float radius=width*1.85;
   vec2 side=vec2(unit.y,-unit.x);
   float k=position.y*.5+.5;
   vec4 clip=mix(A,B,k);
   clip.xy+=(unit*position.y+side*position.x)*radius*2.*clip.w/res;
   gl_Position=clip;
   uvw=vec3(position.x*1.85,(len*k+position.y*radius)/width,len/width);
   float rim=plateMargin(p.xz);
   vec3 eyeRay=normalize(cameraPosition-p);
   vec3 sky=mix(vec3(.188,.244,.33),vec3(.69,.805,.91),day);
   float glint=pow(max(0.,dot(eyeRay,-sun)),7.)*(1.-cloud)*day*beam;
   float pool=.0;
   vec3 tintRoom=vec3(1.,.51,.18);
   if(day<.93){
      vec4 f=texture2D(spillMap,plateUV(p.xz));
      pool=f.r*litRooms*(.71+.68*lanterns);
      if(showTrack>1.5){
        float key=max(f.g,max(f.b,f.a));
        pool=.16*pool+key*litRooms*(.83+.54*lanterns);
        tintRoom=mix(tintRoom,f.gba/max(.05,key),smoothstep(.025,.19,key));
      }
      if(drive.x>=0.){
         vec2 d=p.xz-vessel.xy;
         pool+=.74*exp(-.17*dot(d,d));
      }
      pool=min(.82,pool*2.4)*(1.-day)*(1.-smoothstep(3.,10.,p.y));
   }
   // A drop is a lens, not paint: it keeps little of the colour of a lamp.
   tintRoom=mix(tintRoom,vec3(dot(tintRoom,vec3(.4,.45,.15))),.62);
   vec3 tint=mix(sky,tintRoom,pool)+vec3(1.,.84,.61)*glint;
   float visibility=smoothstep(.04,1.9,rim)*smoothstep(.0,12.,-camera.z)*
     smoothstep(0.,.39,metre*.018)*(1.-smoothstep(14.,23.,p.y));
   float shutterLoss=clamp(sqrt((1.+.085*metre)/(1.+len)),.48,1.97);
   float coverage=clamp(metre*.001*gene.z/width,.0,1.);
   float energy=(.044+.354*mass*mass)*(.58+.42*day+1.63*pool+.8*glint);
   float alpha=visible*visibility*shutterLoss*energy*(.51+.39*coverage)*(.81+.43*rain);
   if(showTrack>1.5){
     float night=1.-smoothstep(.0,.6,day);
     alpha*=.76+.24*day+night*(1.02+1.7*pool)*smoothstep(1.11,4.4,len);
     tint+=vec3(.17,.18,.246)*night;
   }
   light=vec4(tint,min(.71,alpha));
}`;
const illuminate = `
varying vec4 light;
varying vec3 uvw;
void main(){
   float d=max(.0,max(-uvw.y,uvw.y-uvw.z));
   float envelope=exp(-1.32*(uvw.x*uvw.x+d*d));
   float streak=uvw.y/max(.05,uvw.z);
   float head=1.-.33*smoothstep(.0,1.,streak)+.16*exp(-92.*(streak-.7)*(streak-.7));
   gl_FragColor=vec4(light.rgb,light.a*envelope*head);
   #include <colorspace_fragment>
}`;

export function precipitation(scene, un) {
  let effect;
  function draw(renderer, active, dt, state, waves) {
    if (!active) {
      if (effect) effect.hide();
      return;
    }
    effect ??= makeEffect(scene, un);
    effect.step(renderer, dt, state, waves);
  }
  return { draw };
}

function makeEffect(scene, un) {
  const u = {
    ...un,
    stateMap: { value: null },
    seedMap: { value: null },
    waves: { value: null },
    dt: { value: 0 },
    first: { value: 1 },
    frameTime: { value: 0 },
    resolution: { value: 1 },
    exposure: { value: 1 / 90 },
  };
  const makeState = () =>
    new T.WebGLRenderTarget(size, size, {
      type: T.FloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
  let front = makeState(),
    back = makeState();
  const field = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const update = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: integrate,
    }),
  );
  const loci = new T.BufferGeometry();
  loci.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(size * mostRows * 3), 3),
  );
  const drops = new T.Points(
    loci,
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendEquation: T.AddEquation,
      vertexShader: packets,
      fragmentShader: impact,
    }),
  );
  const quad = new T.InstancedBufferGeometry();
  quad.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  quad.setIndex([0, 1, 2, 2, 3, 0]);
  const particles = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      transparent: true,
      vertexShader: project,
      fragmentShader: illuminate,
    }),
  );
  const view = new T.Camera();
  for (const mesh of [particles, drops, update]) mesh.frustumCulled = false;
  scene.add(particles);
  particles.layers.set(1);
  particles.renderOrder = 5;
  function hide() {
    particles.visible = false;
    u.first.value = 1;
  }
  let laid;
  function lay(p) {
    laid = p;
    const rows = Math.ceil(Math.min(mostRows, size * p.share));
    if (front.height !== rows || !u.seedMap.value) {
      u.seedMap.value?.dispose();
      u.seedMap.value = spectra(rows);
      front.setSize(size, rows);
      back.setSize(size, rows);
    }
    field.setSize(...p.map(2048, 4096));
    u.resolution.value = field.width;
    u.first.value = 1;
  }
  function step(r, dt, s, waves) {
    // On dry frames the water shader reuses this slot for the light map.
    un.rainMap.value = field.texture;
    u.dt.value = dt;
    u.frameTime.value += dt;
    u.waves.value = waves;
    u.exposure.value = [1 / 250, 1 / 75, 1 / 32][s.shutter] ?? 1 / 75;
    const p = plateIn(un);
    if (laid !== p) lay(p);
    const count = Math.floor(
      size * Math.min(mostRows, size * p.share) * un.rain.value,
    );
    particles.visible = count > 0;
    quad.instanceCount = count;
    loci.setDrawRange(0, count);
    const old = r.getRenderTarget();
    try {
      u.stateMap.value = front.texture;
      r.setRenderTarget(back);
      r.render(update, view);
      [front, back] = [back, front];
      u.first.value = 0;
      u.stateMap.value = front.texture;
      r.setRenderTarget(field);
      r.render(drops, view);
    } finally {
      r.setRenderTarget(old);
    }
  }
  return { step, hide };
}
