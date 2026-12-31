// Thirteen photographed surfaces that every built thing and every rock can wear.
// They say how a point differs from its surroundings, not what colour it is:
// a green wall and a pink one share one plaster. Three are scans from Poly Haven
// (CC0). Made by tools/surfaces.py.
import * as T from "three";
import colourURL from "./surfaces/colour.webp";
import reliefURL from "./surfaces/relief.webp";

const LAYERS = 13;
function stack(data, side) {
  const t = new T.DataArrayTexture(data, side, side, LAYERS);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
async function pixels(url, side) {
  const im = new Image();
  im.src = url;
  await im.decode();
  const c = document.createElement("canvas");
  c.width = side;
  c.height = side * LAYERS;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(im, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height).data;
}

// Until the photographs arrive every surface is even.
export function surfaces(arrived) {
  const even = new Uint8Array(4 * LAYERS);
  for (let i = 0; i < even.length; i++) even[i] = i % 4 === 3 ? 128 : 186;
  const skins = { value: stack(even, 1) };
  const uniforms = { skins, skinned: { value: 0 } };
  let state = "loading",
    gone = false;
  const side = matchMedia("(pointer: coarse)").matches ? 512 : 1024;
  Promise.all([pixels(colourURL, side), pixels(reliefURL, side)])
    .then(([colour, relief]) => {
      if (gone) return;
      for (let i = 3; i < colour.length; i += 4) colour[i] = relief[i - 3];
      skins.value.dispose();
      skins.value = stack(new Uint8Array(colour.buffer), side);
      uniforms.skinned.value = 1;
      state = "here";
    })
    .catch(() => (state = "missing"))
    .finally(() => gone || arrived?.());
  return {
    uniforms,
    get pending() {
      return state === "loading";
    },
    dispose() {
      gone = true;
      skins.value.dispose();
    },
  };
}

// Layers: 0 plaster, 1 wood, 2 stone, 3 fired clay, 4 asphalt, 5 concrete,
// 6 rock, 7 painted metal, 8 dry earth with grass, 9 concrete cast between
// boards, 10 a weathered boardwalk, 11 bark of a cherry, 12 the stains of a
// canal wall, which hang from the coping and repeat only sideways.
export const skin = `
#ifndef SKIN
#define SKIN
uniform highp sampler2DArray skins;
uniform float skinned;
// Metres that one square covers, and how deep its relief goes.
const float skinSpan[12]=float[12](1.6,1.2,1.,.6,1.5,1.5,1.2,.8,2.1,1.8,.74,1.1);
const float skinDeep[12]=float[12](.0045,.0035,.0045,.0025,.006,.0035,.011,.0009,.014,.008,.006,.007);
// Two different places of the same photograph, taking turns along a slow
// drift, so that no stain comes back every metre and a half.
vec4 skinRead(vec2 uv,float layer,float drift,vec2 dx,vec2 dy){
  float k=drift*7.,i=floor(k),f=smoothstep(.3,.7,k-i);
  vec4 a=textureGrad(skins,vec3(uv+fract(vec2(.7548,.5698)*i),layer),dx,dy);
  vec4 b=textureGrad(skins,vec3(uv+fract(vec2(.7548,.5698)*(i+1.)),layer),dx,dy);
  return mix(a,b,f);
}
// x in metres along the wall, y from the coping (0) to the water (1).
vec4 stains(vec2 at){
  vec2 uv=vec2(at.x/4.6,clamp(at.y*.86,.004,.996));
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float k=uv.x*.6,i=floor(k),f=smoothstep(.3,.7,k-i);
  // Every few metres another part of the picture, sometimes mirrored.
  vec2 a=vec2(mod(i,2.)<1.?1.:-1.,.7548*i),b=vec2(-a.x,.7548*(i+1.));
  vec4 one=textureGrad(skins,vec3(uv.x*a.x+a.y,uv.y,12.),dx*vec2(a.x,1.),dy*vec2(a.x,1.));
  vec4 two=textureGrad(skins,vec3(uv.x*b.x+b.y,uv.y,12.),dx*vec2(b.x,1.),dy*vec2(b.x,1.));
  vec4 t=mix(one,two,f);
  return mix(vec4(1.),vec4(t.rgb*2.,2.*t.a),skinned);
}
// rgb multiplies the colour; a is the height in metres. slope is how the
// height changes from this pixel to the next ones, for bumped().
vec4 skinOf(vec2 metres,int layer,float drift,out vec2 slope){
  vec2 uv=metres/skinSpan[layer];
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float l=float(layer),deep=skinDeep[layer]*skinned;
  vec4 c=skinRead(uv,l,drift,dx,dy);
  slope=deep*vec2(skinRead(uv+dx,l,drift,dx,dy).a-c.a,skinRead(uv+dy,l,drift,dx,dy).a-c.a);
  return vec4(mix(vec3(1.),c.rgb*2.,skinned),deep*(c.a-.5));
}
// The same on round things, too small to show the square twice: the three
// sides of the world share it by how much the surface faces each.
vec4 skinRound(vec3 p,vec3 n,int layer){
  vec3 w=pow(abs(n),vec3(4.));
  w/=w.x+w.y+w.z;
  vec3 q=p/skinSpan[layer],dx=dFdx(q),dy=dFdy(q);
  float l=float(layer);
  vec4 c=w.x*textureGrad(skins,vec3(q.zy,l),dx.zy,dy.zy)
    +w.y*textureGrad(skins,vec3(q.xz+.37,l),dx.xz,dy.xz)
    +w.z*textureGrad(skins,vec3(q.xy+.71,l),dx.xy,dy.xy);
  return vec4(mix(vec3(1.),c.rgb*2.,skinned),skinDeep[layer]*skinned*(c.a-.5));
}
// On the ground, where the caller already knows the derivatives.
vec4 skinFlat(vec2 metres,vec2 dx,vec2 dy,int layer,float drift){
  float k=1./skinSpan[layer];
  vec4 c=skinRead(metres*k,float(layer),drift,dx*k,dy*k);
  return vec4(mix(vec3(1.),c.rgb*2.,skinned),skinDeep[layer]*skinned*(c.a-.5));
}
// A normal leaned by a height that changes across the screen (Mikkelsen).
vec3 bumped(vec3 place,vec3 n,vec2 slope){
  vec3 sx=dFdx(place),sy=dFdy(place);
  vec3 r1=cross(sy,n),r2=cross(n,sx);
  float det=dot(sx,r1);
  return normalize(abs(det)*n-sign(det)*(slope.x*r1+slope.y*r2));
}
#endif
`;
