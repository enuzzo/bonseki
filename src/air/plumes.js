// Draws the smoke and the steam of smoke.mjs. Each plume is a moving photograph of
// a real fluid (tools/steam.py) on a strip that bends with the wind and turns to
// the camera. The photograph was lit from each side in turn, so the lamps, the sun
// and the sky of the place light it here as they stand, and a lamp behind it makes
// it glow. Lives on layer 1: it moves in every frame.
import * as T from "three";
import { lightAround, PLUMES } from "./smoke.mjs";
import potBody from "./plumes/pot-body.webp";
import potSides from "./plumes/pot-sides.webp";
import potFlow from "./plumes/pot-flow.webp";
import bowlBody from "./plumes/bowl-body.webp";
import bowlSides from "./plumes/bowl-sides.webp";
import bowlFlow from "./plumes/bowl-flow.webp";
import plumeBody from "./plumes/plume-body.webp";
import plumeSides from "./plumes/plume-sides.webp";
import plumeFlow from "./plumes/plume-flow.webp";

const SHEETS = {
  pot: [potBody, potSides, potFlow],
  bowl: [bowlBody, bowlSides, bowlFlow],
  plume: [plumeBody, plumeSides, plumeFlow],
};
// As in tools/steam.py.
const RATE = 15,
  MOUTH = 0.035,
  SHAPE = 352 / 224,
  PUSH = [40 / 224, 40 / 352],
  ALONG = 14,
  MOST = 256;

const pictures = new Map();
function sheets(kind) {
  let s = pictures.get(kind);
  if (!s) {
    const loader = new T.TextureLoader();
    s = { ready: false };
    const all = SHEETS[kind].map((url) => loader.loadAsync(url));
    Promise.all(all).then((list) => {
      for (const t of list) {
        t.flipY = false;
        t.generateMipmaps = true;
        t.minFilter = T.LinearMipmapLinearFilter;
        t.anisotropy = 2;
        t.needsUpdate = true;
      }
      [s.body, s.sides, s.flow] = list;
      s.ready = true;
      for (const f of s.waiting) f();
    });
    s.waiting = new Set();
    pictures.set(kind, s);
  }
  return s;
}

const vertexShader = `
attribute vec4 seat,form,push,skin;
attribute vec3 c0,c1,c2,c3,c4,c5;
uniform vec3 sun,light,sky;
uniform vec2 breeze;
uniform float time,windSpeed,day,lampHour,litRooms,lanterns,beam;
varying vec2 q;
varying vec3 place,fromLeft,fromRight,fromTop,fromFront,fromBack;
varying vec4 how;
varying vec3 tint;
varying float deep,beat;
vec3 cube(vec3 n){
  vec3 s=n*n;
  return s.x*(n.x>0.?c0:c1)+s.y*(n.y>0.?c2:c3)+s.z*(n.z>0.?c4:c5);
}
vec3 lit(vec3 n){
  // Lamps are switched on as everywhere else in the place.
  float lamps=litRooms*lanterns*(.035+.965*(1.-smoothstep(.015,.87,lampHour)));
  float open=1.-skin.w;
  vec3 all=(c0+c1+c2+c3+c4+c5)*.05;
  // Light that has bounced inside the cloud comes from everywhere.
  return (cube(n)+all)*lamps*1.5
    +light*beam*open*day*1.25*max(0.,dot(n,sun))
    +mix(sky,vec3(dot(sky,vec3(.3333))),.45)*day*mix(.1,.6,open)*(.62+.38*n.y);
}
void main(){
  float h=position.y,climb=(h-${MOUTH})/(1.-${MOUTH});
  float up=max(0.,climb);
  // It leaves straight, then goes where it is pushed; the wind takes the top most.
  vec2 wind=breeze*min(1.7,.15*windSpeed)*push.z*seat.w;
  vec2 lean=push.xy*(up-(1.-exp(-7.*up))/7.)*1.166+wind*up*up;
  lean+=seat.w*.035*up*vec2(sin(time*.43+push.w*9.),cos(time*.37+push.w*7.));
  vec2 slope=(push.xy*1.166*(1.-exp(-7.*up))+2.*wind*up)/seat.w;
  vec3 along=normalize(vec3(slope.x,1.,slope.y));
  vec3 spine=vec3(seat.x+lean.x,seat.y+climb*seat.w,seat.z+lean.y);
  vec3 eye=normalize(cameraPosition-spine);
  // From above the strip leans back, so that it does not become a line.
  vec3 tall=normalize(along-.5*eye*max(0.,dot(eye,along)));
  spine=vec3(seat.xyz)+(spine-seat.xyz)-(along-tall)*up*seat.w*.6;
  vec3 across=normalize(cross(along,eye)+vec3(1e-5,0.,0.));
  vec3 facing=normalize(cross(across,along));
  float broad=form.x*mix(1.,form.w,up);
  place=spine+across*position.x*broad;
  q=vec2(position.x+.5,1.-h);
  float mirrored=fract(push.w*17.31)<.5?-1.:1.;
  if(mirrored<0.)q.x=1.-q.x;
  fromLeft=lit(-across*mirrored);fromRight=lit(across*mirrored);
  fromTop=lit(vec3(0.,1.,0.));fromFront=lit(facing);fromBack=lit(-facing);
  how=vec4(form.y,form.z,skin.z,climb);
  tint=mix(vec3(1.),vec3(.36,.37,.41),skin.x);
  deep=form.x*.2;
  beat=time*${RATE}.*skin.y+push.w*64.;
  gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
  // Whoever moves hides it, and is found only in the depth of the frame. Held a
  // little nearer, so that on what stands still it fades by itself, see \`room\`.
  vec4 near=projectionMatrix*viewMatrix*vec4(place+.5*deep*normalize(cameraPosition-place),1.);
  gl_Position.z=near.z/near.w*gl_Position.w;
}`;

