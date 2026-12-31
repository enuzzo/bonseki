import { plateGLSL, plateIn } from "../land/plate.mjs";
import { surfaceDrift } from "./eddy.mjs";
import { swash } from "./swash";
import * as T from "three";
// Advection in metres, independent of the camera. One history sample per cell.
// Red is foam density, green is the slowly draining wash at the rock line.
export function foamField(r, u) {
  const pair = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(256, 256, {
        type: T.HalfFloatType,
        depthBuffer: false,
      }),
  );
  let index = 0,
    previous = "";
  u.froth = { value: pair[0].texture };
  const dt = { value: 0 },
    keep = { value: 0 };
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...u, dt, keep },
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `${plateGLSL}
 uniform sampler2D shore,travel,flow,froth,d0,d1,d2;
 uniform float time,amp,river,roughSea,dt,keep,speed,beach;
 uniform vec2 breeze;
 ${swash}
 ${surfaceDrift}
 uniform float flowPhase;
 varying vec2 v;
 void main(){
  vec2 q=(v-.5)*2.*plateSpan.xy;
  vec4 bed=texture2D(shore,nodeUV(q));
  float h=-bed.r;
  if(h<-.58){gl_FragColor=vec4(0.);return;}
  vec4 tr=texture2D(travel,travelUV(q));
  vec2 f=vec2(0.);
  if(river>.5){
    vec2 flowHere=texture2D(flow,nodeUV(q)).xy;
    f=threadVelocity(q,flowHere,bed.ba,flowPhase)*speed;
  }
  float phase=beachPhase(q,tr.r,time);
  float impact=sin(phase);
  float swash=1.-smoothstep(.15,2.1,h);
  vec2 adv=river>.5?f:mix(breeze*.32,tr.gb*(.32+impact*1.28),swash);
  vec2 from=v-clamp(adv,vec2(-4.),vec2(4.))*dt*plateSpan.zw;
  vec2 old=texture2D(froth,from).rg*keep;
  float bank=(1.-smoothstep(.04,1.3,abs(h)))*smoothstep(-.23,.09,h);
  float exposed=.23+.77*smoothstep(-.61,.62,dot(breeze,tr.gb)+.35*sin(.75*q.x+.91*q.y+.84*time));
  float hit=bank*smoothstep(-.08,.95,impact)*min(1.12,tr.a)*exposed;
  float source;
  if(river>.5){
   float speedHere=length(f);
   // Water takes in air where it runs faster than its own waves and has to
   // fall back on itself: near Froude one, never in a smooth reach, however
   // much its threads shear. A calm village river has no white in it.
   float froude=speedHere/sqrt(9.81*max(.12,h));
   float rapid=smoothstep(.82,1.36,froude);
   float breaking=smoothstep(.52,1.05,froude);
   float pulse=.55+.45*sin(q.y*3.+q.x*1.9+time*(1.4+.74*speed)+1.8*sin(q.x*1.3+time));
   float activeFlow=smoothstep(.04,.77,speedHere);
   // Keep air entrainment patchy. A submerged bar is not a continuous breaker.
   float strike=bed.g*(.27+.54*pulse)*breaking;
   source=max(strike,rapid*(.10+.43*pulse))*activeFlow;
   impact=pulse*activeFlow*breaking;
   hit=bank*.12*impact;
  }else{
   vec4 big=texture2D(d0,q/600.);
   vec4 mid=texture2D(d1,q/85.);
   vec4 cap=texture2D(d2,q/12.);
   float compression=1.-mid.w+.55*(1.-cap.w)+.28*(1.-big.w);
   // Entrain air where waves compress and curl over. Turbulence
   // decays slowly in .w. The separate history transports the residue.
   float breakage=smoothstep(.17,.43,compression)*smoothstep(-.10,.32,mid.y+.085*big.y+.06);
   float whitewater=hit+bed.g*(.43+.64*smoothstep(-.55,.65,impact));
   source=whitewater*(roughSea>.5?.79:1.)+
      breakage*smoothstep(.4,2.,h)*smoothstep(.72,1.22,amp)*(roughSea==1.?.82:1.);
  }
  float energy=smoothstep(.04,1.04,amp);
  if(river>.5)energy=smoothstep(.03,.94,amp);
  float fading=mix(.60+.07*river,.38,(1.-river)*smoothstep(.82,1.22,amp)*smoothstep(.3,2.,h));
  float density=max(old.r*exp(-dt*fading),source*energy);
  float film=max(old.g*exp(-dt*.86),max(hit,bed.g*max(.0,impact))*energy);
  // Unlike the entrained foam, wet grains do not travel. The blue channel
  // is the thin wash, alpha is the slower drying of the same patch of sand.
  vec2 trace=vec2(0.);
  if(beach>.5 && amp>0. && h<.28){
    float swept=smoothstep(-.016,.031,h+uprush(-h,tr,amp,phase));
    vec2 history=texture2D(froth,v).ba*keep;
    trace=max(history*exp(-dt*vec2(mix(3.35,1.85,smoothstep(.72,1.16,amp)),.245)),vec2(swept));
  }
  gl_FragColor=vec4(min(1.,density),film,trace);
 }`,
    }),
  );
  mesh.frustumCulled = false;
  const cam = new T.Camera();
  return (step, token) => {
    keep.value = previous === token ? 1 : 0;
    previous = token;
    dt.value = step;
    index ^= 1;
    for (const film of pair) film.setSize(...plateIn(u).map(256));
    r.setRenderTarget(pair[index]);
    r.render(mesh, cam);
    r.setRenderTarget(null);
    u.froth.value = pair[index].texture;
  };
}
