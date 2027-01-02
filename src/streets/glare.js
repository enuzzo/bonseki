import * as T from "three";

// A lit head lamp is far brighter than a film can hold, and the wet air and the
// glass of the lens spread some of it around: a hot heart, a veil wider than the
// lamp, a few faint rays that are the edges of the iris. It is strongest when
// the eye stands in the beam and almost nothing from the side, which is how one
// tells a lamp from a painted disc. Whoever passes in front puts it out.
const LAMPS = [
  // across, up, ahead, width of the veil, towards, colour
  [0.42, 0.725, 2.24, 0.62, 1, [1, 0.9, 0.74], 1],
  [-0.42, 0.725, 2.24, 0.62, 1, [1, 0.9, 0.74], 1],
  [0.74, 0.66, -2.27, 0.34, -1, [1, 0.09, 0.05], 0.5],
  [-0.74, 0.66, -2.27, 0.34, -1, [1, 0.09, 0.05], 0.5],
];

const vertex = `
attribute vec3 seat,ahead,hue;
attribute vec2 form; // width, strength
uniform sampler2D zbuf;
uniform mat4 clipToGround;
uniform float lampHour,litRooms,lanterns,rain;
uniform vec2 res;
varying vec2 q;
varying vec3 tint;
varying float fine;
void main(){
  q=position.xy*2.;
  gl_Position=vec4(2.,2.,2.,1.);
  float night=litRooms*lanterns*(1.-smoothstep(.1,.86,lampHour));
  vec3 eye=cameraPosition-seat;
  float far=length(eye); eye/=far;
  float facing=dot(eye,ahead);
  if(night<=0.||facing<-.05)return;
  // What stands between the eye and the lamp, asked at five points of it.
  vec3 side=normalize(cross(eye,vec3(0.,1.,0.))),up=cross(side,eye);
  float seen=0.;
  for(int i=0;i<5;i++){
    vec2 k=i==0?vec2(0.):vec2(i<3?float(i)*2.-3.:0.,i<3?0.:float(i)*2.-7.)*.045;
    vec4 c=projectionMatrix*viewMatrix*vec4(seat+side*k.x+up*k.y,1.);
    vec3 n=c.xyz/c.w;
    if(c.w<=0.||any(greaterThan(abs(n.xy),vec2(.995)))){seen+=.5;continue;}
    vec4 Q=clipToGround*vec4(n.xy,texture2D(zbuf,n.xy*.5+.5).r*2.-1.,1.);
    seen+=step(far-.16,distance(Q.xyz/Q.w,cameraPosition));
  }
  seen*=.2;
  if(seen<=0.)return;
  float beam=.07+.93*pow(max(0.,facing),5.);
  float wide=form.x*(.75+.35*beam)*(1.+.25*rain);
  vec4 c=projectionMatrix*viewMatrix*vec4(seat+(side*q.x+up*q.y)*wide,1.);
  gl_Position=c;
  fine=wide/far*res.y;
  tint=hue*form.y*night*seen*beam*(.75+.35*rain)*smoothstep(.3,1.2,far);
}`;

const fragment = `
varying vec2 q;
varying vec3 tint;
varying float fine;
void main(){
  float r=length(q);
  if(r>=1.)discard;
  float edge=(1.-r)*(1.-r);
  float heart=exp(-r*r*46.),veil=.02/(.02+r*r)*.34*edge;
  // Six blades of an iris, short and soft.
  float a=atan(q.y,q.x)*3.+.5;
  float rays=pow(abs(cos(a)),60.)*.16*exp(-r*4.2)*edge;
  gl_FragColor=vec4(tint*(1.5*heart+veil+rays),0.);
  #include <colorspace_fragment>
}`;

// `cars`: [x, y, z, turn] of every car whose lamps are on.
export function glare(scene, un) {
  const quad = new T.InstancedBufferGeometry();
  quad.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
      3,
    ),
  );
  quad.setIndex([0, 1, 2, 2, 3, 0]);
  const mesh = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms: un,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.layers.set(1);
  mesh.renderOrder = 7;
  scene.add(mesh);
  let lit = "";
  return (cars) => {
    // Asked at every change of the place; the buffers change with the cars only.
    if (lit === (lit = String(cars))) return;
    const seat = [],
      ahead = [],
      hue = [],
      form = [];
    for (const [x, y, z, turn] of cars) {
      const c = Math.cos(turn),
        s = Math.sin(turn);
      for (const [u, h, v, wide, way, colour, strong] of LAMPS) {
        seat.push(x + c * u + s * v, y + h, z - s * u + c * v);
        ahead.push(s * way, 0, c * way);
        hue.push(...colour);
        form.push(wide, strong);
      }
    }
    quad.dispose();
    const put = (name, values, n) =>
      quad.setAttribute(
        name,
        new T.InstancedBufferAttribute(new Float32Array(values), n),
      );
    put("seat", seat, 3);
    put("ahead", ahead, 3);
    put("hue", hue, 3);
    put("form", form, 2);
    quad.instanceCount = seat.length / 3;
    mesh.visible = seat.length > 0;
  };
}
