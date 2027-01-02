// What stands far behind the model, out of focus, as when a real one is
// photographed in a garden, by a lake or above a city. A panorama is looked up
// by the direction of the ray, so it turns with the camera, brightens the
// blurred edges of the model and strays in the glass like everything else.
import * as T from "three";
import { skyline } from "./weather.mjs";
import forest from "./skies/forest.webp";
import woods from "./skies/woods.webp";
import meadow from "./skies/meadow.webp";
import lake from "./skies/lake.webp";
import evening from "./skies/evening.webp";
import summer from "./skies/summer.webp";
import sea from "./skies/sea.webp";
import moonlit from "./skies/moonlit.webp";
import roofs from "./skies/roofs.webp";
import city from "./skies/city.webp";
import lane from "./skies/lane.webp";
import dusk from "./skies/dusk.webp";
import workshop from "./skies/workshop.webp";
import sunset from "./skies/sunset.webp";

// Each horizon by day, with a low sun and at night, and how bright it stands
// next to the model. A fourth number turns it once and for all. A third one says where in the picture its sun is: it is
// then turned until that sun stands where ours does. Number 0 is the plain
// colour of the page.
const horizons = [
  null,
  { day: [meadow, 0.85], gold: [lake, 0.7], night: [evening, 0.5] },
  {
    day: [sea, 0.8],
    gold: [sunset, 1.25, 0.202],
    night: [moonlit, 0.62, 0.2565],
  },
  { day: [roofs, 0.16], gold: [lake, 0.7], night: [city, 0.8] },
  { day: [workshop, 1.25], gold: [workshop, 0.7], night: [workshop, 0.035] },
  {
    day: [summer, 0.72],
    gold: [sunset, 1.25, 0.202],
    night: [moonlit, 0.62, 0.2565],
    dusk: [dusk, 0.6, 0.88],
  },
  {
    day: [woods, 1.7],
    gold: [woods, 1.2],
    night: [forest, 1.15, null, 0.5295],
  },
];
export const stages = [
  "Tinta unita",
  "Giardino",
  "Mare",
  "Città",
  "Laboratorio",
  "Mare d’estate",
  "Bosco d’inverno",
];

export const behind = `
uniform sampler2D skyA,skyB,skyLane;
uniform vec4 skyMix; // share of the second, light of each, overcast
uniform vec2 skyTurn;
uniform float staged,skyStreet;
vec3 lit(vec3 v){
  // The picture stops at white; the place it was taken in did not.
  v=pow(v,vec3(2.2));
  float y=max(v.r,max(v.g,v.b));
  return v*(1.+3.*y*y*y*y*y*y);
}
// A few pixels of the picture fill the whole screen: a cubic curve runs through
// them where straight lines would show squares.
vec3 soft(sampler2D sky,vec2 uv){
  vec2 size=vec2(textureSize(sky,0)),p=uv*size-.5,f=fract(p);
  p-=f;
  vec2 g=1.-f,a=g*g*g/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(4.-6.*g*g+3.*g*g*g)/6.,d=f*f*f/6.;
  vec2 s=a+b,t=c+d,u=(p-.5+b/s)/size,v=(p+1.5+d/t)/size;
  return (textureLod(sky,u,0.).rgb*s.x+textureLod(sky,vec2(v.x,u.y),0.).rgb*t.x)*s.y
    +(textureLod(sky,vec2(u.x,v.y),0.).rgb*s.x+textureLod(sky,v,0.).rgb*t.x)*t.y;
}
// Lights out of focus are right for who looks at the model from above. For who
// walks in its streets one of them fills the end of the alley like a moon: down
// there one sees the street go on. One photograph, taken straight along a street,
// stands at the four ends; every second one is mirrored, so that their edges meet.
vec3 lane(vec3 way){
  bool x=abs(way.x)>abs(way.z);
  vec2 level=x?way.xz:way.zx;
  vec2 p=vec2(level.y*sign(level.x),way.y)/max(abs(level.x),1e-4);
  // The gap at the end of an alley is a few degrees wide: the whole picture has
  // to stand in it, far away. Beyond its sides it goes on mirrored.
  vec2 uv=vec2(.5,.43)+.5*p*vec2(1.,1.5)*2.6;
  // Above the picture there is only more of its sky.
  float high=smoothstep(.82,1.05,uv.y);
  vec3 c=textureLod(skyLane,vec2(uv.x,clamp(uv.y,.004,.996)),high*6.).rgb;
  return .68*lit(mix(c,vec3(.262,.204,.25),high));
}
vec3 backdrop(vec3 way,float turn){
  if(skyStreet>.999)return lane(way);
  vec2 uv=vec2(atan(way.z,way.x)/6.2831853+turn,.5+asin(clamp(way.y,-1.,1.))/3.1415927);
  // The seam of the angle is not a seam of the picture: no derivatives there.
  vec3 a=lit(soft(skyA,uv+vec2(skyTurn.x,0.)))*skyMix.y;
  if(skyMix.x>.001)a=mix(a,lit(soft(skyB,uv+vec2(skyTurn.y,0.)))*skyMix.z,skyMix.x);
  float y=dot(a,vec3(.3,.55,.15));
  a=mix(a,vec3(.9,.97,1.05)*mix(y,.62*skyMix.y,.55),.8*skyMix.w);
  return skyStreet>.001?mix(a,lane(way),skyStreet):a;
}
`;

// The same horizon for what mirrors it. Water and glass have no texture unit
// left, and a mirror in a scene this small shows little more than where the
// light and the dark stand: twelve directions at four heights are enough.
const ROUND = 12,
  HIGH = 4;
