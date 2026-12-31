import { plateGLSL } from "./plate.mjs";
import { fadeStart } from "../plants/riparian.mjs";
import { columns, radius } from "./pebble-index.mjs";
import { DataTexture, FloatType, RGBAFormat } from "three";

export function pebbleTexture() {
  const empty = new Float32Array(4);
  const map = new DataTexture(empty, 1, 1, RGBAFormat, FloatType);
  map.needsUpdate = true;
  function update(data) {
    const image = data || empty;
    if (map.image.data === image) return;
    const width = data ? columns : 1,
      height = image.length / (width * 4);
    if (map.image.height !== height) map.dispose();
    map.image = { data: image, width, height };
    map.needsUpdate = true;
  }
  return { map, update };
}

export const foothold = `${plateGLSL}
 varying float clastFocal;
 uniform highp sampler2D clasts;
 vec4 clastFetch(int i){
   return texelFetch(clasts,ivec2(i%${columns},i/${columns}),0);
 }
 // Distances in ellipsoid space. The angular diameter of the stone seen
 // from a grain drives the loss of skylight. A separate ray tests whether
 // this grain can see the sun. Keep each term in its own lighting pass.
 vec2 clastLight(vec3 p,vec3 sun,float footprint,float gain){
   if(gain<=0.||textureSize(clasts,0).x==1)return vec2(1.);
   ivec2 cells=ivec2(ceil(plateSpan.xy*4.));
   ivec2 cell=clamp(ivec2(floor((p.xz+plateSpan.xy)*2.)),ivec2(0),cells-1);
   int key=cell.y*cells.x+cell.x;
   vec4 limits=clastFetch(key>>1);
   ivec2 range=ivec2((key&1)==0?limits.xy:limits.zw);
   vec2 blocked=vec2(0.);
   for(int i=range.x;i<range.y;i++){
     int link=int(clastFetch(i>>2)[i&3]);
     int start=abs(link);
     vec4 x=clastFetch(start),y=clastFetch(start+1),z=clastFetch(start+2);
     mat3 axes=mat3(x.xyz,y.xyz,z.xyz);
     vec3 centre=vec3(x.w,y.w,z.w);
     float fade=1.;
     if(link<0){
       float axial=-(viewMatrix*vec4(centre,1.)).z;
       float width=2./length(x.xz);
       fade=smoothstep(${fadeStart.gravel},5.2,width*clastFocal/max(.1,axial));
       if(fade==0.)continue;
       centre.y-=1.76*(1.-fade)/y.y;
     }
     vec3 q=(p-centre)*axes;
     float d=length(q);
     if(d>=${radius})continue;
     float edge=min(.48,footprint*length(y.xyz)*.56);
     float blur=1.-smoothstep(.09,.65,edge);
     float sky=1.-smoothstep(.90-edge,1.52+edge,d);
     vec3 beam=normalize(sun*axes);
     float reach=max(0.,-dot(q,beam));
     float width=.047+.12*reach+edge;
     float umbra=1.-smoothstep(.99-width,.99+width,length(q+beam*reach));
     umbra*=1.-smoothstep(1.98,${radius},d);
     blocked=max(blocked,vec2(umbra,sky)*(fade*blur));
   }
   return vec2(1.)-gain*blocked*vec2(.98,.77);
 }
`;
