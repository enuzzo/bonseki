import { span, courses } from "../land/hidden-stones.mjs";
// The same bed of setts continues through an intersection. The staggered
// centres are sqrt(2) half-spans from their neighbours. Of the two circles
// covering a point, keep the arc in the lower row until its outer rim.
// Each course has an integer number of wedge shaped stones, all close to
// 13 cm wide. Never use derivatives of the discontinuous polar coordinates.
export const fans = `
uniform vec4 hiddenSetts[3];
// A deliberate change of stone. Measurements in metres, contours cut into
// the block. Resolve lettering only when the camera is close enough.
float luckyShape(vec2 p,int kind) {
 if(kind==0) {
   // Two lobes flow into a tapered lower point.
   p.x=abs(p.x);
   float roundTop=length(p-vec2(.014,.012))-.018;
   return min(roundTop,max(.818*p.x-.576*p.y-.0202,p.y-.012));
 }
 if(kind==1){
   float a=atan(p.x,p.y+.0000001);
   a=abs(mod(a+.628319,1.256637)-.628319);
   vec2 r=vec2(sin(a),cos(a))*length(p);
   return dot(r-vec2(0.,.037),vec2(.915,.404));
 }
 return (abs(p.x)*1.21+abs(p.y)-.035)*.67;
}
void incisions(vec2 q,float px,vec3 chips,inout vec3 dye,inout float height){
 if(px>.027)return;
 for(int k=0;k<3;k++){
   vec4 m=hiddenSetts[k];
   vec2 v=q-m.xy;
   if(dot(v,v)>.004)continue;
   vec2 p=vec2(dot(v,vec2(-m.w,m.z)),dot(v,m.zw));
   // In the photographs the pink stone nearly fills one sett. Its
   // rounded arris sits against a bed of compacted grey grit. The other
   // two cuts are slimmer stars of paler mineral, with no coloured glaze.
   float size=k==0?1.48:1.15;
   float d=luckyShape(p/size,k)*size+.0017*chips.x+.0013*chips.y;
   float a=max(.0004,.31*px);
   float heart=k==0?1.:0.;
   float inlay=1.-smoothstep(-a,a,d);
   float edge=1.-smoothstep(.00035-a,.0018+.0016*heart+a,abs(d));
   float roll=1.-smoothstep(.0012,.0049+.0013*heart+a,abs(d));
   float opacity=1.-smoothstep(.005,.026,px);
   vec3 tint=k==0?vec3(.445,.261,.227):k==1?vec3(.425,.411,.365):vec3(.347,.39,.39);
   float value=dot(dye,vec3(.22,.69,.09));
   tint*=.39+2.03*value+.14*chips.z;
   dye=mix(dye,tint,inlay*opacity);
   vec3 seam=vec3(.059,.053,.048)*(.98+.46*chips.r+.77*chips.b);
   dye=mix(dye,seam,(.68*edge+.23*roll)*opacity);
   height+=(.0012*inlay-.0018*edge-.002*roll)*opacity;
 }
}

vec4 fanPaving(vec2 q,float margin,vec3 fine,vec3 grit,float sunken,float station){
 vec2 pixel=fwidth(q);
 float px=length(pixel);
 float visible=1.-smoothstep(.049,.161,px);
 vec3 spice=texture2D(noiseMap,q*109./256.).rgb-.5;
 vec3 quartz=texture2D(noiseMap,(q*221.+127.)/256.).rgb-.5;
 vec2 v=(q.yx+vec2(.004)*spice.rg+vec2(.012)*fine.zy-.006)/${span};
 float row=floor(v.y);
 vec2 center=vec2(2.*floor(.5*(v.x-mod(row,2.)+1.))+mod(row,2.),row);
 vec2 p=v-center;
 float dir=p.x<0.?-1.:1.;
 vec2 lower=vec2(p.x-dir,p.y+1.);
 if(dot(lower,lower)<2.){
    center+=vec2(dir,-1.);
    p=lower;
 }
 float radius=length(p)*${courses / Math.SQRT2};
 float ring=min(${courses - 1}.,floor(radius));
 float blocks=floor((ring+.5)*6.2831853+.5);
 float arc=atan(p.x,max(p.y,.00001))*blocks*.15915494+mod(ring,2.)*.5+.25;
 vec2 id=vec2(23.*center.x+ring,101.*center.y+floor(arc));
 float stone=hash(id+17.27);
 float hue=hash(id+46.35);
 vec2 d=abs(fract(vec2(arc,radius))-.5);
 // Chamfer the corners before the split in the granite.
 vec2 corner=max(d-.364,0.);
 float joint=.136-length(corner)+.014*spice.y+.024*spice.z+.012*quartz.x;
 float bevel=clamp(.65*px/.131,.004,.23);
 float cut=1.-smoothstep(.002-bevel,.033+bevel,joint);
 float inside=smoothstep(.011,.082+bevel,joint);
 float mottling=.44*spice.r+.39*quartz.g+.23*(grit.x-.5)+.31*(grit.z-.5);
 float fleck=smoothstep(.31,.52,spice.z+.43*quartz.r+.21*spice.r);
 float silica=1.-smoothstep(-.56,-.39,spice.r+.3*quartz.g);
 float n=.5+visible*(stone-.5);
 vec3 settle=mix(vec3(.223,.227,.232),vec3(.418,.377,.318),n);
 settle+=vec3(.032,.016,-.025)*visible*(hue-.5);
 settle*=.93+(.19*fleck-.29*silica)+mottling*.65;
 vec3 mortar=vec3(.056,.05,.043)*(.94+.26*spice.g);
 float seam=mix(.123,cut,visible);
 settle=mix(settle,mortar,seam);
 float y=visible*(.005*stone+.005*inside-.002*cut)+.0023*mottling+.001*quartz.r;
 // Near the edge two narrow rows of long granite stones run beside a dark runnel.
 float m=margin;
 float divisions=station*1.53;
 float slot=abs(fract(divisions+.5)-.5);
 float sep=(1.-smoothstep(.002,.012+px,slot))*(1.-smoothstep(.031,.153,px));
 float lip=abs(m-.042);
 float border=1.-smoothstep(.164,.178+px,lip);
 float trough=1.-smoothstep(.038,.05+px,lip);
 vec3 kerb=vec3(.332,.315,.29)*(.812+.32*grit.b+.25*spice.g+.21*quartz.b);
\x20
 kerb*=1.-.52*sep;
 kerb=mix(kerb,vec3(.064,.061,.053)*(.62+grit.r)+vec3(.145,.141,.129)*fleck,trough);
 settle=mix(settle,kerb,border);
 y+=.008*border-.008*border*sep-.025*trough;
 float outside=1.-smoothstep(-.153,-.106+px,m);
 float moss=smoothstep(.54,.65,.56*grit.z+.44*fine.x+.21*spice.x);
 vec3 pebble=mix(vec3(.358,.338,.299),vec3(.093,.131,.029),moss);
 pebble*=.64+.58*grit.r+.38*spice.g+.26*quartz.b;
 settle=mix(settle,pebble,outside);
 y+=outside*(.007*grit.y+.012*moss+.004*spice.g);
 // Each sample has an explicit footprint even in a divergent fragment
 // group. Preserve dark mica specks alongside the larger quartz grains.
 vec3 chips=spice;
 if(px<.009){
    vec3 grain=textureLod(noiseMap,mat2(.91,.42,-.42,.91)*q*(623./256.),max(0.,log2(px*371.))).rgb-.5;
    vec3 sand=textureLod(noiseMap,q*(1433./256.)+.17,max(0.,log2(px*872.))).gbr-.5;
    float near=1.-smoothstep(.0013,.0089,px);
    float mica=smoothstep(.22,.43,grain.g+.43*quartz.r+.33*sand.r);
    float crystal=smoothstep(.225,.52,grain.b+.49*quartz.b+.33*sand.g);
    float pits=.69*grain.r+.49*sand.r+.22*sand.b;
    settle*=1.+near*(pits-.51*mica+.48*crystal);
    settle+=near*vec3(.024,.024,.021)*crystal;
    y+=near*(.00097*pits-.00034*mica+.00024*crystal);
    chips+=near*(grain+.45*sand);
 }
 incisions(q,px,chips,settle,y);
 return vec4(settle*(1.-.39*sunken),y);
}
`;
