// From scene light to the picture. The scene is rendered in linear light with
// room above white; here it is exposed, compressed like a negative and graded.
// `curve` 0 returns the untouched scene, clipped at white.
import { Vector3, Vector4 } from "three";

export const neutral = {
  // Ratio of the two sources in clear daylight. The key carries the picture,
  // the sky only opens the shadows, tinted by what it really is: blue above,
  // the colour of the ground below.
  key: 1,
  fill: 1,
  zenith: 0xe4f3ff,
  ground: 0x93aaad,
  // Stops of exposure, contrast around middle grey, saturation.
  stops: 0,
  contrast: 1,
  saturation: 1,
  // 0 none, 1 negative (AgX), 2 slide (true colours up to a
  // shoulder for the brightest fifth, darks untouched).
  curve: 0,
  // Added to the darkest and to the brightest tones, in display units.
  shadow: [0, 0, 0],
  high: [0, 0, 0],
  // Light that crosses the film, bounces off its back and comes up again around
  // what is very bright, red because the red layer is the last; and the grain.
  halo: 0,
  grain: 0,
};

// Sun and sky of a clear day, shared by every film.
const daylight = {
  key: 2.3,
  fill: 0.8,
  zenith: 0xc2d9ff,
  ground: 0x9a8a74,
  curve: 2,
  halo: 0.11,
  grain: 0.03,
};
// What a place can be shot on. `film` in its state is the position here.
export const films = [
  { name: "Naturale", ...daylight, contrast: 1.12 },
  {
    name: "Diapositiva",
    ...daylight,
    stops: -0.05,
    contrast: 1.3,
    saturation: 1.08,
    shadow: [0, -0.002, 0.006],
    grain: 0.026,
  },
  {
    // A July noon by the sea: clean whites, colours that sing.
    name: "Riviera",
    ...daylight,
    stops: 0.14,
    contrast: 1.17,
    saturation: 1.1,
    shadow: [-0.002, 0, 0.006],
  },
];
export const lookOf = (film) => ({ ...neutral, ...films[film ?? 0] });

export function filmUniforms() {
  return {
    grade: { value: new Vector4(1, 1, 1, 0) },
    shadowTone: { value: new Vector3() },
    highTone: { value: new Vector3() },
    emulsion: { value: new Vector3() }, // halo, grain, moment
  };
}

export function loadFilm(uniforms, look) {
  uniforms.grade.value.set(
    2 ** look.stops,
    look.contrast,
    look.saturation,
    look.curve,
  );
  uniforms.shadowTone.value.fromArray(look.shadow);
  uniforms.highTone.value.fromArray(look.high);
  uniforms.emulsion.value.set(look.halo, look.grain, 0);
}

// AgX (Troy Sobotka's transform, as shipped with three.js) keeps the hue of a
// bright lamp while it burns towards white. The grade works on display values.
export const filmShader = `
#include <tonemapping_pars_fragment>
uniform vec4 grade;
uniform vec3 shadowTone,highTone,emulsion;
float speck(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z)-.5;
}
// Clumps a pixel and a half wide, never a pattern and never the same twice.
float grains(vec2 p,float moment){
  p=p*.72+vec2(37.,17.)*moment;
  vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),
    mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y)+.5*speck(p*1.9+11.);
}
// Compress the peak channel only, so a tint keeps its hue, then let what is far
// above white lose colour as an overexposed film does.
vec3 slide(vec3 v){
  const float start=.72;
  float peak=max(v.r,max(v.g,v.b));
  if(peak<start)return v;
  float d=1.-start;
  float held=1.-d*d/(peak+d-start);
  v*=held/peak;
  return mix(vec3(held),v,1./(.15*(peak-held)+1.));
}
vec3 develop(vec3 light,vec2 at){
  if(grade.w<=0.)return light;
  vec3 v=light*grade.x;
  v=grade.w<1.5?AgXToneMapping(v):slide(v);
  v=pow(max(v,vec3(0.)),vec3(1./2.2));
  const float pivot=.46;
  // An S around the pivot: a toe below, a shoulder above, equal slope between.
  v=clamp(v,0.,1.);
  vec3 toe=pivot*pow(v/pivot,vec3(grade.y));
  vec3 shoulder=1.-(1.-pivot)*pow((1.-v)/(1.-pivot),vec3(grade.y));
  v=mix(toe,shoulder,step(vec3(pivot),v));
  float l=dot(v,vec3(.2126,.7152,.0722));
  v=l+(v-l)*grade.z;
  v+=shadowTone*(1.-smoothstep(0.,.55,l))+highTone*smoothstep(.45,1.,l);
  // It lives in the light as well (enuzzo wants to see some of it there): only
  // deep black and the heart of a lamp are clean.
  float seen=smoothstep(.0,.22,l)*(1.-.55*smoothstep(.62,1.,l));
  v+=emulsion.y*seen*grains(at,emulsion.z);
  // Half a code value of noise: no bands in a dark, smooth gradient.
  float n=fract(52.9829189*fract(dot(at,vec2(.06711056,.00583715))))-.5;
  v=clamp(v+n/255.,0.,1.);
  return pow(v,vec3(2.2));
}
`;
