import { appendCurtain, appendSpray, falling } from "./overfall.mjs";
import { meshHeight } from "../render/ground-ray.mjs";
import * as T from "three";
import { plateIn } from "../land/plate.mjs";

// Arc coordinates use flight time. The same texture markers therefore
// accelerate naturally towards the plunge pool instead of sliding on a wall.
const veilVertex = `
uniform float time,sea;
attribute vec4 stream;
attribute vec2 sheet;
varying vec4 flow;
varying vec2 border;
varying vec3 world;
void main(){
  float t=stream.y;
  float travel=t-time;
  float split=smoothstep(.04,.67,uv.y);
  vec2 aim=stream.zw;
  vec2 lateral=vec2(-aim.y,aim.x);
  float phase=stream.x*6.;
  float flutter=sin(travel*21.+phase)+.35*sin(travel*49.-phase*4.);
  vec2 drift=.025*aim*flutter+.029*lateral*(sin(travel*15.+phase*.71)+.39*sin(travel*43.-phase));
  world=position;
  world.y+=sea+.012*sin(travel*21.+phase)*smoothstep(.0,.8,sheet.x)*(1.-smoothstep(.0,.27,uv.y));
  world.xz+=drift*split*sheet.y;
  flow=vec4(stream.x,travel,uv.y,sheet.x);
  border=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const veilFragment = `