const fragmentShader = `
uniform sampler2D body,sides,flow,zbuf;
uniform mat4 clipToGround;
uniform vec2 res;
uniform float inspect;
varying vec2 q;
varying vec3 place,fromLeft,fromRight,fromTop,fromFront,fromBack;
varying vec4 how;
varying vec3 tint;
varying float deep,beat;
vec2 cell(vec2 p,float n){
  p=clamp(p,vec2(.012,.008),vec2(.988,.992));
  n=mod(n,64.);
  return (vec2(mod(n,8.),floor(n/8.))+p)/8.;
}
void main(){
  if(inspect>.5)discard;
  vec2 uv=gl_FragCoord.xy/res;
  vec4 Q=clipToGround*vec4(vec3(uv,texture2D(zbuf,uv).r)*2.-1.,1.);
  float mine=distance(place,cameraPosition);
  // A plume has a body: what stands inside it drowns little by little.
  float room=smoothstep(-.5*deep,deep,distance(Q.xyz/Q.w,cameraPosition)-mine);
  // Nobody walks into a photograph.
  room*=smoothstep(.25,.9,mine);
  if(room<=0.)discard;
  float n=floor(beat),f=beat-n;
  vec2 dx=dFdx(q)/8.,dy=dFdy(q)/8.;
  vec3 m=textureGrad(flow,cell(q,n),dx,dy).rgb;
  vec2 go=(m.xy-.50196)*2.*vec2(${PUSH[0]},${PUSH[1]});
  vec2 a=cell(q-go*f,n),b=cell(q+go*(1.-f),n+1.);
  vec3 B=mix(textureGrad(body,a,dx,dy).rgb,textureGrad(body,b,dx,dy).rgb,f);
  vec3 S=mix(textureGrad(sides,a,dx,dy).rgb,textureGrad(sides,b,dx,dy).rgb,f);
  float wet=mix(m.z,textureGrad(flow,cell(q,n+1.),dx,dy).z,f);
  float tau=-log(1.-min(.992,B.r*B.r))*.9375;
  // Thin air drinks the thin parts first, and more of them the higher they are.
  float dry=how.y*(.35+.65*max(0.,how.w));
  tau*=smoothstep(dry*.3,dry*.3+.1+.6*dry,wet)*(1.-smoothstep(.55,1.,how.w)*.8);
  tau*=smoothstep(-.02,max(.05,how.z*1.6),how.w)*how.x;
  float alpha=(1.-exp(-tau))*room;
  if(alpha<.002)discard;
  // Denser than it was photographed: light goes less far into it.
  float k=1.5*clamp(sqrt(how.x),.6,1.7);
  vec3 into=pow(vec3(S.r,S.g,B.b),vec3(k));
  vec3 c=fromLeft*into.x+fromRight*into.y+fromTop*into.z
    +fromFront*pow(S.b,k)*.75+fromBack*pow(B.g,k)*1.9;
  c*=tint;
  c=1.-exp(-c);
  gl_FragColor=vec4(c,alpha);
  #include <colorspace_fragment>
}`;

