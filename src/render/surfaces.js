// Forty photographed surfaces that every built thing and every rock can wear.
// They say how a point differs from its surroundings, not what colour it is:
// a green wall and a pink one share one plaster. Some are scans from Poly Haven
// (CC0). Made by tools/surfaces.py.
import * as T from "three";
import colourURL from "./surfaces/colour.webp";
import reliefURL from "./surfaces/relief.webp";

// The last two are empty.
const LAYERS = 42;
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
  // Three columns, read downwards. One square at a time: a canvas has limits.
  const rows = Math.ceil(LAYERS / 3),
    size = im.naturalWidth / 3;
  const out = new Uint8Array(side * side * 4 * LAYERS);
  const c = document.createElement("canvas");
  c.width = c.height = side;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  for (let i = 0; i < LAYERS; i++) {
    const x = Math.floor(i / rows) * size,
      y = (i % rows) * size;
    g.drawImage(im, x, y, size, size, 0, 0, side, side);
    out.set(g.getImageData(0, 0, side, side).data, i * side * side * 4);
  }
  return out;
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
      skins.value = stack(colour, side);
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
// canal wall, which hang from the coping and repeat only sideways, 13 what rain
// has written on a house wall, 14 sprayed stucco, 15 blackened boards under
// battens, 16 corrugated iron, 17 glazed tiles, 18 cedar planks,
// 19 pavement slabs, six by six, 20 worn floorboards, 21 terrazzo, 22 small
// rounded tiles, 23 the slats of a rolling shutter, 24 worn road paint, whose
// alpha says where the coat is whole, 25 cracks and trenches of an old street,
// 26 rust on sheet iron, 27 a coarser asphalt, 28 painted plaster worn by the sun,
// 29 stone in mortar, 30 a roof of slates, 31 one of red tiles, 32 plaster that
// comes off, 33 stones that come through it, 34 and 35 the whole front of a house,
// sound and poor, where alpha says what has lost its paint, 36 snow as it fell, 37 broken
// snow, 38 asphalt with snow in its pores, 39 painted boards. From 15 on the pattern
// has a step of its own and most are never mixed with themselves.
export const skin = `
#ifndef SKIN
#define SKIN
uniform highp sampler2DArray skins;
uniform float skinned;
// Metres that one square covers, and how deep its relief goes.
const float skinSpan[42]=float[42](1.6,1.2,1.,.6,1.,1.5,1.2,.8,2.1,1.8,.74,1.1,4.6,3.,1.8,1.82,2.7,.95,1.13,1.8,1.2,2.,1.3,2.,1.,3.,1.6,2.,2.3,2.4,2.4,2.5,1.5,2.3,10.,10.,2.,2.,2.,1.57,1.,1.);
const float skinDeep[42]=float[42](.0045,.0035,.0045,.0025,.0018,.0035,.011,.0009,.014,.008,.006,.007,0.,0.,.006,.016,.02,.005,.005,.007,.003,.0012,.005,.014,0.,.004,.0012,.002,.004,.03,.014,.045,.016,.03,0.,0.,.03,.05,.006,.016,0.,0.);
// Two different places of the same photograph, taking turns along a slow
// drift, so that no stain comes back every metre and a half.
vec4 skinRead(vec2 uv,float layer,float drift,vec2 dx,vec2 dy){
  if(layer>14.5&&(layer<23.5||abs(layer-25.)<.5||(layer>29.5&&layer!=32.&&(layer<35.5||layer>38.5))))return textureGrad(skins,vec3(uv,layer),dx,dy);
  float k=drift*7.,i=floor(k),f=smoothstep(.3,.7,k-i);
  vec4 a=textureGrad(skins,vec3(uv+fract(vec2(.7548,.5698)*i),layer),dx,dy);
  vec4 b=textureGrad(skins,vec3(uv+fract(vec2(.7548,.5698)*(i+1.)),layer),dx,dy);
  if(layer==29.){
    // Rubble stones stay whole where two parts of the picture meet, and the
    // one pale stone of the sample does not come back every three metres.
    f=smoothstep(.46,.54,k-i+.6*(b.a-a.a));
    a.rgb=min(a.rgb,vec3(.6)); b.rgb=min(b.rgb,vec3(.6));
  }
  return mix(a,b,f);
}
// A picture that hangs from the top of a wall.
vec4 hung(vec2 uv,float layer){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float k=uv.x*.6,i=floor(k),f=smoothstep(.3,.7,k-i);
  // Every few metres another part of the picture, sometimes mirrored.
  vec2 a=vec2(mod(i,2.)<1.?1.:-1.,.7548*i),b=vec2(-a.x,.7548*(i+1.));
  vec4 one=textureGrad(skins,vec3(uv.x*a.x+a.y,uv.y,layer),dx*vec2(a.x,1.),dy*vec2(a.x,1.));
  vec4 two=textureGrad(skins,vec3(uv.x*b.x+b.y,uv.y,layer),dx*vec2(b.x,1.),dy*vec2(b.x,1.));
  vec4 t=mix(one,two,f);
  return mix(vec4(1.),vec4(t.rgb*2.,2.*t.a),skinned);
}
// The front of a whole house, its foot on the lower edge of the picture. Both
// ways it is mirrored where it ends, so it has no seam.
vec4 fronted(vec2 at,float layer){
  vec2 uv=at/10.,dx=dFdx(uv),dy=dFdy(uv);
  uv=abs(mod(uv+1.,2.)-1.);
  return mix(vec4(.5,.5,.5,0.),textureGrad(skins,vec3(uv.x,1.-uv.y,layer),dx,dy),skinned);
}
// x in metres along the wall, y from the coping (0) to the water (1).
vec4 stains(vec2 at){return hung(vec2(at.x/4.6,clamp(at.y*.86,.004,.996)),12.);}
// Rain on a house: runs of true length at the top; at the foot, where the wall
// stands on the street, damp of true height.
vec4 rained(float along,float up,float tall,bool street){
  float down=tall-up,y=min(down/3.,.8);
  if(street)y=mix(down/3.,1.-up/3.,smoothstep(.3,.7,down/tall));
  return hung(vec2(along/3.,clamp(y,.004,.996)),13.);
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
// Slabs of thirty centimetres laid along a street: each place takes one of the
// thirty-six of the scan, so the pavement never repeats. The last number is a
// chance of its own for every slab.
vec4 slabs(vec2 metres,vec2 dx,vec2 dy,out float chance){
  vec2 at=metres/.3,cell=floor(at);
  vec3 r=fract(cell.xyx*vec3(.1031,.103,.0973)); r+=dot(r,r.yzx+33.33);
  chance=fract((r.x+r.y)*r.z);
  vec2 one=floor(6.*fract((r.xx+r.yz)*r.zy));
  vec4 c=textureGrad(skins,vec3((one+at-cell)/6.,19.),dx/1.8,dy/1.8);
  return vec4(mix(vec3(1.),c.rgb*2.,skinned),skinDeep[19]*skinned*(c.a-.5));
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