export const mirrored = `
uniform vec3 around[${ROUND * HIGH}];
uniform float staged;
vec3 aroundAt(float a,int h){
  float i=floor(a),f=a-i;
  f=f*f*(3.-2.*f);
  int k=int(mod(i,${ROUND}.));
  return mix(around[k+${ROUND}*h],around[(k+1)%${ROUND}+${ROUND}*h],f);
}
// The heights are -30, 0, 30 and 60 degrees.
vec3 mirroredSky(vec3 way){
  float a=(atan(way.z,way.x)/6.2831853+.5)*${ROUND}.;
  float h=clamp(asin(clamp(way.y,-1.,1.))/.5235988+1.,0.,${HIGH}.-1.001);
  int k=int(h);
  return mix(aroundAt(a,k),aroundAt(a,k+1),h-float(k));
}
`;
function digest(image) {
  const c = document.createElement("canvas");
  c.width = ROUND;
  c.height = 12;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  // Halving step by step averages; one jump would pick single points.
  let from = image,
    w = image.naturalWidth || image.width,
    h = image.naturalHeight || image.height;
  while (w > 4 * ROUND) {
    const half = document.createElement("canvas");
    half.width = w = Math.max(2 * ROUND, w >> 1);
    half.height = h = Math.max(24, h >> 1);
    half.getContext("2d").drawImage(from, 0, 0, w, h);
    from = half;
  }
  g.drawImage(from, 0, 0, ROUND, 12);
  const { data } = g.getImageData(0, 0, ROUND, 12);
  const out = [];
  for (let k = 0; k < HIGH; k++)
    for (let i = 0; i < ROUND; i++) {
      // Fifteen degrees a row, from the zenith down; two rows a height.
      const sum = [0, 0, 0];
      for (const row of [7 - 2 * k, 8 - 2 * k])
        for (let j = 0; j < 3; j++)
          sum[j] += (data[4 * (row * ROUND + i) + j] / 255) ** 2.2 / 2;
      out.push(sum);
    }
  return out;
}

export function backdrop(repaint) {
  const loaded = {},
    tones = new Map();
  const blank = new T.DataTexture(new Uint8Array([90, 100, 110, 255]), 1, 1);
  blank.needsUpdate = true;
  const load = (url, mips = false) => {
    if (loaded[url]) return loaded[url];
    const texture = new T.TextureLoader().load(url, (t) => {
      tones.set(texture, digest(t.image));
      reflect();
      repaint?.();
    });
    texture.wrapS = mips ? T.MirroredRepeatWrapping : T.RepeatWrapping;
    texture.generateMipmaps = mips;
    texture.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter;
    return (loaded[url] = texture);
  };
  const uniforms = {
    skyA: { value: blank },
    skyB: { value: blank },
    skyMix: { value: new T.Vector4(0, 1, 1, 0) },
    skyTurn: { value: new T.Vector2() },
    staged: { value: 0 },
    skyLane: { value: blank },
    skyStreet: { value: 0 },
  };
  const around = {
    value: Array.from({ length: ROUND * HIGH }, () => new T.Vector3()),
  };
  // As backdrop() in the shader, without the tail of the lights.
  function reflect() {
    const m = uniforms.skyMix.value;
    const a = tones.get(uniforms.skyA.value);
    const b = m.x > 0.001 ? tones.get(uniforms.skyB.value) : a;
    if (!a || !b) return;
    const turn = uniforms.skyTurn.value;
    // The tone of a picture in the direction of a mirror's column.
    const tone = (picture, i, shift) => {
      const u = ((i % ROUND) / ROUND - 0.5 + shift) * ROUND - 0.5,
        k = Math.floor(u),
        row = i - (i % ROUND),
        at = (c) => picture[row + (((c % ROUND) + ROUND) % ROUND)];
      return new T.Vector3(...at(k)).lerp(new T.Vector3(...at(k + 1)), u - k);
    };
    around.value.forEach((v, i) => {
      v.copy(tone(a, i, turn.x)).multiplyScalar(m.y);
      v.lerp(tone(b, i, turn.y).multiplyScalar(m.z), m.x);
      const y = 0.3 * v.x + 0.55 * v.y + 0.15 * v.z;
      const veil = y + (0.62 * m.y - y) * 0.55;
      v.lerp(new T.Vector3(0.9 * veil, 0.97 * veil, 1.05 * veil), 0.8 * m.w);
    });
  }
  return {
    uniforms,
    // How far down in the streets of a town the eye is, at night.
    descend(share) {
      if (share > 0) uniforms.skyLane.value = load(lane, true);
      uniforms.skyStreet.value = tones.has(uniforms.skyLane.value) ? share : 0;
    },
    mirror: { around, staged: uniforms.staged },
    set(stage, light, sun) {
      const horizon = horizons[stage];
      uniforms.staged.value = horizon ? 1 : 0;
      if (!horizon) return;
      const share = skyline(light);
      if (!horizon.dusk) {
        share.night += share.dusk;
        share.dusk = 0;
      }
      const [a, b] = ["day", "gold", "night", "dusk"].sort(
        (x, y) => share[y] - share[x],
      );
      uniforms.skyA.value = load(horizon[a][0]);
      const both = share[b] > 0.001;
      if (both) uniforms.skyB.value = load(horizon[b][0]);
      const turned = ([, , at, fixed = 0]) =>
        at == null || !sun
          ? fixed
          : at - Math.atan2(sun.z, sun.x) / (2 * Math.PI);
      uniforms.skyTurn.value.set(turned(horizon[a]), turned(horizon[b]));
      uniforms.skyMix.value.set(
        both ? share[b] / (share[a] + share[b]) : 0,
        horizon[a][1],
        horizon[b][1],
        // Clouds pass over a landscape, not over a room.
        stage === 4 || share.night + share.dusk > 0.5 ? 0 : light.cloud,
      );
      reflect();
    },
  };
}
