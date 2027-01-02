import { plateGLSL, plateIn } from "../land/plate.mjs";
import { raking, gardenPigment, gardenNormals } from "../render/raking";
import { festival, kanbanRows } from "../shops/mise.mjs";
import { kanban } from "../shops/kanban";
import { pantry } from "../shops/pantry";
import { kitchenLight } from "../shops/kitchen-light";
import { airborne } from "../air/plumes";
import { arcadeScreens } from "../shops/arcade-screens";
import { litPlane } from "../render/lit-plane";
import { lampLit } from "../render/lamps.js";
import { gleamGLSL } from "../render/gleam.mjs";
import { snowSheet } from "../weather/roof-snow.mjs";
import { blanketMaterial } from "../weather/roof-blanket.js";
import { winter, seasons } from "../weather/winter";
import { thinOut } from "../render/farDetail.js";
import * as T from "three";
import { throughWater } from "../water/refraction.mjs";
import { beacons } from "./beacon";
import { roomVertex, roomView } from "./rooms.js";
import { skin } from "../render/surfaces.js";
import { mirrored } from "../render/backdrop.js";
import { poolShape, poolWater } from "./pool.js";
import { flames } from "../props/flames.js";
import { burner } from "./coast-house.mjs";

// A single program for masonry, metalwork, wet clay tiles, a lit screen
// or glass in front of a recessed room. The timber grain follows each beam.
const glassBeads = `
      vec2 glassBeads(sampler2D pattern,vec2 p,vec3 V,float strength){
        vec4 salt=textureLod(pattern,(floor(p)+.5)/256.,0.);
        float radius=.024+.129*salt.b*salt.b;
        vec2 d=fract(p)-(.16+.68*salt.rg);
        d.y*=.874-.29*salt.b;
        float px=max(.006,.55*length(fwidth(p)));
        float focus=1.-smoothstep(.087,.286,px);
        float mask=focus*smoothstep(.56,1.02,salt.a+.154*strength);
        float wet=1.-smoothstep(radius-px,radius+px,length(d));
        vec2 shine=d-radius*vec2(.31*V.x-.24,.397-.137*V.y);
        float spark=1.-smoothstep(.0,.54*radius+px,length(shine));
        float edge=(1.-smoothstep(.01,.027+px,abs(length(d)-radius*.84)))*smoothstep(.002,.059,-d.y);
        return vec2(wet*.361,spark*.76+edge*.216)*mask;
      }
`;
const cover = `
${glassBeads}
${skin}
${mirrored}
varying vec4 faceUV;
varying vec3 houseP;
varying vec4 toLampA,toLampB;
uniform sampler2D patina, footing, roomPools, groundWays;
uniform float graniteNearby;
uniform vec3 heavens, keySun;
uniform float seaside,beam,daylight,lampHour, overcast, seaLine,litRooms,rootShade,lanterns;
uniform float ageing,wetWeather;
// Inverse square away from the core. Cut off above the porch fascia and
// use the actual surface normal, including the underside of the eaves.
vec3 lanternFalloff(vec4 l,vec3 n,vec3 tint){
 if(l.w<.01)return vec3(0.);
 float d2=dot(l.xyz,l.xyz);
 float extent=l.w*7.7;
 float radius=clamp(1.-pow(d2/(extent*extent),2.),0.,1.);
 float cosine=clamp(dot(n,l.xyz)*inversesqrt(d2+.008),0.,1.);
 float shade=smoothstep(-.64,-.42,l.y)*smoothstep(-.06,.08,cosine);
 float diffuse=(.05+.95*cosine)*shade*radius*radius;
 return tint*diffuse*(l.w*1.83)/(d2+.122);
}
float mhash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1021,.0983));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
// p.x follows the member, metres. Bend the early and late wood around
// a branch rather than printing dark circles across the grain.
float board(vec2 p,float seed,out float silver,out vec3 fibre){
  vec2 shift=vec2(11.9,22.64)*seed;
  vec2 cell=vec2(p.x*.51+seed,p.y*6.9);
  vec2 idx=floor(cell);
  float drift=mhash(idx+seed);
  vec2 offset=fract(cell)-vec2(.21+.58*drift,.32+.33*mhash(idx.yx+seed*3.1));
  float r2=dot(offset*vec2(12.,5.8),offset*vec2(12.,5.8));
  float knot=exp(-r2)*smoothstep(.15,.63,drift);
  float t=p.y+seed+(.023*offset.y-.003)*knot+.004*sin(3.1*p.x+15.*p.y+12.*seed);
  vec2 uv=vec2(p.x,t);
  vec3 sap=texture2D(patina,(uv*vec2(2.6,43.)+shift)/256.).rgb-.5;
  fibre=texture2D(patina,(uv*vec2(4.9,212.)+shift)/256.).rgb-.5;
  float sector=t*87.+.39*sap.g+.175*sin(4.*p.x+58.*t+seed*12.);
  float aa=1.-smoothstep(.19,.69,fwidth(t)*87.);
  float growth=.063*cos(sector*6.283)+.037*sin(15.*sector);
  float cut=smoothstep(.22,.45,fibre.r)*smoothstep(.1,.36,sap.r);
  silver=clamp(.17+.37*seed+.81*sap.r+.54*fibre.b+.09*knot,0.,1.);
  return (.973+.32*sap.b+.167*fibre.g+growth*aa-.61*knot-.67*cut*ageing);
}
// A paper screen, lit from the room or from the street.
vec3 paperView(vec3 n,vec2 uv,float seed,vec3 incident,vec3 spill) {
 vec3 horiz=normalize(vec3(n.z,0.,-n.x)+vec3(.00001));
 float sill=smoothstep(.0,.018,min(uv.x,1.-uv.x))*smoothstep(.0,.016,min(uv.y,1.-uv.y));
 float warm=1.-smoothstep(.05,.81,lampHour);
 // Exterior illumination and transmission from the room are separate.
 // The position and size of the soft source vary between rooms.
 vec2 paperP=vec2(dot(houseP,horiz),houseP.y);
 vec3 fibre=texture2D(patina,paperP*.52).rgb-.5;
 vec2 fleck=texture2D(patina,paperP*.056).rg-.5;
 float grain=.985+dot(fibre,vec3(.105,.066,.082))+.052*fleck.y;
 float cover=.37+.57*(1.-smoothstep(.13,1.13,uv.y));
 cover*=.83+.17*smoothstep(.0,.13,min(uv.x,1.-uv.x));
 vec3 bounce=vec3(.035,.026,.014)*daylight*(1.-uv.y);
 vec3 reflectedPaper=(cover*incident*vec3(.79,.71,.548)+bounce)*(.80+.19*seed);
 vec2 source=vec2(.22+.58*fract(7.43*seed),.38+.36*fract(2.62*seed));
 vec2 shift=(uv-source)*vec2(.95,1.11);
 float glow=1./(1.+(5.+10.*seed)*dot(shift,shift));
 // Broad shadows of furniture just behind the screen, softened in the
 // paper. Never move a screen-space light with the eye.
 float floorShadow=.59+.41*smoothstep(.04,.44,uv.y+.088*sin(6.7*uv.x+18.*seed));
 float slit=1.-.24*(1.-smoothstep(.03,.22,abs(uv.x-.91*seed)));
 vec3 amber=mix(vec3(1.,.345,.088),vec3(1.,.627,.264),fract(seed*4.156));
 vec3 through=litRooms*warm*amber*(.023+.94*smoothstep(.18,.48,seed))
          *(.20+1.12*glow+.12*seed)*floorShadow*slit;
 return grain*(.74+.26*sill)*(reflectedPaper+through+spill*.34);
}
${roomView}
`;
const pigment = `
#include <color_fragment>
float kind=floor(faceUV.z+.5), key=faceUV.w;
bool quay=kind==73.;
if(quay)kind=43.;
bool wetCap=kind==66., outdoorCase=kind==67., ceiling=kind==69., stepped=kind==72.;
if(ceiling)kind=14.;
if(stepped)kind=10.;
if(wetCap||outdoorCase)kind=7.;
bool walled=kind>75.5&&kind<80.5;
// What lies on the floor of a shop, or closes it.
bool laid=kind>80.5&&kind<84.5;
bool village=kind>85.5&&kind<89.5;
vec2 p=faceUV.xy;
// The grain runs in the plane of the wall. One oblique cut for all of them
// drew it into diagonal streaks on every wall that faces sideways.
vec3 facet=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
vec3 grainP=facet.x>max(facet.y,facet.z)?houseP.zyx:houseP;
vec3 pat=texture2D(patina,(grainP.xy+grainP.zz*vec2(.65,-.76))*.078).rgb-.5;
vec3 darkPat=texture2D(patina,(houseP.xz+houseP.yy*vec2(.89,-1.147))*.011).rgb-.5;
float w=length(fwidth(houseP));
if(kind==5.)diffuseColor.rgb=vec3(.8);
float value=.955+.079*((kind==21.||kind==24.||key>1.)?.5:key)+dot(pat,vec3(.113,.084,.093))+.122*darkPat.y;
float groove=0.;
float shine=1.;
// The same stone is seen on a vertical shaft, on the top of a sill
// and on a curved roof. Two oblique cuts avoid dragging a pavement
// field up the wall. Neither cut depends on the viewer.
if(kind==43. || kind==44.){
 vec2 a=houseP.xz+houseP.y*vec2(.704,-.711);
 vec2 b=houseP.zy+houseP.x*vec2(-.523,.852);
 vec3 grain=texture2D(patina,a*.972).rgb-.5;
 vec3 inclusions=texture2D(patina,b*2.613).rgb-.5;
 float pits=smoothstep(.204,.451,grain.z+pat.y*.174+inclusions.g*.43);
 float dust=grain.x*.48+grain.y*.34+inclusions.r*.55+inclusions.z*.52;
 if(kind==43.){
    float chips=smoothstep(.216,.407,grain.b*.6+inclusions.b+.28*pat.r);
    float cover=smoothstep(.12,.38,.7*darkPat.y+.36*pat.r+.2*grain.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.157,.176,.079),.64*cover*ageing);
    value*=max(.136,.99+.33*pat.r+.25*darkPat.z+dust-.4*pits+.37*chips);
    shine=.25+1.33*wetWeather;
 }else{
    // Unglazed clay, slight marks left by a hand at the wheel.
    float lathe=sin(houseP.y*1723.+pat.y*1.12)*(1.-smoothstep(.0008,.0032,w));
    value*=max(.12,.96+.29*pat.z+.36*darkPat.y+.53*dust-.27*pits+.089*lathe);
    shine=.41+1.07*wetWeather;
 }
}else if(kind==45.||kind==46.){
 // Fresh petals and pinnae. A little light transmits through the
 // thin surface. The flaring petal is darkest near the throat.
 if(kind==45. && diffuseColor.b>diffuseColor.g*.85){
    float throat=1.-smoothstep(.0,.79,p.y);
    float edge=smoothstep(.526,1.,p.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.535,.027,.134),throat*.67);
    diffuseColor.rgb+=edge*vec3(.073,.092,.093);
 }
 vec3 freckles=texture2D(patina,houseP.xz*1.972+houseP.y).rgb-.5;
 value*=1.+.294*pat.g+.17*freckles.r+.113*freckles.b;
 shine=.31+wetWeather*.62;
}else if(kind==1.||kind==14.||kind==19.||kind==30.||kind==40.){
  if(kind==14.){
    float b=p.x*6.9;
    value*=.882+.212*mhash(vec2(floor(b),key));
    value*=1.-.41*(1.-smoothstep(.018,.056+fwidth(b),min(fract(b),1.-fract(b))))*(1.-smoothstep(.13,.74,fwidth(b)));
    p=p.yx;
  }
  float silver;
  vec3 fibres;
  value*=board(p,key,silver,fibres);
  float facing=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
  float air=clamp(.32+.45*max(facing,0.)+.47*darkPat.y+.22*pat.r,.17,1.);
  float exposure=ageing*air;
  float damp=1.-smoothstep(-.072,.53,houseP.y-seaLine+.119*darkPat.r+.07*pat.r);
  float fade=clamp((silver*1.14+.15)*exposure*(1.-damp),0.,.86);
  float luma=dot(diffuseColor.rgb,vec3(.39,.5,.11));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.893,.765)*(.099+.74*luma),fade);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.49,.38),damp*(.58+.42*ageing));
  if(kind==19.){
    // Weathered boards and piles only. Fade fissures below pixel size.
    float closeGrain=1.-smoothstep(.007,.032,w);
    float split=smoothstep(.12,.38,fibres.x+.31*darkPat.y);
    float crust=1.-smoothstep(.017,.117,abs(houseP.y-seaLine-.054+.087*pat.z+.045*darkPat.r));
    value*=max(.35,1.+ageing*closeGrain*(.77*fibres.g-.64*split+.55*(silver-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.119,.052),
      ageing*crust*clamp(.65+pat.g,0.,1.));
  }
  value*=1.-wetWeather*air*.29;
  shine=1.+wetWeather*(.35+air*2.7)+damp*1.6;
  value*=.955+.131*darkPat.x;
  value*=1.-.142*(1.-smoothstep(.005,.061,min(abs(p.x),abs(p.y))));
}else if(kind==11.){
  vec2 aa=fwidth(p);
  vec2 q=vec2(p.x,p.y+.029*(mhash(vec2(floor(p.x),key))-.5));
  float salt=mhash(floor(q)+key*14.);
  float tint=mhash(floor(q)+vec2(4.7,key*11.));
  float across=1.-smoothstep(.16,1.08,aa.x);
  float along=1.-smoothstep(.065,.68,aa.y);
  float overlap=1.-smoothstep(.006,.069+aa.y*.51,1.-fract(q.y));
  float lip=(1.-smoothstep(.005,.046+aa.y*.5,fract(q.y)));
  float channel=1.-smoothstep(.005,.045+aa.x*.5,abs(fract(q.x)-.28));
  float wash=smoothstep(.32,.68,fract(q.x))*(1.-smoothstep(.68,.95,fract(q.x)));
  value*=(.961+.068*key+across*along*.31*(salt-.5))*
    (1.-.086*wash-.43*channel*across+along*(.27*lip-.68*overlap));
  diffuseColor.rgb*=mix(vec3(1.13,1.026,.958),vec3(.858,.984,1.125),mix(.5,tint,across*along));
  float rough=clamp((.69*pat.r+.51*darkPat.r+.27*tint+.48*salt)*ageing,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.108,.095),rough*rough*.62);
  value*=1.-wetWeather*(.33-.19*rough);
  shine=(2.2+1.9*salt+wetWeather*6.2)*(1.-rough*.62);
}else if(kind==3.){
  float pitch=.184;
  float b=p.x/pitch+key;
  float rip=min(fract(b),1.-fract(b));
  float aa=1.-smoothstep(.16,1.02,fwidth(b));
  float salt=mhash(vec2(floor(b),floor(p.y+.001)+key));
  float rib=1.-smoothstep(.015,.072+fwidth(b)*.36,rip);
  value*=(.85+.29*salt)*(.955+aa*(.08*cos(6.283*b)-.34*rib));
  value*=1.-.21*smoothstep(.115,.242,fract(p.y));
  diffuseColor.rgb*=mix(vec3(1.02,.92,.79),vec3(.964,1.09,1.172),salt);
  shine=2.;
}else if(kind==17.){
  float y=(houseP.y+.007*pat.r)/.205;
  vec2 q=vec2(p.y/.405+.49*mod(floor(y),2.),y);
  vec2 aa=fwidth(q);
  vec2 gap=1.-smoothstep(vec2(.003),vec2(.019)+aa*.33,min(fract(q),1.-fract(q)));
  float joint=max(gap.x,gap.y)*(1.-smoothstep(.24,1.08,min(aa.x,aa.y)));
  float salt=mhash(floor(q)+.37);
  value*=(.86+.25*salt+.128*pat.b+.21*darkPat.y)*(1.-.39*joint);
  float veil=(1.-smoothstep(-.06,.43,houseP.y-seaLine+.12*pat.g))*(.53+.27*pat.r);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.58,.34),veil);
  shine=.48+.31*veil;
}else if(kind==2.||kind==8.||kind==10.){
  vec2 cell=kind==2.?vec2(.475,.227):kind==8.?vec2(.223,.096):vec2(1.687,.831);
  vec2 q=p/cell;
  q.x+=kind==10.?0.:.5*mod(floor(q.y),2.);
  vec2 aa=fwidth(q);
  vec2 seam=min(fract(q),1.-fract(q));
  vec2 gap=1.-smoothstep(vec2(.003),vec2(.014)+aa*.34,seam);
  gap*=1.-smoothstep(vec2(.164),vec2(.631),aa);
  float variation=mhash(floor(q)+key*119.);
  groove=max(gap.x,gap.y);
  if(kind==10.){
    value*=.966+.068*variation+.055*pat.r;
    value*=1.-groove*.138;
  }else{
    value*=.812+.33*variation+.169*pat.r;
    value*=1.-groove*.35;
  }
}else if(kind==74.){
  // Cast between boards: rain has washed it in long streaks from the top down.
  vec2 fall=facet.y>max(facet.x,facet.z)?houseP.xz*.4:vec2(houseP.x+houseP.z,houseP.y*.06);
  float run=texture2D(patina,fall*.11+key).g-.5,film=texture2D(patina,fall*.37+.4).r-.5;
  value*=.98+.36*run+.12*film+.16*darkPat.r;
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,.98,.83),clamp(.35+1.7*film+.8*darkPat.g,0.,1.));
}else if(kind==75.){
  value*=.95+.2*darkPat.r;
}else if(kind==20.){
  // Normalised slab UVs for the weathered rim, world metres for inclusions.
  vec2 edge=min(p,1.-p);
  float lip=min(edge.x,edge.y);
  vec3 grit=texture2D(patina,houseP.xz*.61+key).rgb-.5;
  float pits=smoothstep(.15,.43,grit.x+.32*pat.r);
  float soil=1.-smoothstep(.0,.078+fwidth(lip),lip+.028*pat.g+.036*grit.y);
  value*=max(.34,1.+.44*pat.r+.41*grit.z+.32*darkPat.y-.27*pits-.18*soil);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.113,.048),
    ageing*soil*smoothstep(-.26,.23,darkPat.g+.41*grit.y));
  shine=.47+wetWeather*1.35;
}else if(kind==0.){
  value*=.974+.098*darkPat.r+.135*darkPat.g-.06*pat.g;
}else if(kind==4.){
  value*=.91+.2*key;
  shine=1.44;
}else if(kind==7.){
  shine=6.5;
  if(toLampA.w>1.){
    vec3 grain=texture2D(patina,vec2(houseP.x+.35*houseP.y,houseP.z+.7*houseP.y)*.48).rgb;
    float salt=smoothstep(.64,.93,grain.r+.2*pat.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.19,.16),.23*salt);
    value*=.73+.54*grain.g+.43*darkPat.b;
    shine*=.74+.66*grain.b;
  }
}
else if(kind==18.){
  float band=1.-smoothstep(.005,.02,abs(p.y+.022));
  float yarn=sin(houseP.y*628.)*(1.-smoothstep(.001,.005,w));
  if(diffuseColor.r>.61){
    // Indigo print: a round window, the sun and a pair of small waves.
    vec2 uv=vec2(p.x,p.y+.634);
    float frame=abs(length(uv)-.209)-.012;
    float sun=length(uv-vec2(.036,.077))-.048;
    float waves=abs(abs(uv.y+.062-.016*cos(uv.x*27.))-.026)-.011;
    float d=min(frame,min(sun,max(waves,length(uv)-.169)));
    float ink=1.-smoothstep(-.003,w*.42+.002,d+.003*pat.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.036,.069)*(.96+.22*pat.r),ink);
  }
  value*=.951+.106*pat.b+.076*yarn-.187*band;
  shine=.042;
}
value*=.74+.26*smoothstep(-.1,.42,houseP.y-seaLine);
if(rootShade>0.&&kind!=33.&&kind!=65.){
 float gap=houseP.y-seaLine-texture2D(footing,nodeUV(houseP.xz)).r;
 float toe=1.-smoothstep(.012,.173,gap+.028*pat.g);
 float diffuse=1.-smoothstep(.07,.55,gap);
 value*=1.-rootShade*(.54*toe+.18*diffuse);
}
diffuseColor.rgb*=value;
// The photographed surface that each finish wears, and how much of it.
int wears=-1;
float worn=1.;
vec2 cut=facet.x>max(facet.y,facet.z)?houseP.zy:facet.y>facet.z?houseP.xz:houseP.xy;
if(kind==0.)wears=0;
else if(kind==1.||kind==14.||kind==19.||kind==30.||kind==40.){
  wears=1;cut=faceUV.yx+key*vec2(3.17,7.31);
  worn=kind==40.?.35:kind==30.?.6:1.;
}
else if(kind==2.||kind==17.||kind==20.||kind==43.||kind==48.){wears=2;worn=kind==2.?.6:.85;}
else if(kind==3.||kind==8.||kind==11.||kind==42.||kind==44.)wears=3;
else if(kind==65.)wears=4;
else if(kind==85.){wears=26;cut=faceUV.xy+key*vec2(1.3,0.);}
else if(kind==33.){wears=24;cut=faceUV.xy+key*vec2(3.17,7.31);}
else if(kind==10.||kind==26.||kind==32.)wears=5;
else if(kind==7.||kind==34.)wears=7;
else if(kind==72.){wears=5;worn=.8;}
else if(kind==74.){
  wears=9;
  // The boards lay flat, one on the other.
  if(facet.y<max(facet.x,facet.z))cut=vec2(houseP.y,facet.x>facet.z?houseP.z:houseP.x);
}
else if(kind==75.){wears=10;cut=faceUV.xy+key*vec2(0.,7.31);}
else if(walled){wears=int(kind)-62;cut=vec2(faceUV.x,-faceUV.y*(kind==79.?.969:1.));}
else if(laid){wears=int(kind)-61;cut=vec2(faceUV.x,-faceUV.y);}
else if(kind==90.){wears=39;cut=vec2(faceUV.x,-faceUV.y);}
else if(village){wears=int(kind)-58;cut=vec2(faceUV.x,-faceUV.y);}
vec2 lean=vec2(0.);
// The tar around a manhole or under a pier is that of the street.
if(kind==65.)diffuseColor.rgb=vec3(.074,.0735,.0725);
if(wears>=0){
  vec4 seen=skinOf(cut,wears,darkPat.x+.5,lean);
  if(kind==33.){
    // Paint stays white to the last; where a stone has come through there is road.
    // Each stripe has its own age, and its rim is frayed by the same stones.
    float coat=mix(1.,skinRead(cut,24.,darkPat.x+.5,dFdx(cut),dFdy(cut)).a,skinned*(.55+.45*fract(key*7.3)));
    vec4 under=skinFlat(houseP.xz,dFdx(houseP.xz),dFdy(houseP.xz),4,darkPat.x+.5);
    diffuseColor.rgb=mix(vec3(.066)*under.rgb,diffuseColor.rgb*seen.rgb,coat);
    seen.rgb=vec3(1.);value=1.;
  }
  // The flame colours red clay; a pale or a green glaze only gets darker.
  if(kind==79.)seen.rgb=mix(vec3(dot(seen.rgb,vec3(.3,.55,.15))),seen.rgb,
    smoothstep(1.4,3.,diffuseColor.r/max(.01,diffuseColor.b)));
  diffuseColor.rgb*=mix(vec3(1.),seen.rgb,worn);
  shine*=1.+worn*clamp(seen.a/skinDeep[wears],-.4,.4);
  lean*=worn;
}
if(walled){
  // Boards and tiles differ one from the next, beyond the few in the picture.
  float bare=1.;
  if(kind==77.||kind==79.||kind==80.){
    vec2 size=kind==79.?vec2(.2375,.0679):kind==77.?vec2(.455,.1655):vec2(.0807,9.);
    vec2 q=cut/size;
    if(kind==79.)q.x+=.5*mod(floor(q.y),2.);
    value=.84+.32*mhash(floor(q)+floor(key));
    diffuseColor.rgb*=mix(value,1.,smoothstep(.25,.9,max(fwidth(q.x),fwidth(q.y))));
    if(kind==79.){
      vec2 gap=min(fract(q),1.-fract(q))*size,aa=fwidth(cut);
      vec2 seam=1.-smoothstep(vec2(.0045)-aa*.5,vec2(.0055)+aa*.5,gap);
      bare=1.-max(seam.x,seam.y)*(1.-smoothstep(.02,.05,max(aa.x,aa.y)));
      diffuseColor.rgb=mix(vec3(.30,.285,.26)*(1.+.5*pat.r),diffuseColor.rgb,bare);
    }
  }
  shine=kind==79.?mix(.3,4.5,bare):kind==78.?2.6:kind==77.?.9:kind==80.?.8:.45;
  shine*=1.+.8*wetWeather;
  if(kind!=80.){
    vec4 past=rained(faceUV.x,faceUV.y,mod(key,100.),key<100.);
    float much=kind==76.?1.:kind==78.?.6:.45;
    diffuseColor.rgb*=mix(vec3(1.),pow(past.rgb,vec3(1.5)),much);
    shine*=1.+much*(1.-past.a);
  }
}
if(village){
  // Slow differences from wall to wall: sun, salt, a repair.
  vec2 broad=texture2D(patina,cut*.0035+key*.37).rg-.5;
  shine=.5*(1.+.8*wetWeather);
  if(kind==86.){
    // The hundreds of the key say how poor the house is, the rest how tall.
    float poor=floor(key/100.)/3.,low=1.-smoothstep(.3,3.4,faceUV.y);
    vec4 past=rained(faceUV.x,faceUV.y,max(1.,mod(key,100.)),false);
    diffuseColor.rgb*=mix(vec3(1.),past.rgb,.22+.2*poor);
    // What years of sun and salt, a mason and a roller have left: the picture of
    // a whole wall, sound or poor.
    float bad=smoothstep(.55,.72,.85*poor+.7*broad.x);
    vec4 old=mix(fronted(faceUV.xy,34.),fronted(faceUV.xy+vec2(3.7,0.),35.),bad);
    vec3 ground=diffuseColor.rgb;
    diffuseColor.rgb*=mix(vec3(1.),old.rgb*2.,.85+.15*poor);
    // Here and there, low and where it stays damp, the plaster lifts in scales.
    vec2 lift;
    vec4 torn=skinOf(cut,32,broad.y+.5,lift);
    float scale=smoothstep(.12,.2,broad.y+.16*pat.g+.22*low+.34*poor-.33);
    diffuseColor.rgb=mix(diffuseColor.rgb,ground*torn.rgb,.85*scale);
    lean=mix(lean,lift,scale);
    // The picture of a wall has a texel every five millimetres; from a metre away
    // the sand of the lime and its hair cracks take over.
    if(w<.006){
      vec2 sand;
      vec4 lime=skinOf(cut*3.7+key,0,broad.x+.5,sand);
      float close=1.-smoothstep(.002,.006,w);
      diffuseColor.rgb*=mix(vec3(1.),lime.rgb,.8*close);
      lean+=.45*close*sand;
    }
    // Bare: old lime, render, and the stones of the wall.
    // The picture only says where; plaster breaks along its own grain, also where
    // a better kept stretch of wall begins.
    float crumb=.6*texture2D(patina,cut*.21+key,2.).r+.4*texture2D(patina,cut*.045+key,1.).g-.5;
    float kept=1.-smoothstep(-.12,.1,broad.y+.45*poor-.17);
    float brink=old.a-.9*kept+.7*crumb*smoothstep(.02,.2,old.a);
    float thin=max(.07,1.2*fwidth(brink)),bare=smoothstep(.5-thin,.5+thin,brink);
    // Around a hole the paint has gone first and its edge stands in light.
    float rim=smoothstep(.22,.46,brink)*(1.-bare);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(ground,vec3(.62,.57,.49),.72),.6*rim);
    vec2 rock;
    vec4 rubble=skinOf(cut,33,broad.x+.5,rock);
    diffuseColor.rgb=mix(diffuseColor.rgb,old.rgb*mix(vec3(1.),rubble.rgb,.5),bare);
    lean=mix(lean,rock,bare)-.01*vec2(dFdx(bare),dFdy(bare));
    shine*=1.-.4*bare;
  }else if(kind==87.){
    diffuseColor.rgb*=1.+.5*broad.x;
    if(facet.y<max(facet.x,facet.z)){
      // A sea wall is never of one piece: stones of several years, mended with
      // what was at hand, under everything that runs down from the top.
      float up=houseP.y-seaLine;
      vec3 slow=texture2D(patina,cut*.013+key*.37+.21).rgb-.5,mid=texture2D(patina,cut*.057+key).rgb-.5;
      float crumb=.6*texture2D(patina,cut*.21,2.).r+.4*texture2D(patina,cut*.045,1.).g-.5;
      diffuseColor.rgb*=mix(vec3(.88,.95,1.02),vec3(1.14,1.02,.86),smoothstep(-.3,.3,slow.g+.5*mid.b))*(1.+.5*slow.r);
      // Render thrown over the worst stretches, and lost again at its edges.
      float thrown=slow.b+.4*mid.r+.38*crumb-.14,thin=max(.055,1.2*fwidth(thrown));
      float coat=smoothstep(-thin,thin,thrown);
      vec2 trowel;
      vec4 mortar=skinOf(cut,32,broad.y+.5,trowel);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.395,.33)*mortar.rgb*(1.+.8*mid.g),.8*coat);
      lean=mix(lean,trowel,coat)-.0022*vec2(dFdx(coat),dFdy(coat));
      // Runs of soot and rust under the coping; damp and weed near the water.
      vec4 past=stains(vec2(cut.x,clamp(1.-up/13.,.12,1.)));
      diffuseColor.rgb*=mix(vec3(1.),past.rgb,.12+.6*smoothstep(-.06,.22,slow.g-.5*slow.r));
      float salt=smoothstep(.5,1.3,up+2.*mid.g)*(1.-smoothstep(1.4,3.4,up+3.*mid.r));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.57,.5),.16*salt);
      float weed=1.-smoothstep(.1,.6,up+.9*mid.b+.5*crumb);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.4,.24),weed);
      shine*=1.+1.6*weed;
    }
  }else{
    // Lichen grows in rounds on slate and on clay.
    float spot=smoothstep(.2,.36,texture2D(patina,cut*.05+key).b-.5+.5*broad.x);
    diffuseColor.rgb*=1.+.4*broad.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.3),.35*spot);
    shine=kind==88.?1.1:.6;
    shine*=1.+2.*wetWeather;
  }
}
// Cement of a harbour: salt, oil, feet, and the green line of the sea.
if(wetCap&&seaside>1.5){
  float up=houseP.y-seaLine;
  vec2 on=facet.y>max(facet.x,facet.z)?houseP.xz:cut;
  vec3 wide=texture2D(patina,on*.021+.13).rgb-.5,small=texture2D(patina,on*.11+.57).rgb-.5,fine=texture2D(patina,on*.47,1.).rgb-.5;
  diffuseColor.rgb*=1.+.55*wide.r+.4*small.g;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.55,.46),.75*smoothstep(-.02,.22,wide.g+.6*small.r+.4*fine.b-.03));
  // Where the skin of the cement is gone the gravel shows.
  float gone=smoothstep(.1,.17,small.b+.5*wide.b+.5*fine.r);
  vec2 grit;
  vec4 gravel=skinOf(on,32,.5,grit);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.76,.7)*gravel.rgb,gone);
  lean=mix(lean,grit,gone);
  float weed=1.-smoothstep(.2,1.1,up+1.1*small.r+.8*wide.b);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.5,.3),.85*weed);
  shine*=1.+1.5*weed;
}
if(laid){
  // Feet polish the middle of a floor and leave the dust along the walls.
  shine=(kind==82.?4.2:kind==83.?3.:kind==84.?2.2:1.3)*(.75+.5*darkPat.g+.3*pat.r);
  diffuseColor.rgb*=.93+.2*darkPat.r+.16*pat.g;
}
if(kind==90.){
  // Old paint: paler where the weather beats, thin along the edges of the boards.
  vec2 slow=texture2D(patina,cut*.021+key).rg-.5;
  diffuseColor.rgb*=1.+.35*slow.x+.25*pat.r;
  float low=1.-smoothstep(20.,20.9,faceUV.y+.5*slow.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.72+vec3(.03),.6*low);
  shine=.8;
}
if(kind==85.){
  // Runs of rust hang from the ridge; rain leaves the whole sheet shining.
  vec4 past=rained(faceUV.x+key*3.,faceUV.y,3.,false);
  diffuseColor.rgb*=mix(vec3(1.),pow(past.rgb,vec3(1.3)),.55);
  shine=mix(2.2,.7,smoothstep(.1,.5,length(past.rgb-1.)))*(1.+1.4*wetWeather);
}
if(quay){
  // What rain, tide and algae have written on the wall of a canal.
  vec4 past=stains(faceUV.xy);
  diffuseColor.rgb*=past.rgb;
  shine*=1.+1.5*(1.-past.a);
}
if(snow>0.&&kind!=5.&&kind!=6.&&kind!=9.){
 vec3 n=inverseTransformDirection(normalize(vNormal),viewMatrix);
 vec2 snowSample=texture2D(patina,houseP.xz*.014).rg;
 float cap=driftCover(houseP,n.y,pat.b+.5,snowSample.x,seaLine);
 diffuseColor.rgb=mix(diffuseColor.rgb,firn(.5+pat.r,snowSample.y)*(.97-.14*groove),cap);
 shine=mix(shine,.39,cap);
 lean*=1.-cap;
}
`;
const storefront = `
 // The view reflected on asphalt starts below grade. Clip the
 // underside and the piers before they can hide the lamps on the deck.
 if(pavingPass>.5 && (kind==65. || (kind>=32.&&kind<=34.) || houseP.y<mirrorLevel+.015))discard;
 float ignition=litRooms*(.035+.965*(1.-smoothstep(.015,.87,lampHour)));
 vec3 pool=localFlux*localFlux*6.5025*ignition;
 // Convert the distance from each edge to screen pixels. Tiny bevels
 // die out once the entire face projects to fewer than four pixels.
 vec2 interval=fwidth(boxFace);
 vec2 pixels=min(abs(boxFace),abs(1.-boxFace))/max(vec2(.0001),interval);
 float cornerWidth=1.-smoothstep(.007,.028,w);
 float lip=(1.-smoothstep(.01,.65+1.01*cornerWidth,min(pixels.x,pixels.y)))*(1.-smoothstep(.143,.42,max(interval.x,interval.y)));
 vec3 micro=texture2D(patina,.447*(grainP.xy+grainP.zz*vec2(-.68,.74))).rgb-.5;
 if(kind==21.||kind==24.){
    vec2 cell=vec2(mod(floor(key+.5),8.),floor((key+.5)/8.));
    vec2 uv=cell+(vec2(16.5)+clamp(faceUV.xy,0.,1.)*159.)/192.;
    vec3 graphic=texture2D(lettersMap,uv/vec2(8.,${kanbanRows}.)).rgb;
    float edge=clamp(min(min(faceUV.x,faceUV.y),1.-max(faceUV.x,faceUV.y))*22.,0.,1.);
    vec3 lit=outgoingLight+diffuseColor.rgb*pool;
    outgoingLight=graphic*(kind==21.?(.21*lit+diffuseColor.rgb*(1.5+.85*edge)*ignition*lanterns+lit*daylight):lit+.06*ignition);
    if(kind==21. && (key<32. || key>=76.)) {
      // The casing occludes the edges of the diffuser. Placed behind it
      // the tubes have finite length. Front glazing catches a low,
      // view-dependent reflection, strongest along the extrusion.
      vec3 eye=normalize(cameraPosition-houseP);
      float grazing=1.-clamp(dot(n,eye),0.,1.);
      float resolving=1.-smoothstep(.032,.122,w);
      vec2 lip=min(faceUV.xy,1.-faceUV.xy);
      float diff=min(lip.x,lip.y);
      float rim=1.-smoothstep(.004,.033,diff);
      float along=(key>=16. && key<32.)?lip.y:lip.x;
      float away=smoothstep(.0,.21,along);
      vec3 reflected=vec3(.11,.145,.22)*(.27+.73*daylight)+pool/(vec3(1.)+pool);
      float cloud=.37*pat.b+.26*micro.r +.12*darkPat.y;
      float wear=clamp(cloud+.52,0.,1.);
      outgoingLight*=mix(1.,(.83+.164*away)*(1.+.14*cloud),resolving);
      outgoingLight+=reflected*resolving*(.017+.19*grazing*grazing+.12*rim)*(.53+wear);
    }
    if(key>=64. && key<76.) {
      vec3 viewInk=normalize(cameraPosition-houseP);
      float incidence=clamp(dot(viewInk,n),0.,1.);
      float reflection=1.-incidence;
      float sharp=1.-smoothstep(.043,.16,w);
      vec3 R=reflect(-viewInk,n);
      vec3 spec=vec3(.29,.38,.43)*(.18+.82*daylight)+pool/(vec3(1.)+pool);
      if(key<70.) {
        // Coloured stock under the sleeve with a pale crease at the lip.
        vec2 st=fract(2.*faceUV.xy);
        float rubbed=(1.-smoothstep(.046,.089+max(interval.x,interval.y)*.01,min(min(st.x,st.y),1.-max(st.x,st.y))))*sharp;
        float folds=smoothstep(.011,.29,pat.g+.64*micro.r+.316*micro.b);
        vec3 paperStock=graphic*(lit+.061*ignition)*(1.+pat.b*.31+.31*micro.r);
        float curl=pow(clamp(R.y+.08*pat.r,0.,1.),19.);
        outgoingLight=paperStock+spec*sharp*(.016+.102*reflection+.16*curl)+
          (vec3(.395,.215,.134)*folds+.027)*rubbed*(.34+.66*ignition);
      }else if(key<75.){
        // The shelf light runs the full width of this recessed cabinet.
        float band=pow(clamp(dot(R,normalize(vec3(.58,.13,.78))),.0,1.),45.);
        float up=pow(clamp(abs(R.y-.09),.0,1.),4.);
        vec3 lamp=vec3(.91,.97,1.)*ignition*lanterns;
        outgoingLight=graphic*(.52*lit+lamp*(.36+.56*incidence))+
          lamp*(.061*reflection+.27*band*sharp+.04*up);
      }else if(key<76.){
        outgoingLight=graphic*(lit+.37*ignition*lanterns);
      }
    }
    if(key>=48. && key<56.){
      // A folded edge catches grazing light. Resolve stitches only when
      // the lens is close enough to distinguish them.
      vec2 thread=vec2(4.,1.)*faceUV.xy;
      float st=thread.x;
      float hem=1.-smoothstep(.006,.026+fwidth(thread.y),abs(thread.y-.039));
      float fold=smoothstep(.22,.96,1.-thread.y);
      float side=smoothstep(.419,.498,abs(fract(st)-.5));
      float aa=1.-smoothstep(.44,1.13,fwidth(st)*39.);
      float stitch=smoothstep(.37,.45,abs(fract(st*39.)-.5));
      float raised=dot(n,normalize(vec3(.57,.72,.44)));
      vec3 flax=texture2D(patina,thread*vec2(1.09,1.58)).rgb-.5;
      float fibre=1.+.62*flax.g+.32*flax.r+.26*micro.r;
      float darkTop=.39+.66*smoothstep(.0,.28,1.-thread.y);
      float shape=.92+.57*raised+.21*fold;
      outgoingLight*=vec3(1.29,.89,.82)*fibre*darkTop*shape*(1.-.33*side-.26*hem);
      outgoingLight+=vec3(.113,.06,.025)*hem*mix(.17,stitch,aa);
      outgoingLight+=vec3(.008,.002,.001)*fold;
    }
 }else if(kind==39.){
    vec2 d=faceUV.xy*2.-1.;
    float r=length(d);
    float px=clamp(fwidth(r),.014,.23);
    float fill=1.-smoothstep(.751-px,.751+px,r);
    vec3 plate=(vec3(.195,.227,.256)+.245*pool)*(.34+.68*ignition);
    vec3 rim=mix(vec3(.021),plate,smoothstep(.907-px,.907+px,r));
    float spec=1.-smoothstep(.0,.54,length((d-vec2(-.106,.379))*vec2(.9,2.4)));
    float lamp=ignition*lanterns;
    vec3 keyCap=diffuseColor.rgb*(.248+lamp*(.57+2.6*(1.-r)));
    keyCap+=vec3(.234,.313,.41)*spec*(.24+lamp)+lamp*.26*(1.-smoothstep(.12,.57,r));
    outgoingLight=mix(rim,keyCap,fill);
 }else if(kind==35.){
    vec2 p=faceUV.xy*2.-1.;
    vec2 coordinate=p*(1.+dot(p,p)*.038);
    vec2 cell=vec2(mod(floor(key+.5),8.),floor((key+.5)/8.));
    vec2 uv=cell+(vec2(16.5)+(clamp(coordinate,-1.,1.)*.5+.5)*159.)/192.;
    vec3 graphic=texture2D(lettersMap,uv/vec2(8.,${kanbanRows}.)).rgb;
    float profile=pow(abs(p.x),5.)+pow(abs(p.y),5.);
    float beamMask=1.-smoothstep(.59,.89,profile);
    float edge=max(.0,1.-profile);
    float rows=coordinate.y*88.;
    float lines=sin(rows*6.283)*(1.-smoothstep(.2,.62,fwidth(rows)));
    vec3 R=reflect(normalize(houseP-cameraPosition),n);
    float strip=1.-smoothstep(.008,.025+fwidth(R.y)*.65,abs(R.y-.37));
    float bounce=smoothstep(.32,.54,abs(p.x))*(1.-smoothstep(.68,.95,abs(p.x)));
    vec3 lamp=pool/(vec3(1.)+pool);
    vec3 bright=vec3(.39,.32,.205)+lamp;
    outgoingLight=vec3(.017,.014,.026)*(.34+.86*ignition)*(.55+.45*edge)+
      lamp*(.028+.083*(1.-beamMask))+
      beamMask*(graphic*(.08+1.79*ignition*lanterns)*(1.+.179*lines)+
      bright*(.51*strip*bounce+.007*edge));
 }else if(kind==36.){
    float angle=6.283185*faceUV.x;
    float radial=faceUV.y;
    float line=radial*173.;
    float groove=1.-smoothstep(.17,.61,fwidth(line));
    float tooth=.5+.5*sin(line*6.283);
    float side=abs(sin(angle+1.246-.43*dot(normalize(cameraPosition-houseP),vec3(.665,0.,.747))));
    float highlight=pow(side,24.)*.115+pow(side,223.)*.205;
    vec3 gleam=pool/(vec3(1.)+pool)+vec3(.135,.145,.16)*(.33+.67*daylight);
    vec3 vinyl=gleam*(.042+highlight*(.47+.529*(1.-groove+groove*tooth))+
                 .24*smoothstep(.979,.997,radial));
    outgoingLight=mix(.33*(outgoingLight+diffuseColor.rgb*pool)+.24*diffuseColor.rgb,vinyl,smoothstep(.296,.339,radial));
 }else if(kind==22.||kind==25.){
    outgoingLight+=diffuseColor.rgb*(kind==22.?5.6:2.7)*ignition*lanterns;
 }else if(kind==68.){
    // Printed paper over a wooden frame, with one bulb in the middle.
    vec2 uv=faceUV.xy;
    vec2 off=vec2(uv.x-.5,(uv.y-.52)*1.25);
    float bulb=exp(-5.2*dot(off,off));
    float fibre=1.+.5*micro.r+.34*pat.g;
    float ink=0.;
    if(key>.5){
      vec2 letter=clamp((uv-vec2(.17,.12))/vec2(.66,.76),0.,1.);
      vec2 at=vec2(mod(${festival.cell}.,8.),floor(${festival.cell}./8.))+(vec2(16.5)+letter*159.)/192.;
      ink=1.-texture2D(lettersMap,at/vec2(8.,${kanbanRows}.)).r;
    }
    vec3 sheet=diffuseColor.rgb;
    // By day the far side of the paper passes the light of the sky.
    outgoingLight=outgoingLight*.8+sheet*vec3(1.,.95,.9)*.3*daylight;
    vec3 glow=mix(sheet,sheet*vec3(1.,.74,.5)+vec3(.12,.05,.015),.35+.4*bulb);
    outgoingLight+=ignition*lanterns*glow*fibre*(.3+1.02*bulb);
    outgoingLight*=1.-.93*ink;
 }else if(kind==23.){
    vec2 uv=faceUV.xy;
    float equator=1.-abs(uv.x*2.-1.);
    float band=uv.x*18.+.026*micro.r;
    float silk=uv.y*8.;
    float rib=1.-smoothstep(.049,.118+fwidth(band)*.24,abs(fract(band)-.5));
    float seam=1.-smoothstep(.009,.051+fwidth(silk)*.28,abs(fract(silk)-.5));
    float rim=max(.0,dot(n,normalize(cameraPosition-houseP)));
    float taper=smoothstep(.0,.42,equator);
    float lamp=.18+.51*rim+.61*rim*rim+.49*equator;
    float fibre=1.+.65*micro.r+.32*micro.g+.29*pat.g;
    vec3 core=diffuseColor.rgb+vec3(.30,.147,.036)*rim*rim*equator;
    float sharp=1.-smoothstep(.29,.83,fwidth(band));
    float paper=fibre*(.91+.09*sharp-.52*rib*sharp-.29*seam*sharp);
    outgoingLight+=ignition*lanterns*core*lamp*paper*(.51+.49*taper);
    if(key>64. && uv.y>.097 && uv.y<.403 && uv.x>.157 && uv.x<.843){
      float i=floor(key-63.5);
      vec2 letter=vec2((.403-uv.y)/.306,(uv.x-.157)/.686);
      vec2 at=vec2(mod(i,8.),floor(i/8.))+(vec2(16.5)+letter*159.)/192.;
      float ink=texture2D(lettersMap,at/vec2(8.,${kanbanRows}.)).r;
      outgoingLight*=.019+.981*smoothstep(.11,.84,ink);
    }
 }else if(kind!=5.){
    vec3 surface=diffuseColor.rgb;
    bool alloy=kind==7.;
    bool polished=alloy||kind==26.||kind==3.||kind==4.||kind==16.;
    float depth=dot(incidentMoment,incidentMoment);
    vec3 viewRay=normalize(cameraPosition-houseP);
    float rim=1.-clamp(dot(n,viewRay),0.,1.);
    float slick=wetWeather*clamp(.19+.7*n.y+.37*darkPat.g+.41*pat.b,.12,1.);
    float shoe=dot(micro,vec3(.48,.37,.24));
    float crack=clamp(1.+.42*shoe+.26*pat.g,.43,1.52);
    float fuzz=smoothstep(.03,.46,depth);
    vec3 halfRay=normalize(viewRay+incidentMoment*inversesqrt(depth+.004));
    float sheen=max(.001,dot(normalize(n+micro*(.072+.035*slick)),halfRay));
    float highlight=pow(sheen,polished?48.:29.)*fuzz;
    outgoingLight+=surface*pool;
    // Paint and tar lie level with the road: its own lamplight, no carved relief.
    if(kind==33.||kind==65.){
      vec4 reach=texture2D(roomPools,plateUV(houseP.xz))*ignition;
      outgoingLight+=max(n.y,0.)*(.26*(diffuseColor.rgb*.76+.023)*vec3(1.,.47,.169)*reach.r+(.039+diffuseColor.rgb*.865)*reach.gba);
    }else outgoingLight*=crack;
    vec3 source=pool/(vec3(1.)+.83*pool);
    float glint=(polished?.248:.053)+.106*slick;
    outgoingLight+=source*(highlight*glint+rim*rim*(.015+.054*slick)+lip*(.057+glint*.52));
    // Rain on a wall is a skin of water with dry islands: where it holds, the
    // lamps of the street run down it.
    float skinned_=wetWeather*smoothstep(-.35,.45,darkPat.g+.6*pat.b+.5*n.y+.25*micro.r);
    outgoingLight+=pool*gleam(normalize(n+micro*.05),viewRay,incidentMoment*inversesqrt(depth+1e-5),
      mix(polished?.42:.78,.3,skinned_),clamp(sqrt(depth),0.,1.),.035)*mix(polished?.8:.35,1.,skinned_);
    if(kind==26.||kind==3.||kind==4.){
      // A broken cool sky between the moving highlights of roof lights.
      float rain=wetWeather*max(n.y,0.);
      float stipple=smoothstep(.15,.55,micro.g+pat.r*.11);
      float spot=smoothstep(.44,.67,.46+darkPat.r*.68+.51*pat.g+.077*micro.r);
      float fleck=.025+.024*spot+.043*stipple*(1.-smoothstep(.05,.16,w));
      vec3 R=reflect(-viewRay,n);
      outgoingLight+=rain*fleck*vec3(.279,.514,.89)*smoothstep(.09,.82,R.y);
      outgoingLight+=rain*(.096*rim+.39*highlight*spot+.19*stipple)*source;
    }
    if(kind==26.){
      // A broken glaze of water. Joint width is defined on a full tile
      // and filtered as it goes below a pixel, also on the far roofs.
      float line=min(pixels.x,pixels.y);
      float joint=1.-smoothstep(.0,.76,line);
      float damp=smoothstep(-.148,.188,darkPat.r+pat.b*.457+micro.r*.218);
      float falloff=1.-smoothstep(.09,.28,w);
      vec3 coat=normalize(n+micro*.26+pat*.093);
      float glisten=pow(max(0.,dot(coat,halfRay)),47.)*fuzz;
      float ripple=texture2D(patina,houseP.xz*.381).g-.5;
      float bead=smoothstep(.204,.349,ripple+.242*micro.r+.094*pat.g)*damp;
      float water=wetWeather*max(n.y,.0);
      float grit=smoothstep(.04,.31,micro.r+pat.r*.23);
      float fleck=smoothstep(.28,.44,micro.b+.08*pat.r);
      outgoingLight*=vec3(1.-joint*.65*falloff)*(1.-water*(.229+.195*damp))*(.918+.16*key);
      outgoingLight*=1.-water*(.18+.081*micro.g);
      outgoingLight+=water*((.20+.8*damp)*(.055*grit+.29*fleck+.041*rim+glisten*(.67+grit*.9))+.54*bead)*(.9*source+.059*vec3(.476,.584,.77))*(1.-joint*.74);
    }
    // A level bridge deck shares the projection and wet-film breakup of
    // the street at its abutment. Keep the curb and rail out of that pass.
    if(kind==65.)outgoingLight*=1.-.48*wetWeather;
    if(kind>=32.&&kind<=34.){
      // A tiny lip of metal, polished granite or worn traffic paint
      // breaks the image on the road. No puddle grows on the fitting.
      float chipped=clamp(.63+1.6*micro.r+.676*pat.r,.14,1.37);
      float resolvedGrain=1.-smoothstep(.043,.16,w);
      vec3 cool=vec3(.183,.227,.28)*(.19+.51*daylight);
      vec3 wash=texture2D(roomPools,plateUV(houseP.xz)).gba*ignition;
      vec3 lamp=pool*.27+vec3(.079,.111,.152)*ignition+wash*.225;
      float grain=smoothstep(.04,.31,micro.r+pat.r*.23);
      float up=max(.0,n.y);
      if(kind==32.){
        outgoingLight*=mix(.72,.79+.28*chipped,resolvedGrain);
        outgoingLight+=wash*mix(.017,.051,up)*(.637+.44*chipped);
        outgoingLight+=wetWeather*(.17+.59*up)*(lamp+cool)*(.036+.06*grain+.43*highlight+.26*rim*rim);
      }else if(kind==33.){
        outgoingLight*=1.-.12*wetWeather;
      }else{
        outgoingLight*=.74+.46*chipped;
        outgoingLight+=wash*.054*up*chipped;
        outgoingLight+=lip*up*(.018+.099*grain)*(wetWeather*.79+.21)*vec3(.88,.7,.63);
        outgoingLight+=wetWeather*(.083+grain*.14+lip*.48+highlight*.24)*(cool+.18*lamp+source);
      }
    }
    if(kind==14.&&n.y>.72){
      // Long boards catch broken strips of the counter light. The seam
      // between boards stays dark even viewed at grazing incidence.
      float liquid=wetWeather*max(n.y,.0);
      float wood=faceUV.x*6.9;
      float joint=smoothstep(.005,.129+fwidth(wood),min(fract(wood),1.-fract(wood)));
      float gleam=smoothstep(.049,.34,micro.b+.34*pat.g+.31*darkPat.b);
      float worn=smoothstep(-.19,.288,darkPat.r+pat.g+.42*micro.g);
      float close=1.-smoothstep(.055,.182,w);
      vec3 warmth=.044*vec3(.94,.73,.61)+source;
      outgoingLight+=liquid*warmth*joint*(.14*highlight+.086*rim*rim+.17*gleam*close)*(.3+.81*worn);
    }
    if(kind==27.||kind==28.||kind==29.){
      // Long reflections of shelf lights on the burnished cylinders,
      // soft on stitched upholstery, sharper at glazed ceramic lips.
      vec3 R=reflect(-viewRay,n);
      vec3 tint=source+vec3(.39,.53,.74)*(.017+.27*daylight);
      vec2 flatR=R.xz*inversesqrt(dot(R.xz,R.xz)+.001);
      vec2 nearLamp=incidentMoment.xz*inversesqrt(dot(incidentMoment.xz,incidentMoment.xz)+.013);
      float side=dot(flatR,nearLamp);
      float image=abs(dot(flatR,vec2(.899,.438)));
      float rolloff=1.-smoothstep(.032,.16,w);
      float high=pow(max(.0001,dot(n,halfRay)),24.);
      if(kind==27.){
         // Brushed steel has a broad diffuse lobe along its axis, tiny
         // parallel machining marks and a sharp band at each horizon.
         float thin=pow(image,112.)*.81+pow(max(side,.0),24.);
         float bright=pow(image,6.)*.37+pow(max(side,.0),4.)*.83;
         float ring=1.-smoothstep(.046,.204,abs(R.y-.137+.014*pat.b));
         vec3 brush=texture2D(patina,vec2(.049*faceUV.x,houseP.y*1.173)).rgb-.5;
         float lobe=.07+.39*bright+.359*ring+1.36*thin*rolloff;
         outgoingLight*=.109+.17*image+.12*micro.g+.214*brush.r;
         outgoingLight+=tint*(.047+(.135+.634*surface.r)*(lobe+high*.65)+.364*rim*rim);
         outgoingLight+=vec3(.22,.308,.461)*(.063+.19*daylight)*(.22+lobe+rim*rim);
      }else if(kind==28.){
         outgoingLight+=tint*(.042+.21*rim*rim+.42*high+.18*pow(image,40.)*rolloff);
      }else{
         outgoingLight*=1.24+.32*micro.r;
         outgoingLight+=tint*(.014+.18*rim*rim+.33*high+.096*pow(image,24.)*rolloff);
      }
    }
    if(kind==37.){
      // A lacquered ball or translucent capsule under the strip light.
      vec3 R=reflect(-viewRay,n);
      vec3 gloss=source+vec3(.69,.61,.47)*(.32+.68*daylight);
      float glint=pow(max(.0,dot(R,vec3(.238,.820,.519))),94.);
      float stripe=1.-smoothstep(.02,.117+min(.13,w),abs(R.y-.74));
      float side=pow(max(.0,dot(R,vec3(-.564,.207,.799))),71.);
      outgoingLight=outgoingLight*(1.46+.22*n.y)+
        gloss*(.037+.23*rim*rim+1.23*glint+.427*side+.65*stripe+highlight*.62);
    }
    ${kitchenLight}
    if(kind==31.){
      float x=faceUV.x;
      float stripes=min(abs(x-.735),abs(x-.815));
      vec3 threads=texture2D(patina,faceUV.xy*vec2(.34,1.98)).rgb-.5;
      float fringe=1.-smoothstep(.014,.028+fwidth(x)*.24,stripes);
      outgoingLight*=mix(vec3(1.),vec3(.54,.075,.039),fringe)*(1.+.54*threads.r+.31*threads.g+.28*threads.b);
    }
    if(kind==40.){
      // Drop-sized highlights break up the image of the lamp on wet
      // lacquer. Positions stay fixed in the world when the camera orbits.
      float film=wetWeather*max(0.,n.y);
      vec2 uv=houseP.xz*101.;
      vec2 cell=floor(uv);
      vec2 p=fract(uv)-.24-.51*vec2(mhash(cell),mhash(cell.yx+1.3));
      float lens=(1.-smoothstep(.033,.22,dot(p,p)))*smoothstep(.41,.69,mhash(cell-2.));
      float wet=lens*film*(1.-smoothstep(.002,.018,w));
      vec3 bead=normalize(n+vec3(p.x,0.,p.y)*1.48);
      float glitter=pow(max(0.,dot(bead,halfRay)),24.);
      float gold=pow(sheen,14.)*.53+pow(sheen,72.)*1.12;
      float grain=clamp(.53+1.06*pat.b+.64*micro.g+.37*darkPat.g,.08,1.2);
      outgoingLight*=.95+.25*micro.r+.37*pat.r+.21*grain-.31*film;
      outgoingLight+=(source+vec3(.16,.18,.22))*(gold*(.18+grain*.51)*film+rim*rim*.22+lip*.18+.59*wet*glitter);
      outgoingLight+=wet*(.077+.141*micro.r)*vec3(.67,.81,1.);
      outgoingLight+=wet*source*(.186+.214*grain)+surface*.061;
    }
    if(kind==41.){
      vec3 R=reflect(-viewRay,n);
      float redShine=pow(max(.0,dot(R,vec3(-.442,.8,.405))),21.);
      vec3 sky=vec3(.167,.39,.61);
      outgoingLight+=surface*(.28+.32*key+.12*micro.g)*(.8+.24*abs(n.y));
      outgoingLight+=wetWeather*(.047+.17*rim*rim+redShine*.68)*sky;
    }
    if(kind==42.){
      vec3 grit=texture2D(patina,houseP.xz*1.54+houseP.y*.79).rgb-.5;
      outgoingLight*=max(.193,.674+.71*grit.b+.56*micro.r+.36*pat.g);
      outgoingLight+=wetWeather*(.036*rim+.12*highlight)*(source+vec3(.06,.269,.56));
    }
    if(kind==30.){
      // Long, fine pores in a varnished surface. Keep their broken
      // reflections attached to the wood as the room moves.
      vec2 p=faceUV.xy;
      float top=max(n.y,0.);
      // The clear coat reflects on all sides of the timber. Its broad
      // return still reads on a narrow lip and across the room.
      float sheenBand=pow(sheen,12.)*.6+pow(sheen,82.)*1.342;
      float grainBand=clamp(.53+1.4*pat.b+.95*micro.g+.37*darkPat.g,.08,1.2);
      vec3 lacquer=outgoingLight*(1.+.061*micro.r+.17*pat.r)+source*(
        .057*sheenBand+.057*rim*rim+.041*grainBand+top*grainBand*(sheenBand*.43+.12*rim*rim));
      float close=1.-smoothstep(.007,.036,w);
      vec3 growth=texture2D(patina,vec2(p.x*.018,p.y*.46)+key).rgb-.5;
      float band=p.y+.0035*sin(2.76*p.x+11.5*p.y)+.002*growth.x;
      vec3 pores=texture2D(patina,vec2(.124*p.x,1.11*band)).rgb-.5;
      vec3 fleck=texture2D(patina,vec2(.86*p.x,1.36*band)).rgb-.5;
      float late=sin(band*628.+5.*growth.r+2.*pores.g);
      float dark=smoothstep(.204,.47,pores.b+.34*growth.g);
      float gloss=pow(sheen,12.)*.36+pow(sheen,85.)*1.14;
      float fibre=clamp(.374+1.66*pores.b+.87*fleck.g+.8*growth.g,.018,1.46);
      float grain=top*close;
      float polish=1.-smoothstep(.0,.017,abs(p.y-.011));
      outgoingLight*=.924+.193*growth.r+grain*(.41*pores.r+.266*fleck.b+.082*late-.35*dark);
      outgoingLight+=source*(.052*gloss+.031*rim*rim+.198*polish+top*fibre*(gloss*.43+.23*rim*rim));
      outgoingLight=mix(lacquer,outgoingLight,1.-smoothstep(.003,.010,w));
    }
    if(alloy)outgoingLight+=.013*pool+vec3(.028,.036,.049)*(rim*rim+lip*.43);
    else if(kind==1.||kind==14.)outgoingLight+=vec3(.038,.028,.021)*lip*(.64+.69*pat.r);
 }
 // A thin film on the mitred coping catches the sign on that side.
 // Dry zinc, unlit backs and distant views retain their base material.
 if(wetCap && wetWeather>.0){
    vec3 eye=normalize(cameraPosition-houseP);
    float low=1.-clamp(dot(n,eye),0.,1.);
    vec3 r=reflect(-eye,normalize(n+micro*.1));
    float lobe=dot(r,incidentMoment)*inversesqrt(dot(incidentMoment,incidentMoment)+.04);
    vec3 neon=pool/(vec3(1.)+pool*.82);
    vec3 grit=texture2D(patina,houseP.xz*.87).rgb-.5;
    float scatter=smoothstep(-.39,.38,grit.x+.39*micro.g+.29*pat.b);
    // Along a row of tiny puddles the horizontal direction of a source
    // survives a wider range of elevations than a perfect mirror permits.
    float azimuth=dot(r.xz,incidentMoment.xz)*
          inversesqrt(dot(r.xz,r.xz)*dot(incidentMoment.xz,incidentMoment.xz)+.002);
    float streak=pow(max(.0001,azimuth),9.)*(.25+.75*smoothstep(-.4,.7,lobe));
    float wet=wetWeather*(.49+.51*scatter);
    float glint=smoothstep(-.046,.288,grit.y+.28*micro.r)*smoothstep(.0,.51,low);
    outgoingLight*=1.-wet*.67;
    outgoingLight+=wet*(neon*(.13+.48*low*low+.97*streak)+vec3(.017,.029,.057)*low);
    outgoingLight+=wet*glint*(neon*(.75+.91*streak)+vec3(.093,.116,.14));
    // Folded 12 mm drip edge. Filter with the projected footprint so
    // the tiny highlight disappears as the top becomes edge-on.
    float pixel=max(.00001,fwidth(faceUV.y));
    float fold=(1.-smoothstep(.012-pixel,.012+pixel,faceUV.y))*
        (1.-smoothstep(.01,.041,pixel));
    outgoingLight+=fold*(.52+grit.r)*wet*(.21+neon);
 }
 if(wetWeather>.0 && (outdoorCase||wetCap||(kind==21. && (key<40. || key==58. || key==62. || key>=76.)))){
    vec3 v=normalize(cameraPosition-houseP);
    vec3 tangent=vec3(n.z,0.,-n.x);
    vec2 plane=abs(n.y)>.8?houseP.xz:vec2(dot(tangent,houseP),houseP.y);
    vec2 drops=glassBeads(patina,plane*(wetCap?17.5:20.8),vec3(dot(v,tangent),v.y,0.),wetWeather);
    float caught=wetWeather*smoothstep(-.7,.0,n.y);
    vec3 scatter=vec3(.36,.44,.55)+.67*pool/(vec3(1.)+pool);
    outgoingLight=outgoingLight*(1.-caught*drops.x)+scatter*drops.y*caught;
 }
 // Recover some colour in the brightest enamel before the 8-bit cache.
 vec3 shoulder=max(outgoingLight-vec3(.65),vec3(.0));
 if(kind!=5.)outgoingLight=outgoingLight-shoulder+shoulder*.35/(shoulder+.35);
`;
export function facade(un, commercial = false, dryCourt = false) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 27,
    specular: 0x1d1b19,
  });
  if (dryCourt) mat.defines = { ...mat.defines, DRY_COURT: 1 };
  const atlas = commercial ? kanban() : null;
  const recipes = commercial ? pantry() : null;
  if (atlas) {
    mat.defines = { ...mat.defines, SHOP_LIGHTS: 1 };
    mat.addEventListener("dispose", () => {
      atlas.dispose();
      recipes.dispose();
    });
  }
  mat.onBeforeCompile = (sh) => {
    seasons(sh.uniforms, un);
    Object.assign(sh.uniforms, {
      patina: un.noiseMap,
      footing: un.shore ?? { value: null },
      rootShade: un.occlude ?? { value: 0 },
      heavens: un.sky,
      daylight: un.day,
      lampHour: un.lampHour ?? un.day,
      keySun: un.sun,
      beam: un.beam,
      overcast: un.cloud,
      seaLine: un.sea,
      litRooms: un.litRooms,
      seaside: un.coast ?? { value: 0 },
      lanterns: un.lanterns ?? { value: 1 },
      ageing: un.wear ?? { value: 0.61 },
      wetWeather: un.rain ?? { value: 0 },
      roomPools: un.spillMap ?? { value: null },
      groundWays: un.trackMap ?? { value: null },
      graniteNearby: un.graniteNearby ?? { value: 0 },
      roomShell: un.roomShell ?? { value: null },
      roomThings: un.roomThings ?? { value: null },
      roomMasks: un.roomMasks ?? { value: null },
      roomRelight: un.roomRelight ?? { value: null },
      roomCards: un.roomCards ?? { value: null },
      around: un.around ?? { value: Array(48).fill(new T.Vector3()) },
      staged: un.staged ?? { value: 0 },
      skins: un.skins ?? { value: null },
      skinned: un.skinned ?? { value: 0 },
    });
    sh.vertexShader =
      roomVertex.head +
      "attribute vec4 profile,bulbA,bulbB; varying vec4 faceUV,toLampA,toLampB;varying vec3 houseP;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      faceUV=profile;houseP=(modelMatrix*vec4(position,1.)).xyz;
      toLampA=vec4(mat3(modelMatrix)*(bulbA.xyz-position),bulbA.w);
      toLampB=vec4(mat3(modelMatrix)*(bulbB.xyz-position),bulbB.w);${roomVertex.body}`,
      );
    sh.fragmentShader =
      winter +
      cover +
      sh.fragmentShader
        .replace("#include <color_fragment>", pigment)
        .replace(
          "#include <specularmap_fragment>",
          `#include <specularmap_fragment>
      specularStrength*=shine;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      normal=bumped(-vViewPosition,normal,lean);`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz);
      vec3 spill=vec3(0.);
      float lampPower=lanterns*litRooms*(.025+1.-smoothstep(.01,.87,lampHour));
      if(toLampA.w>.01&&lampPower>0.){
        spill=lampPower*(lanternFalloff(toLampA,n,vec3(1.,.305,.098))+
              lanternFalloff(toLampB,n,vec3(1.,.541,.182)));
      }
      if(kind==5.||kind==6.) {
        vec3 incident=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.01));
        outgoingLight=kind==5.?roomView(n,faceUV.xy,incident,spill):paperView(n,faceUV.xy,key,incident,spill);
      }else if(kind==7.&&toLampA.w>1.){
        vec3 eye=normalize(cameraPosition-houseP);
        float gleam=pow(max(0.,1.-abs(dot(n,eye))),3.);
        float horizon=1.-smoothstep(.0,.32,abs(reflect(-eye,n).y-.14+.08*pat.x));
        outgoingLight+=vec3(.099,.121,.143)*(.27+.73*daylight)*(.12+gleam+.61*horizon);
      }else if(kind==9.){
        if(toLampA.w>.01){
          vec4 l=toLampB.w>.01&&dot(toLampB.xyz,toLampB.xyz)<dot(toLampA.xyz,toLampA.xyz)?toLampB:toLampA;
          float y=l.y/l.w;
          float rings=(l.w>1.?13.5:18.)*y;
          float roll=1.-smoothstep(.08,.229,abs(fract(rings)-.5));
          float ribs=1.-.38*mix(.315,roll,1.-smoothstep(.32,.79,fwidth(rings)));
          float rim=clamp(dot(n,normalize(cameraPosition-houseP)),0.,1.);
          float taper=1.-smoothstep(.235,.52,abs(y));
          vec3 emit=mix(diffuseColor.rgb,vec3(1.,.57,.196),.18+.13*rim*taper);
          outgoingLight=ribs*(outgoingLight*(.72+.24*rim)+
            emit*(.43+.83*taper)*(.54+1.9*rim*rim)*lampPower);
          // A shoulder before the 8-bit plate keeps the ribs and paper
          // colour visible even at the centre of a bright lantern.
          vec3 hot=max(outgoingLight-vec3(.69),vec3(0.));
          outgoingLight=outgoingLight-hot+hot*.31/(hot+.31);
          if(l.w>1.){
            float glassEdge=1.-smoothstep(.24,.69,rim);
            float arc=pow(rim,12.);
            outgoingLight*=vec3(1.,.77,.44)*(.48+.48*rim+.42*arc);
            outgoingLight+=lampPower*vec3(.54,.42,.24)*(roll*glassEdge+.42*arc);
          }
        }else outgoingLight+=diffuseColor.rgb*(1.97-1.86*lampHour)*litRooms;
      }else if(kind==16.){
        float bounce=1.-smoothstep(.036,.915,lampHour);
        #ifdef SHOP_LIGHTS
        outgoingLight+=diffuseColor.rgb*vec3(1.,.51,.196)*.116*bounce*litRooms*(.74+.26*key);
        #else
        outgoingLight+=diffuseColor.rgb*vec3(1.,.51,.196)*.72*bounce*litRooms*(.74+.26*key);
        #endif
      }else if(lampHour<.83&&(laid||kind==1.||kind==14.||kind==19.||kind==20.||kind==0.||kind==17.||kind==2.)){
        float warm=1.-smoothstep(.043,.83,lampHour);
        float spillGround=texture2D(roomPools,plateUV(houseP.xz)).r;
        float up=smoothstep(.04,.97,n.y);
        float wash=spillGround*(.064+.498*up);
        float shelter=laid||kind==1.||kind==14.||kind==19.?.037:.012;
        outgoingLight+=diffuseColor.rgb*vec3(1.,.451,.146)*warm*litRooms*(shelter+wash);
      }
      // Timber under a slab: lit by the rooms below it and by small lamps let
      // into the boards.
      // A strip of light under each nosing washes the riser and the tread below.
      if(stepped){
        float dusk=litRooms*(1.-.94*smoothstep(.45,1.,lampHour));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.6,.29)*dusk*(1.+2.6*daylight)*(.05+.95*exp(-max(0.,-faceUV.y)*7.5));
      }
      if(ceiling||kind==70.){
        float evening=litRooms*(1.-smoothstep(.1,.93,lampHour));
        if(kind==70.)outgoingLight=diffuseColor.rgb*(.12+2.6*evening);
        else{
          vec2 grid=(fract(faceUV.xy/vec2(1.45,1.3))-.5)*vec2(1.45,1.3);
          float r=length(grid),px=fwidth(r);
          outgoingLight+=diffuseColor.rgb*vec3(1.,.62,.32)*evening*(.42+.5*exp(-r*r*9.));
          outgoingLight+=vec3(1.,.72,.42)*2.4*evening*(1.-smoothstep(.04-px,.04+px,r));
        }
      }
      if(kind!=5.&&kind!=6.&&kind!=9.)outgoingLight+=diffuseColor.rgb*spill;
      // A light mineral court returns more daylight to an eave than grass.
      // Read both the point below the wall and a short distance along
      // its normal. A recessed screen can see the street across a step.
      if(graniteNearby>.5 && daylight>.035){
        vec4 pavement=texture2D(groundWays,plateUV(houseP.xz));
        vec4 fore=texture2D(groundWays,plateUV(houseP.xz+.803*n.xz));
        float sky=max(smoothstep(.004,.205,pavement.g)*smoothstep(.76,.94,pavement.a),
           smoothstep(.014,.267,fore.g)*smoothstep(.76,.94,fore.a));
        float angle=.84-.38*n.y;
        if(kind==44.)angle*=1.8;
        float gate=sky*daylight*(1.-smoothstep(2.6,6.,houseP.y-seaLine));
        vec3 bounce=vec3(1.,.839,.66)*gate*angle;
        outgoingLight+=bounce*diffuseColor.rgb*(kind==6.?.049:.356);
        if(kind==45.||kind==46.){
          float translucence=kind==45.?.62:.26;
          vec3 from=normalize(cameraPosition-houseP);
          float wax=pow(max(0.,dot(n,normalize(vec3(.363,.886,-.08)+from))),18.);
          outgoingLight+=(kind==45.?.049:.14)*gate*vec3(.997,.964,.801)*wax;
          outgoingLight+=diffuseColor.rgb*vec3(1.,.959,.86)*gate*(.19+translucence*(.61+.28*n.y));
        }else if(kind==9. && toLampA.w>.01){
           vec3 fibres=texture2D(patina,(houseP.xy+houseP.zz*vec2(.73,.65))*1.264).rgb-.5;
           vec4 l=dot(toLampB.xyz,toLampB.xyz)<dot(toLampA.xyz,toLampA.xyz)&&toLampB.w>.01?toLampB:toLampA;
           float d=l.y/max(l.w,.015);
           float support=smoothstep(.263,.523,abs(d));
           float ring=abs(fract(d*18.)-.5);
           float rib=1.-smoothstep(.036,.105+min(.24,w*8.),ring);
           float paper=.951+.411*fibres.g+.36*pat.r+.282*fibres.r;
           float silk=smoothstep(.1,.98,dot(n,normalize(cameraPosition-houseP)));
           outgoingLight+=(.236+.511*silk)*mix(diffuseColor.rgb,vec3(.703,.391,.181),.24)
                         *gate*(1.-.58*support);
           outgoingLight*=mix(1.,paper+.162*ring-.241*rib,sky);
        }else if(kind==1.||kind==14.||kind==0.||kind==18.||kind==2.||kind==20.||kind==7.||kind==44.){
          vec3 flake=texture2D(patina,(grainP.xy+grainP.zz*vec2(-.5,.87))*.704).rgb-.5;
          float pores=smoothstep(.221,.47,flake.x+.225*pat.g);
          float timber=0.;
          if(kind==1.||kind==14.){
           vec3 grain=texture2D(patina,(p*vec2(.042,.862)+key)).rgb-.5;
           timber=.476*grain.x+.393*grain.y+.16*darkPat.b;
          }
          outgoingLight*=1.+sky*(.218*pat.x+.101*flake.z-.145*pores+timber);
          if(kind==18.){
            vec3 yarn=texture2D(patina,p*2.83).gbr-.5;
            float weave=sin(p.x*1610.)*cos(p.y*1104.);
            float tie=(1.-smoothstep(.0008,.0018+w*.58,abs(p.y+.027)))*smoothstep(.231,.541,fract(p.x*89.));
            // Rough, translucent cloth. The glancing folds, especially
            // against a dark door, pick up a softer coloured sheen.
            float rim=1.-abs(dot(n,normalize(cameraPosition-houseP)));
            outgoingLight+=(vec3(.051,.014,.006)+diffuseColor.rgb*.61)*gate*rim;
            outgoingLight*=1.+sky*(.37*flake.x+.275*flake.b+.243*pat.g+.18*weave*(1.-smoothstep(.002,.007,w))+.21*tie+.49*yarn.y+.36*yarn.r);
          }
        }
      }

      #include <opaque_fragment>`,
        );
    if (dryCourt) {
      sh.fragmentShader = sh.fragmentShader
        .replace("void main() {", raking + "\nvoid main() {")
        .replace("float shine=1.;", "float shine=1.;\n" + gardenPigment)
        .replace("value*=1.-rootShade*", "value*=1.-bedOcclusion*rootShade*")
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n" + gardenNormals,
        );
    }
    if (atlas) {
      sh.uniforms.lettersMap = { value: atlas };
      sh.uniforms.pantryMap = { value: recipes };
      sh.uniforms.pavingPass = un.pavingPass ?? { value: 0 };
      sh.uniforms.mirrorLevel = un.streetY ?? { value: -100 };
      sh.vertexShader =
        "attribute vec3 irradianceAtVertex; attribute vec4 lightMoment; varying vec3 localFlux,incidentMoment; varying vec2 boxFace;\n" +
        sh.vertexShader.replace(
          "faceUV=profile;",
          "localFlux=irradianceAtVertex;incidentMoment=mat3(modelMatrix)*lightMoment.xyz/127.; float i=lightMoment.w; boxFace=i>0.?vec2(i==2.||i==3.?1.:0.,i>=3.?1.:0.):vec2(.5);faceUV=profile;",
        );
      sh.fragmentShader =
        gleamGLSL +
        "uniform float pavingPass,mirrorLevel; uniform sampler2D lettersMap,pantryMap; varying vec3 localFlux,incidentMoment; varying vec2 boxFace;\n" +
        sh.fragmentShader.replace(
          "#include <opaque_fragment>",
          storefront +
            "\n#include <opaque_fragment>\n if(wetWeather>.0&&kind!=65.&&kind!=33.&&gl_FragColor.a>.999)gl_FragColor.a=254./255.;",
        );
    }
  };
  if (un.refractBed)
    throughWater(lampLit(litPlane(mat, un.solarDepth), un), un);
  return mat;
}