uniform sampler2D noiseMap;
uniform vec3 sun;
uniform float day,cloud;
uniform vec3 light,sky;
varying vec4 flow;
varying vec2 border;
varying vec3 world;
void main(){
  vec2 p=flow.xy;
  float t=flow.z;
  float thread=step(1.5,flow.w);
  float run=min(flow.w,1.);
  float air=smoothstep(.03,.81,t);
  float scatter=smoothstep(.0,.38,t);
  vec3 bend=texture2D(noiseMap,p*vec2(4.,10.)/256.).rgb-.5;
  p+=vec2(.085,.021)*bend.xy;
  vec3 facets=texture2D(noiseMap,p*vec2(13.,35.)/256.).rgb;
  vec3 drops=texture2D(noiseMap,(p*vec2(64.,154.)+facets.rg*1.9)/256.).rgb;
  vec3 dust=texture2D(noiseMap,(p*vec2(176.,385.)+drops.rg*1.5)/256.).rgb;
  float line=1.-smoothstep(.0,.17,abs(.70*facets.g+.22*drops.z+.08*dust.x-.50));
  float bead=smoothstep(.5,.79,.51*drops.r+.23*facets.b+.26*dust.g);
  float gleam=smoothstep(.31,.85,.39*line+.38*drops.b+.25*dust.z);
  float edge=min(border.x,1.-border.x);
  float tatter=.42*facets.r+.32*drops.z+.26*(bend.z+.5)-.5;
  float strand=smoothstep(.0,.125,edge+.017+(.22+air*.69)*tatter);
  float gap=smoothstep(.055,.25,edge*.8+.23+tatter-.21*air);
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  vec3 V=normalize(cameraPosition-world);
  vec3 H=normalize(V+sun);
  float grazing=pow(max(0.,1.-abs(dot(normal,V))),3.);
  float glint=pow(abs(dot(normal,H)),28.)*.33;
  float lux=(.09+.91*day)*(1.-.41*cloud);
  float fizz=clamp(.16+.28*gleam+.12*line+.23*bead+.12*air+.23*facets.r+.13*grazing+.22*(dust.b-.5),0.,1.);
  vec3 color=mix(vec3(.016,.054,.044),vec3(.85,.96,.985),fizz*fizz)*lux;
  color+=(glint+.35*gleam*gleam+.2*bead)*day*light;
  vec3 clearWater=vec3(.021,.088,.081)*lux+sky*(.042+.14*grazing+.09*bead)*day;
  color=mix(clearWater+(.072*gleam*gleam+.099*bead)*light*day,color,.04+.96*scatter);
  float opacity=mix(.55,.41,thread)+.19*gleam+.19*bead;
  opacity*=mix(1.,strand*gap,smoothstep(.065,.25,t));
  opacity*=smoothstep(.05,.99,run)*(1.-smoothstep(.93,1.,t));
  opacity*=mix(1.,scatter,thread);
  gl_FragColor=vec4(color,opacity);
  #include <colorspace_fragment>
}`;
const fanVertex = `
uniform float time,sea;
attribute vec4 arc;
attribute vec2 crest;
varying vec3 world;
varying vec4 flight;
varying float above;
void main(){
  float t=uv.y;
  float age=t*arc.w;
  float clock=age-time;
  float p=crest.x;
  vec2 seed=vec2(uv.x*4.+p,clock*5.);
  float a=sin(dot(seed,vec2(1.63,2.1)))+.44*sin(dot(seed,vec2(4.5,-4.7)));
  float b=sin(dot(seed,vec2(3.2,-2.83)))+.41*sin(dot(seed,vec2(6.7,4.96)));
  float peak=arc.y*age-4.905*age*age;
  world=position+arc.xyz*age;
  world.y=position.y+sea+peak*(.92+.19*a)+t*crest.y-.025;
  world.xz+=peak*(.17*b*normalize(arc.xz)+.079*a*vec2(-arc.z,arc.x));
  flight=vec4(uv,p,clock);
  above=world.y-position.y-sea;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const fanFragment = `
uniform sampler2D noiseMap;
uniform vec3 sun,sky,light;
uniform float day,cloud;
varying vec3 world;
varying vec4 flight;
varying float above;
void main(){
  vec2 uv=flight.xy;
  float arcHeight=sin(uv.y*3.14159);
  vec2 p=vec2(uv.x*.41+flight.z,flight.w+.11*above);
  vec3 bend=texture2D(noiseMap,p*vec2(16.,13.)/256.).rgb-.5;
  p+=vec2(.058,.024)*bend.rg;
  vec3 grain=texture2D(noiseMap,p*vec2(39.,63.)/256.,-.75).rgb;
  vec3 tiny=texture2D(noiseMap,(p*vec2(89.,152.)+grain.rg*1.1)/256.,-.75).rgb;
  vec3 air=texture2D(noiseMap,(p*vec2(265.,334.)+tiny.gb*1.7)/256.).rgb;
  float rim=min(uv.x,1.-uv.x);
  float foam=grain.x*.44+tiny.y*.26+air.r*.12+.18*(bend.b+.5);
  float broken=foam-.22*arcHeight-min(.38,1.63*above)+.35*bend.x+.08*(tiny.r-.5);
  float cover=smoothstep(.02,.23,rim+.21*(foam-.5))
             *smoothstep(.068,.343,broken)
             *(1.-smoothstep(.36,.77,uv.y));
  vec3 N=normalize(cross(dFdx(world),dFdy(world)));
  vec3 V=normalize(cameraPosition-world);
  vec3 H=normalize(V+sun);
  float glint=pow(abs(dot(N,H)),27.);
  float edge=pow(1.-min(1.,abs(dot(N,V))),3.);
  float lux=(.047+.93*day)*(1.-.41*cloud);
  float white=clamp(.07+.19*edge+.51*foam+.48*tiny.g+.35*(air.g-.4),0.,1.);
  vec3 body=mix(vec3(.042,.107,.099),vec3(.87,.968,1.),white*white)*lux;
  vec3 spark=(glint*.64+.23*white*white+.18*air.b*edge)*light*day;
  gl_FragColor=vec4(body+sky*.08*day+spark,cover*(.32+.45*white));
  #include <colorspace_fragment>
}`;
export const sprayVertex = `
uniform float sea,time;
uniform vec2 res;
attribute vec4 launch;
attribute vec2 sizePhase;
varying vec4 disk;
varying vec2 travel;
void main(){
  float t=fract(time/launch.w+sizePhase.y);
  float age=t*launch.w;
  float mist=step(.08,sizePhase.x);
  float foam=step(.016,sizePhase.x)*(1.-mist);
  vec3 p=position+age*launch.xyz;
  p.y+=sea+.024-4.905*age*age*(1.-mist);
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  vec3 velocity=launch.xyz;
  velocity.y-=9.81*age;
  vec2 vt=(mat3(viewMatrix)*velocity).xy;
  float speed=length(vt);
  travel=vt/max(.0001,speed);
  float streak=.0036*speed*(1.-mist);
  float size=(sizePhase.x*(1.+mist*t)+streak)*res.y*projectionMatrix[1][1]*.5/max(.01,-v.z);
  gl_PointSize=clamp(size,1.,112.);
  float weight=mix(.78,.32,foam);
  float dissolve=smoothstep(.0,.13,t)*(1.-smoothstep(.59,1.,t));
  disk=vec4(dissolve*mix(weight,.032,mist)*min(size*.8,1.),mist,streak/sizePhase.x,sizePhase.y);
}`;
export const sprayFragment = `
uniform float day,cloud;
uniform vec3 light,sky;
varying vec4 disk;
varying vec2 travel;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float lateral=dot(p,vec2(travel.y,travel.x));
  float r=dot(p,p)+lateral*lateral*disk.z*(2.+disk.z);
  float edge=1.-smoothstep(.15,1.,r);
  float mist=disk.y;
  float coverage=mix(edge,edge*edge*edge,mist);
  float lux=(.047+.93*day)*(1.-.41*cloud);
  float spark=1.-smoothstep(.0,.45,length(p+vec2(.18,.23)));
  vec3 body=vec3(.69,.87,.91)*lux*(.57+.40*disk.w)+sky*.072*day;
  vec3 glint=light*(.21+.87*spark)*day*(1.-mist);
  gl_FragColor=vec4(body+glint,coverage*disk.x);
  #include <colorspace_fragment>
}`;

function geometry(positions, attrs, indices) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  for (const [name, values, n] of attrs)
    g.setAttribute(name, new T.Float32BufferAttribute(values, n));
  if (indices) g.setIndex(indices);
  return g;
}

