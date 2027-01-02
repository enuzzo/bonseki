// What shines needs something to mirror. Where a vehicle stands the place is
// photographed once in all six directions, and its paint, chrome and glass read
// that picture. The picture is laid on the walls of a room as large as the
// street, so a sign slides along the body when the eye moves, as it should.
import * as T from "three";
import { frame } from "../streets/lot.mjs";

const SIZE = 512, // wet paint is a sharp mirror
  EYE = 0.95, // about the height of a bonnet
  TALL = 8,
  FAR = 14;

// How far the eye reaches along each axis before it meets a house.
export function roomAt(x, y, z, houses = []) {
  const lots = houses.filter((h) => !h.stair).map((h) => frame(h));
  const reach = (dx, dz) => {
    let d = 0.5;
    while (d < FAR && !lots.some((f) => f.covers(x + dx * d, z + dz * d, 0)))
      d += 0.1;
    return d;
  };
  return {
    at: new T.Vector3(x, y + EYE, z),
    low: new T.Vector3(x - reach(-1, 0), y, z - reach(0, -1)),
    high: new T.Vector3(x + reach(1, 0), y + TALL, z + reach(0, 1)),
  };
}

export const mirrorUniforms = () => ({
  mirrorAt: { value: new T.Vector3() },
  mirrorLow: { value: new T.Vector3() },
  mirrorHigh: { value: new T.Vector3() },
  mirrorReady: { value: 0 },
});

// In place of three's own reading of an environment: the same filtered picture,
// but seen from the point that mirrors it. `propP` is that point.
export const mirrorGLSL = `
uniform vec3 mirrorAt,mirrorLow,mirrorHigh; uniform float mirrorReady;
#ifdef ENVMAP_TYPE_CUBE_UV
vec3 roomLight(vec3 way,float rough){
  vec3 wall=max((mirrorLow-propP)/way,(mirrorHigh-propP)/way);
  float d=max(0.,min(wall.x,min(wall.y,wall.z)));
  return textureCubeUV(envMap,propP+way*d-mirrorAt,rough).rgb*envMapIntensity*mirrorReady;
}
vec3 getIBLIrradiance(const in vec3 normal){return vec3(0.);}
vec3 getIBLRadiance(const in vec3 viewDir,const in vec3 normal,const in float rough){
  vec3 way=normalize(mix(reflect(-viewDir,normal),normal,rough*rough));
  return roomLight(inverseTransformDirection(way,viewMatrix),rough);
}
// The lacquer over the paint, and the water over the lacquer: a mirror of its
// own, as sharp as glass whatever the paint under it does. At night a wet car
// is mostly this, black glass with the signs of the street drawn along it.
vec4 lacquer(vec3 eyeward,vec3 normal,float rough){
  float back=.05+.95*pow(1.-clamp(dot(eyeward,normal),0.,1.),5.);
  return vec4(roomLight(inverseTransformDirection(reflect(-eyeward,normal),viewMatrix),rough)*back,back);
}
#else
vec4 lacquer(vec3 eyeward,vec3 normal,float rough){return vec4(0.);}
vec3 roomLight(vec3 way,float rough){return vec3(0.);}
vec3 getIBLIrradiance(const in vec3 normal){return vec3(0.);}
vec3 getIBLRadiance(const in vec3 viewDir,const in vec3 normal,const in float rough){return vec3(0.);}
#endif
`;

// Drops that stand on paint and on glass: how the surface leans inside one, and
// whether there is one at all. Far away they are finer than a pixel and go.
export const beadGLSL = `
vec3 beadAt(vec2 p,float cell,float amount){
  vec2 q=p/cell,i=floor(q);
  float px=max(fwidth(q.x),fwidth(q.y));
  if(px>.9)return vec3(0.);
  vec3 k=fract(vec3(i.xyx)*vec3(.1031,.1030,.0973)); k+=dot(k,k.yzx+33.33);
  vec3 h=fract((k.xxy+k.yzz)*k.zyx);
  if(h.z>amount)return vec3(0.);
  float r=.16+.26*fract(h.z*57.3);
  vec2 d=(q-i-.5-(h.xy-.5)*(1.-2.*r))/r;
  float l=length(d*vec2(1.,.86));
  return vec3(d,1.-smoothstep(1.-px/r,1.,l))*(1.-smoothstep(.45,.9,px));
}
// Two sizes of drop on the plane the surface faces most.
vec3 beads(vec3 p,vec3 up,float amount,out vec3 along,out vec3 across){
  vec3 a=abs(up); vec2 s;
  if(a.y>.72){s=p.xz;along=vec3(1.,0.,0.);across=vec3(0.,0.,1.);}
  else if(a.x>a.z){s=p.zy;along=vec3(0.,0.,1.);across=vec3(0.,1.,0.);}
  else{s=p.xy;along=vec3(1.,0.,0.);across=vec3(0.,1.,0.);}
  vec3 big=beadAt(s,.021,amount*.62),small=beadAt(s+7.3,.0085,amount*.9);
  return big.z>.02?big:small;
}
`;

// Takes the six pictures and filters them for every roughness.
export function photograph(r, scene, room, hidden) {
  const cube = new T.WebGLCubeRenderTarget(SIZE, { type: T.HalfFloatType }),
    eye = new T.CubeCamera(0.05, 90, cube),
    seen = hidden.map((m) => m.visible),
    old = r.getRenderTarget();
  eye.position.copy(room.at);
  for (const m of hidden) m.visible = false;
  let filter = null;
  try {
    eye.update(r, scene);
    filter = new T.PMREMGenerator(r);
    return filter.fromCubemap(cube.texture);
  } finally {
    hidden.forEach((m, i) => (m.visible = seen[i]));
    filter?.dispose();
    cube.dispose();
    r.setRenderTarget(old);
  }
}