export function asGeometry(mesh) {
  // One pair of local sources per lot, not one pair per vertex. All
  // dwellings and spans still use the same material and shadow program.
  const geo = new T.InstancedBufferGeometry();
  geo.instanceCount = 1;
  if (mesh.incoming)
    geo.setAttribute(
      "lightMoment",
      new T.BufferAttribute(mesh.incoming, 4, false),
    );
  if (mesh.flux)
    geo.setAttribute(
      "irradianceAtVertex",
      new T.BufferAttribute(mesh.flux, 3, true),
    );
  const bulbs = new Float32Array(8);
  for (let i = 0; i < Math.min(2, mesh.lamps?.length ?? 0); i++)
    bulbs.set(mesh.lamps[i], 4 * i);
  const lamps = new T.InstancedInterleavedBuffer(bulbs, 8);
  geo.setAttribute("bulbA", new T.InterleavedBufferAttribute(lamps, 4, 0));
  geo.setAttribute("bulbB", new T.InterleavedBufferAttribute(lamps, 4, 4));
  const vb = new T.InterleavedBuffer(mesh.vertices, 13);
  for (const [name, n, start] of [
    ["position", 3, 0],
    ["normal", 3, 3],
    ["color", 3, 6],
    ["profile", 4, 9],
  ])
    geo.setAttribute(name, new T.InterleavedBufferAttribute(vb, n, start));
  geo.setIndex(new T.BufferAttribute(mesh.indices, 1));
  geo.computeBoundingSphere();
  geo.userData.reach = mesh.reach;
  return geo;
}
// An uncoated, parallel thin plate. Two Fresnel interfaces, negligible
// deflection for an architectural pane, no duplicate image of the room.
// Environment terms are an analytic sky and a dark reflected horizon.
export function windows(un) {
  const material = new T.ShaderMaterial({
    uniforms: {
      heavens: un.sky,
      daylight: un.day,
      lampHour: un.lampHour ?? un.day,
      keySun: un.sun,
      beam: un.beam,
      overcast: un.cloud,
      lake: un.water,
      floorLine: un.sea,
      plateSpan: un.plateSpan,
      plateGrid: un.plateGrid,
      coast: un.shore,
      stand: un.footMap,
      pattern: un.noiseMap,
      rainfall: un.rain ?? { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 eyeRay, worldN, here;
      attribute float rainExposure;
      varying float catchRain;
      void main(){
        vec4 P=modelMatrix*vec4(position,1.);
        here=P.xyz;worldN=mat3(modelMatrix)*normal;catchRain=rainExposure;
        eyeRay=cameraPosition-P.xyz;
        gl_Position=projectionMatrix*viewMatrix*P;
      }`,
    fragmentShader: `${plateGLSL}
      uniform vec3 heavens,keySun;
      uniform float beam,daylight,overcast;
      uniform float floorLine;
      uniform sampler2D coast,stand,pattern;
      uniform vec3 lake;
      varying vec3 eyeRay,worldN,here;
      varying float catchRain;
      uniform float rainfall;
      // Droplets adhere only to the panes facing the weather. Use the
      // pane tangent and the installed height so a turn of the camera
      // changes the catchlight without moving a single drop.
      ${glassBeads}

      void main(){
        vec3 N=normalize(worldN),E=normalize(eyeRay);
        vec3 R=reflect(-E,N);
        float cosI=clamp(dot(E,N),0.,1.);
        const float eta=1.515;
        float cosT=sqrt(1.-(1.-cosI*cosI)/(eta*eta));
        float rp=(eta*cosI-cosT)/(eta*cosI+cosT);
        float rs=(cosI-eta*cosT)/(cosI+eta*cosT);
        float F=.5*(rp*rp+rs*rs);
        float reflectance=2.*F/(1.+F);
        vec3 sky=mix(vec3(.096,.132,.105)*(.08+.92*daylight),heavens*.806+.195*daylight,smoothstep(-.05,.155,R.y));
        sky+=vec3(.83,.71,.56)*pow(max(0.,dot(R,keySun)),186.)*daylight*beam*(1.-overcast);
        // The small panes are shaded only on a new view. Trace the local
        // height field for a reflected bank or the neighbouring water.
        vec2 st=here.xz+R.xz*max(.1,here.y-floorLine)/max(.08,-R.y);
        float d=texture2D(coast,nodeUV(clamp(st,-plateSpan.xy,plateSpan.xy))).r;
        vec2 shoreUV=clamp(plateUV(here.xz+R.xz*(here.y-floorLine-max(.0,d))/max(.08,-R.y)),.0,1.);
        float occ=texture2D(stand,shoreUV).r;
        float onLand=smoothstep(-.17,.23,d);
        vec3 trees=vec3(.143,.17,.082)*(1.-.86*occ);
        vec2 gr=texture2D(pattern,st*vec2(.042,.128)).rg;
        vec3 waves=mix(lake*.72+.042,heavens*.78+.12,.18+.64*gr.x*gr.y);
        vec3 land=mix(waves,trees,onLand);
        sky=mix(sky,land*(.097+.903*daylight),smoothstep(-3.,5.,plateMargin(st))*(1.-smoothstep(-.21,.015,R.y)));
        float alpha=reflectance+.092*(1.-reflectance);
        vec3 light=sky*reflectance+.015*vec3(.24,.681,.873)*daylight;
        if(catchRain>.001&&rainfall>.01&&length(eyeRay)<9.){
          vec3 tangent=vec3(N.z,0.,-N.x);
          vec3 V=vec3(dot(tangent,E),E.y,cosI);
          vec2 pos=vec2(dot(tangent,here),here.y);
          vec2 rain=glassBeads(pattern,pos*21.6,V,rainfall)+.43*glassBeads(pattern,pos*vec2(49.7,48.41),V,rainfall);
          rain*=catchRain*rainfall*(1.-smoothstep(5.1,8.94,length(eyeRay)));
          float shade=clamp(rain.x+rain.y*.34,0.,1.);
          alpha=alpha+shade*(1.-alpha);
          light=light*(1.-shade)+vec3(.88,.947,1.)*rain.y*(.65+.35*daylight);
        }
        gl_FragColor=vec4(light/max(.001,alpha),alpha);
        #include <colorspace_fragment>
      }`,
  });
  material.defaultAttributeValues.rainExposure = [0];
  return material;
}
export function attachWindows(obj, mesh, glass) {
  for (const old of obj.children)
    if (!old.userData.depthOnly) old.geometry.dispose();
  obj.clear();
  if (!mesh.panes?.length) return;
  const geo = new T.BufferGeometry();
  const data = new T.InterleavedBuffer(mesh.panes, mesh.paneStride ?? 6);
  if (mesh.paneStride === 7)
    geo.setAttribute(
      "rainExposure",
      new T.InterleavedBufferAttribute(data, 1, 6),
    );
  geo.setAttribute("position", new T.InterleavedBufferAttribute(data, 3, 0));
  geo.setAttribute("normal", new T.InterleavedBufferAttribute(data, 3, 3));
  geo.computeBoundingSphere();
  obj.add(new T.Mesh(geo, glass));
}
export function settlement(scene, un, canvas, view, furnish) {
  let visible = 0;
  function record(_r, _s, camera) {
    if (camera === view) visible++;
  }
  const root = new T.Group();
  scene.add(root);
  const surveyLights = beacons(root, un);
  const rise = airborne(root, un),
    play = arcadeScreens(root, un);
  let illuminated;
  const skin = (mesh) =>
    mesh.flux ? (illuminated ??= facade(un, true)) : surface;
  const surface = facade(un),
    glass = windows(un);
  // Draw only the depth of solid volumes before the terrain. Material
  // ordering keeps this inside the same multisample render pass. The
  // identical refraction transform matters on pilings and bridge arches.
  // It lies a hair behind the real surface: two programs may round the same
  // point differently, and a floor would then lose against itself.
  const primer = new T.MeshBasicMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  });
  throughWater(primer, un);
  function prime(obj) {
    const mesh = thinOut(new T.Mesh(obj.geometry, primer));
    mesh.renderOrder = -88;
    mesh.userData.depthOnly = true;
    mesh.raycast = () => {};
    obj.add(mesh);
  }
  // The pool moves while the rest of the house is a still picture.
  let bath = null;
  function basin() {
    const mesh = new T.Mesh(poolShape(), (bath ??= poolWater(un)));
    mesh.layers.set(1);
    mesh.layers.enable(2);
    mesh.raycast = () => {};
    return mesh;
  }
  const plots = new Map();
  const blanket = blanketMaterial(un);
  throughWater(lampLit(litPlane(blanket, un.solarDepth), un), un);
  function drape(obj, active) {
    if (active && !obj.drift && obj.pitches?.length) {
      obj.drift = new T.Mesh(snowSheet(obj.pitches), blanket);
      obj.add(obj.drift);
    }
    if (obj.drift) obj.drift.visible = active;
  }
  function snowCover(enabled) {
    for (const obj of plots.values())
      drape(obj, enabled && un.snow.value > 0.138);
  }
  let paths = null,
    alignment = null;
  function known() {
    return {
      ...Object.fromEntries(
        [...plots].map(([id, obj]) => [id, obj.userData.key]),
      ),
      ...(illuminated
        ? {
            fixtures: Object.fromEntries(
              [...plots]
                .filter(([, obj]) => obj.userData.fixtures)
                .map(([id, obj]) => [id, obj.userData.fixtures]),
            ),
          }
        : {}),
      objects: Object.fromEntries(
        [...plots]
          .filter(([, obj]) => obj.userData.objects)
          .map(([id, obj]) => [id, obj.userData.objects]),
      ),
      court: courtCache,
      ways: alignment,
    };
  }
  let garden = null,
    courtCache = null,
    courtMaterial = null;
  function courtyards(packet) {
    if (packet?.cached || (!garden && !packet)) return;
    if (garden) {
      root.remove(garden);
      garden.geometry.dispose();
      garden = null;
    }
    courtCache = packet ? { key: packet.key, contacts: packet.contacts } : null;
    canvas.dataset.courts = String(packet?.sites.length ?? 0);
    canvas.dataset.courtTriangles = String(
      (packet?.mesh?.indices.length ?? 0) / 3,
    );
    if (packet?.mesh?.indices.length) {
      garden = new T.Mesh(
        asGeometry(packet.mesh),
        (courtMaterial ??= facade(un, false, true)),
      );
      prime(garden);
      garden.receiveShadow = garden.castShadow = true;
      garden.layers.enable(3);
      root.add(garden);
    } else {
      courtMaterial?.dispose();
      courtMaterial = null;
    }
  }
  function tracks(ways) {
    courtyards(ways?.courtyard);
    if (!ways || ways.cached) return;
    canvas.dataset.paths = String(ways.count);
    canvas.dataset.spans = String(ways.spans);
    alignment = ways.key
      ? {
          key: ways.key,
          contacts: ways.contacts,
          piers: ways.piers,
          canal: ways.canal,
          waterfront: ways.waterfront,
          standing: ways.standing,
          fixtures: ways.mesh?.fixtures,
        }
      : null;
    if (paths) {
      root.remove(paths);
      paths.geometry.dispose();
      paths = null;
    }
    const tex = un.trackMap.value;
    const [cols, rows] = plateIn(un).map(1024);
    const packed = ways.mask?.length === 4 * cols * rows;
    const urban = packed && ways.hasAsphalt;
    const format = packed ? T.RGBAFormat : T.RedFormat;
    if (format !== tex.format) {
      tex.dispose();
      tex.format = format;
    }
    un.streetY.value = ways.streetLevel ?? -100;
    un.graniteNearby.value = ways.hasGranite ? 1 : 0;
    for (const [k, p] of un.hiddenSetts.value.entries()) {
      const stone = ways.stones?.[k];
      if (stone) p.set(stone.x, stone.z, Math.cos(stone.a), Math.sin(stone.a));
      else p.set(200, 200, 1, 0);
    }
    if (ways.mask) {
      if (tex.image.width !== cols || tex.image.height !== rows) tex.dispose();
      tex.image = { data: ways.mask, width: cols, height: rows };
      tex.needsUpdate = true;
    } else if (tex.image.width > 1) {
      tex.dispose();
      tex.image = { data: new Uint8Array(1), width: 1, height: 1 };
      tex.needsUpdate = true;
    }
    un.showTrack.value = urban ? 2 : packed ? 1.25 : ways.mask ? 1 : 0;
    canvas.dataset.pathTriangles = String((ways.mesh?.indices.length ?? 0) / 3);
    if (ways.mesh?.indices.length) {
      paths = new T.Mesh(asGeometry(ways.mesh), skin(ways.mesh));
      prime(paths);
      paths.receiveShadow = paths.castShadow = true;
      paths.layers.enable(3);
      root.add(paths);
    }
  }
  function update(entries, ways) {
    tracks(ways);
    surveyLights(entries);
    const live = new Set();
    let count = 0;
    for (const { h, y, key, mesh } of entries) {
      let obj = plots.get(h.id);
      if (!obj) {
        obj = thinOut(new T.Mesh(asGeometry(mesh), skin(mesh)));
        obj.castShadow = obj.receiveShadow = true;
        if (!h.stair) obj.onAfterRender = record;
        obj.layers.enable(3);
        root.add(obj);
        plots.set(h.id, obj);
      } else if (mesh) {
        obj.geometry.dispose();
        obj.geometry = asGeometry(mesh);
        obj.material = skin(mesh);
      }
      if (mesh) {
        if (h.style >= 4) furnish?.();
        attachWindows(obj, mesh, glass);
        prime(obj);
        if (h.style === 6) obj.add(basin(), flames(un, burner));
        obj.drift = null;
        obj.pitches = mesh.pitches;
      }
      obj.position.set(h.x, y, h.z);
      obj.rotation.y = (h.angle * Math.PI) / 180;
      obj.userData = {
        h,
        key,
        steam: mesh ? mesh.steam : obj.userData.steam,
        games: mesh ? mesh.games : obj.userData.games,
        guests: mesh ? mesh.guests : obj.userData.guests,
        fixtures: mesh ? mesh.fixtures : obj.userData.fixtures,
        objects: mesh ? mesh.objects : obj.userData.objects,
        pads: mesh ? mesh.pads : obj.userData.pads,
      };
      obj.updateMatrixWorld(true);
      live.add(h.id);
      count +=
        obj.geometry.index.count / 3 +
        (obj.children[0]?.material === glass
          ? obj.children[0].geometry.attributes.position.count
          : 0) /
          3;
      drape(obj, un.snow.value > 0.138);
    }
    for (const [id, obj] of plots) {
      if (!live.has(id)) {
        root.remove(obj);
        obj.geometry.dispose();
        for (const child of obj.children)
          if (!child.userData.depthOnly) child.geometry.dispose();
        plots.delete(id);
      }
    }
    if (
      illuminated &&
      !entries.some((e) => e.h.shop) &&
      paths?.material !== illuminated
    ) {
      illuminated.dispose();
      illuminated = null;
    }
    rise(plots);
    play(plots);
    canvas.dataset.houses = String(entries.filter(({ h }) => !h.stair).length);
    canvas.dataset.stairs = String(entries.filter(({ h }) => h.stair).length);
    canvas.dataset.bricks = String(count);
  }
  function countVisible() {
    if (canvas.dataset.visibleHouses !== String(visible))
      canvas.dataset.visibleHouses = String(visible);
    visible = 0;
  }
  return { root, known, update, plots, countVisible, snowCover };
}