// All active falls share three draws and the same scene light. Rebuild only
// after a new survey, never while rendering a frame.
export function waterfall(scene, un) {
  const root = new T.Group();
  scene.add(root);
  function add(kind, vertexShader, fragmentShader, order) {
    const mesh = new kind(
      new T.BufferGeometry(),
      new T.ShaderMaterial({
        uniforms: un,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
    );
    mesh.layers.set(1);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    mesh.visible = false;
    root.add(mesh);
    return mesh;
  }
  const veil = add(T.Mesh, veilVertex, veilFragment, 2);
  const crown = add(T.Mesh, fanVertex, fanFragment, 3);
  const spray = add(T.Points, sprayVertex, sprayFragment, 4);
  function set(falls = [], heights, ground) {
    if (!falls.length && !veil.visible && !spray.visible) return;
    const vertices = [],
      uv = [],
      stream = [],
      sheet = [],
      indices = [];
    const drops = [],
      launch = [],
      sizePhase = [];
    const bed = meshHeight(ground, plateIn(un));
    const fans = { origins: [], arcs: [], uv: [], crest: [], indices: [] };
    // A project may feed dozens of notches. Keep a single batch,
    // distributing the tessellation budget over the working outlets.
    const active = falls.filter(falling);
    const detail = Math.sqrt(5 / Math.max(5, active.length));
    for (const f of active) {
      const jets = appendCurtain(
        { vertices, uv, stream, sheet, indices },
        f,
        heights,
      );
      appendSpray(
        { drops, launch, sizePhase, fans },
        f,
        jets,
        heights,
        bed,
        detail,
      );
    }
    crown.geometry.dispose();
    crown.geometry = geometry(
      fans.origins,
      [
        ["arc", fans.arcs, 4],
        ["uv", fans.uv, 2],
        ["crest", fans.crest, 2],
      ],
      fans.indices,
    );
    crown.visible = fans.indices.length > 0;
    veil.geometry.dispose();
    spray.geometry.dispose();
    veil.geometry = geometry(
      vertices,
      [
        ["uv", uv, 2],
        ["stream", stream, 4],
        ["sheet", sheet, 2],
      ],
      indices,
    );
    spray.geometry = geometry(drops, [
      ["launch", launch, 4],
      ["sizePhase", sizePhase, 2],
    ]);
    veil.visible = vertices.length > 0;
    spray.visible = drops.length > 0;
  }
  return { root, set };
}