// `un`: the uniforms of the scene. `plots`: what smokes, by name; each has rows in
// `userData.steam`, fixtures in `userData.fixtures`, and a matrix.
export function airborne(root, un) {
  const strip = new T.PlaneGeometry(1, 1, 1, ALONG).translate(0, 0.5, 0),
    drawn = new Map(),
    P = new T.Vector3(),
    D = new T.Vector3();
  const ROWS = {
    seat: 4,
    form: 4,
    push: 4,
    skin: 4,
    c0: 3,
    c1: 3,
    c2: 3,
    c3: 3,
    c4: 3,
    c5: 3,
  };
  function ready(kind) {
    let d = drawn.get(kind);
    if (d) return d;
    const geometry = new T.InstancedBufferGeometry();
    geometry.setIndex(strip.index);
    geometry.setAttribute("position", strip.getAttribute("position"));
    const rows = {};
    for (const [k, n] of Object.entries(ROWS)) {
      rows[k] = new T.InstancedBufferAttribute(new Float32Array(n * MOST), n);
      geometry.setAttribute(k, rows[k]);
    }
    const s = sheets(kind),
      own = {
        body: { value: null },
        sides: { value: null },
        flow: { value: null },
      };
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: { ...un, ...own },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    mesh.layers.set(1);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    mesh.raycast = () => {};
    d = { mesh, rows, count: 0 };
    const show = () => {
      for (const k of ["body", "sides", "flow"]) own[k].value = s[k];
      mesh.visible = s.ready && d.count > 0;
    };
    d.show = show;
    if (!s.ready) s.waiting.add(show);
    root.add(mesh);
    drawn.set(kind, d);
    return d;
  }

  return function refresh(plots) {
    for (const d of drawn.values()) d.count = 0;
    // Lamps of the whole place, in the metres of the place.
    let lamps = null;
    const every = () => {
      if (lamps) return lamps;
      lamps = [];
      for (const obj of plots.values())
        for (const f of obj.userData.fixtures ?? []) {
          P.set(f[0], f[1], f[2]).applyMatrix4(obj.matrixWorld);
          lamps.push([P.x, P.y, P.z, f[3], f[4], f[5], f[6]]);
        }
      return lamps;
    };
    for (const obj of plots.values())
      for (const [x, y, z, row] of obj.userData.steam ?? []) {
        const around = every();
        P.set(x, y, z).applyMatrix4(obj.matrixWorld);
        const d = ready(row.plume),
          turn = (row.towards * Math.PI) / 180,
          wide = row.mouth / PLUMES[row.plume],
          own = Math.abs(Math.sin(19.72 * P.x + 7.31 * P.z + 3.1 * P.y)),
          light = lightAround(P.x, P.y + 0.4 * row.height, P.z, around);
        D.set(Math.cos(turn), 0, Math.sin(turn)).transformDirection(
          obj.matrixWorld,
        );
        const layers = Math.ceil(row.amount);
        for (let k = 0; k < layers && d.count < MOST; k++) {
          const i = d.count++,
            r = d.rows,
            part = Math.min(1, row.amount - k),
            phase = (own + k * 0.382) % 1;
          r.seat.setXYZW(i, P.x, P.y, P.z, row.height * (1 - 0.13 * k));
          r.form.setXYZW(i, wide, row.density * part, row.clear, row.spread);
          r.push.setXYZW(i, D.x * row.throw, D.z * row.throw, row.sway, phase);
          // No two keep the same time, so they never repeat together.
          r.skin.setXYZW(
            i,
            row.soot,
            row.pace * (0.94 + 0.12 * own - 0.07 * k),
            row.gap,
            row.shelter,
          );
          for (let c = 0; c < 6; c++)
            r[`c${c}`].setXYZ(
              i,
              light[3 * c],
              light[3 * c + 1],
              light[3 * c + 2],
            );
        }
      }
    for (const d of drawn.values()) {
      d.mesh.geometry.instanceCount = d.count;
      for (const a of Object.values(d.rows)) a.needsUpdate = true;
      d.show();
    }
  };
}
