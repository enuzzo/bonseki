import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from "three";
import { foamTile } from "./foam-tile.mjs";

// A separate array only for water. All the existing non-water materials
// keep their RGBA8 sampler. Never share mip filtering across layers.
export function swellPatterns(noise, coast = false) {
  let data = noise;
  if (coast) {
    data = new Uint8Array(3 * noise.length);
    data.set(noise);
    data.set(foamTile(), noise.length);
  }
  const map = new DataArrayTexture(data, 256, 256, coast ? 3 : 1);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// WebGL2 has 16 fragment texture units on the target GPU. Keep the
// existing random field as layer 0. Mip levels are independent per layer.
export const seaLookups = `
 uniform highp sampler2DArray seaPatterns;
 vec4 seaNoise(vec2 uv){return texture(seaPatterns,vec3(uv,0.));}
 vec4 seaNoise(vec2 uv,float lod){return textureLod(seaPatterns,vec3(uv,0.),lod);}
`;

// Pass in an undisturbed pixel footprint. Warping the coordinates and then
// deriving them inside a shoreline branch gives seams and flashing highlights.
export const foamOptics = `
void beachWash(inout vec3 col,inout float foam,vec2 q,vec3 sight,float footprint,
 float column,float pitch,float influence,float stage,float phase,float energy,float lux,vec2 axis,
 vec4 pores,float grain,float lift){
   // The top of an object that displaces the sand is above the floor.
   // The optical distance changes along its flank. Use that information
   // to turn the flow and leave the crown dry at low water.
   float skin=1.-smoothstep(.005,.062,column);
   float solid=smoothstep(.011,.058,lift)*(1.-smoothstep(.028,.155,column));
   float micro=1.-smoothstep(.004,.024,footprint);
   // Convert optical thickness to an approximate distance from the
   // contact. This keeps a film on a very flat beach narrow in metres.
   float slope=clamp(.055+.90*pitch,.083,.9);
   float path=column/slope;
   float advancing=.5+.5*cos(phase);
   float back=(1.-advancing)*(.25+.75*stage);
   float chase=.038*sin(phase)+.014*sin(phase*2.-.72);
   vec2 travel=axis*(chase+back*.016);
   vec2 wind=q+travel*(.46-.31*solid);
   vec4 eddy=seaNoise((wind*39.4+.41*pores.a)/256.,log2(max(1.,36.*footprint)));
   float lobe=smoothstep(.22,.74,.57*pores.a+.21*grain+.22*eddy.g);
   float swell=mix(.56,1.56,eddy.b);
   float ease=mix(.013,.010,solid)*swell;
   float lineDistance=abs(path-ease*(.36+.56*lobe+.31*eddy.a));
   float width=ease*(.51+1.22*lobe+.33*eddy.r)+.59*footprint;
   float line=1.-smoothstep(.0,width,lineDistance);
   // Follow the excursion of the wash. Cells in contact with stone
   // travel less than those in front. Eddies wrinkle the drawn films.
   vec2 p=q+travel*(.88-.62*solid)+.060*(pores.xy-.5);
   vec4 lace=textureLod(seaPatterns,vec3(p*1.03,2.),max(.0,log2(max(.01,218.*footprint))));
   float fold=mix(lace.a,1.-smoothstep(.009,.17,lace.r),.34);
   float slab=smoothstep(.23,.82,foam+.24*(pores.z-.5));
   float vents=smoothstep(.18,.69,lace.r+.31*(lace.g-.5)+.34*(pores.g-.5));
   float matting=clamp(.084+.8*slab-1.11*vents+.38*fold,.012,1.);
   float envelope=smoothstep(.0,.32,foam);
   float air=energy*clamp(.74*line+.33*fold+.21*stage,.0,1.2);
   float mist=foam*matting*.86+air*envelope*.36;
   float flange=energy*line*(.36+.44*solid+.19*stage)*(.11+.68*eddy.r+.3*lobe);
   float dispersal=1.-smoothstep(.0,.0013,column);
   mist=mix(mist,air*.043+min(foam,.32)*matting*.39,solid);
   float thickness=mix(.30,1.,smoothstep(.23,.68,.37*eddy.r+.51*pores.g+.12*grain));
   float tail=(1.-smoothstep(.012,.049,path))*solid;
   float wetTail=energy*tail*smoothstep(.32,.68,.59*pores.y+.41*eddy.g);
   float white=min(.88,(mist*thickness+flange+.49*wetTail)*(1.-dispersal));
   float gloss=0.;
   if(micro>.0 && white>.001) {
      // At the last few centimetres the rounded films carry a reflection.
      // Their centres expose the actual refracted scene under the foam.
      vec2 u=(wind+.015*(pores.xy-.5)+.0053*(eddy.rb-.5)) * 5.3;
      vec4 cap=textureLod(seaPatterns,vec3(u,1.),log2(max(1.,847.*footprint)));
      float large=1.-smoothstep(.18,.62,.65*pores.b+.35*eddy.g);
      float lod=log2(max(1.,2410.*footprint));
      vec4 small=textureLod(seaPatterns,vec3(mat2(1.82,-2.14,2.14,1.82)*u,1.),lod);
      float mid=(.31+.69*large)*smoothstep(.23,.88,cap.a+cap.r*.8);
      float pore=mix(small.r,.71*cap.r+.29*small.r,mid);
      pore*=mix(.53,1.24,cap.r);
      cap=mix(small,cap,mix(.09,.89,large));
      vec2 normal=cap.gb*2.-1.;
      vec3 dome=normalize(vec3(normal.x,sqrt(max(.05,1.-dot(normal,normal))),normal.y));
      float splint=max(.0,dot(dome,normalize(sun+sight+vec3(.0,.0001,.0))));
      float gleam=pow(splint,45.)*cap.a;
      gloss=white*micro*cap.a*(.03+3.04*gleam)*(.31+.69*day);
      white=clamp(white*mix(1.,.04+1.72*pore,micro),0.,.95);
   }
   float fade=influence*(1.-smoothstep(.026,.078,footprint));
   float wet=(.16*skin+.42*solid)*(.41+.59*stage);
   float stripe=(.5+.5*pores.r)*exp(-lineDistance*530.);
   gloss+=stripe*(.086+.15*eddy.b)*energy*(1.-dispersal);
   col=col*mix(vec3(1.),vec3(1.04,.89,.77)*(1.-wet),fade*(1.-smoothstep(.06,.27,column)))
          +vec3(1.,.98,.93)*lux*gloss*fade;
   foam=mix(foam,white,fade);
}
`;
