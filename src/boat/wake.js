import { plateGLSL } from "../land/plate.mjs";
import { wakeSamples } from "./helm.mjs";
export const wake = `${plateGLSL}
uniform sampler2D reflectionMap;
uniform vec4 vessel;
uniform vec3 drive;
uniform float nightCabin;
uniform vec4 sternLine[${wakeSamples}];
uniform float wash;
// The trail belongs to propeller positions in the water, not to today's
// heading. The history is spaced by distance, independent of frame rate.
float disturbedWater(vec2 q,float depth,float footprint,inout vec2 slope){
 vec2 rel=q-vessel.xy;
 if(wash<=.0||drive.x<0.||drive.y<1.5||dot(rel,rel)>441.||depth<.05)return .0;
 vec4 a=sternLine[0];
 float d2=30.,arc=0.,power=.0;
 vec2 across=vec2(0.),arm=vec2(0.);
 for(int i=1;i<${wakeSamples};i++){
   if(float(i)>=drive.y)break;
   vec4 b=sternLine[i];
   vec2 segment=b.xy-a.xy;
   float length2=max(.00001,dot(segment,segment));
   float t=clamp(dot(q-a.xy,segment)/length2,.0,1.);
   vec2 d=q-(a.xy+t*segment);
   float e=dot(d,d);
   if(e<d2){
     d2=e;arc=mix(a.z,b.z,t);power=mix(a.w,b.w,t);
     arm=d;across=vec2(-segment.y,segment.x)*inversesqrt(length2);
   }
   a=b;
 }
 if(power<.001||d2>25.)return .0;
 float offset=dot(arm,across);
 float t=sqrt(d2);
 float fade=wash*power*smoothstep(.03,.51,arc)*(1.-smoothstep(8.7,15.2,arc))
    *smoothstep(.06,.68,depth)*(1.-smoothstep(19.,23.,length(rel)));
 float envelope=.91+.329*arc;
 if(t>envelope+1.4||fade<.001)return .0;
 float footprintLOD=log2(max(1.,footprint*18.));
 vec2 adv=vec2(.23,-.33)*time;
 vec3 coarse=seaNoise((q*3.1+adv)/256.,0.).rgb;
 vec3 fine=seaNoise((q*18.-adv*3.2)/256.,footprintLOD).rgb;
 float lace=.49*coarse.x+.22*coarse.y+.29*fine.z;
 float belt=abs(t-envelope+.31*(coarse.z-.5));
 float rotor=1.-smoothstep(.07,.6+.135*arc,t+.52*(coarse.y-.43));
 float wing=1.-smoothstep(.026,.38+.026*arc,belt);
 float rip=(t-envelope)*8.4;
 float lambda=6.283185*pow(max(1.,drive.x*4.63),2.)/9.81;
 float chop=sin(6.283185*(arc-.22*t*t)/max(.96,lambda));
 vec2 normal=across*sign(offset);
 slope+=fade*(normal*(sin(rip)-.36*cos(rip*2.15))*.29*exp(-belt*1.41)
       +vec2(-across.y,across.x)*chop*.147*rotor+(fine.xy-.5)*rotor*.41);
 // A narrow aerated core persists in the propeller track, with
 // detached flecks at its shoulders. Both follow recorded stern poses.
 float core=1.-smoothstep(.06,.48+.065*arc,t+.34*(coarse.z-.5));
 float flecks=smoothstep(.35,.68,.57*fine.y+.43*coarse.x);
 return min(1.,fade*((rotor*1.6+wing*1.21)*smoothstep(.23,.66,lace)
       +core*(.56+1.62*flecks)+wing*flecks*.62));
}
// Invert width(t) of the real loft. F / |grad F| gives distances in
// metres at the perimeter and remains well-conditioned on both ends.
float chine(vec2 uv){
 float t=uv.x/3.324;
 float m=t<0.?2.857143:1.388889;
 float w=1.171*(1.-.09*t);
 float y=abs(uv.y)/w;
 float dm=m*pow(y,m-1.)/w;
 float F=t*t+dm*w*y/m-1.;
 vec2 gradient=vec2((2.*t+.10539*y*dm)/3.324,dm);
 return F*inversesqrt(.0001+dot(gradient,gradient));
}
void boatWater(inout vec3 col,inout vec3 env,vec2 q,vec2 slope,float grain,float lux,float filterLight,float depth,vec3 underwater,float trail){
 vec2 p=q-vessel.xy;
 if(drive.x<0.||depth<.01||dot(p,p)>625.)return;
 vec2 f=vessel.zw,r=vec2(-f.y,f.x);
 vec2 l=vec2(dot(p,f),dot(p,r));
 float dist=chine(l);
 if(dot(p,p)<81.){
  vec2 projectedSun=vec2(dot(f,sun.xz),dot(r,sun.xz));
  vec2 dive=vec2(dot(f,underwater.xz),dot(r,underwater.xz))/max(.36,-underwater.y);
  vec2 projectedRay=projectedSun*inversesqrt(1.333*1.333-1.+sun.y*sun.y);
  vec2 floorShade=l+(dive+projectedRay)*min(6.6,depth);
  vec2 rig=floorShade+projectedSun*.86/max(.34,sun.y);
  float penumbra=.09+.028*depth;
  float shadow=1.-smoothstep(-penumbra,penumbra,min(chine(floorShade),chine(rig)));
  float shadeFilter=day*min(1.,beam)*(1.-.86*cloud)*exp(-depth*.116)*(1.-smoothstep(6.6,8.98,length(p)));
  float seal=exp(-6.3*max(.0,dist));
  col*=1.-.806*shadow*shadeFilter;
  col*=1.-.61*exp(-1.97*max(.0,dist))-.24*seal;
  // The portion of the hull below the waterline lives in the moving
  // layer, not the dry backdrop. Intersect three sections of the keel.
  if(dist<1.035){
    float keel=chine((l+dive*.13)*vec2(1.008,1.046));
    keel=min(keel,chine((l+dive*.34)*vec2(1.02,1.226)));
    keel=min(keel,chine((l+dive*.56)*vec2(1.035,1.488)));
    float cover=1.-smoothstep(-.03,.024,keel);
    vec3 paint=mix(vec3(.006,.026,.032),water*.59,.31+dist*.29)*lux;
    col=mix(col,paint,cover*.88);
  }
  vec2 dir=normalize(cameraPosition.xz-vessel.xy+vec2(.0001));
  float reach=max(0.,dot(p,dir)-.79);
  float spread=smoothstep(.06,3.8,reach);
  vec2 acrossEye=vec2(-dir.y,dir.x);
  // Tiny changes of the normal stretch the image more in the viewing
  // direction than sideways. Keep it attached at the contact patch.
  float strength=smoothstep(.02,.85,amp);
  vec2 shift=(slope+.96*dir*dot(slope,dir))*(.47+spread*4.82);
  shift+=strength*spread*acrossEye*(grain-.5)*.24;
  vec2 uv=.5+(p+clamp(shift,vec2(-1.32),vec2(1.32)))/18.;
  float footprint=length(fwidth(uv))*149.;
  float lod=log2(max(1.,footprint+strength*(.45+spread*2.4)));
  vec4 image=textureLod(reflectionMap,uv,min(4.25,lod));
  vec3 reflected=image.rgb/max(.08,image.a);
  float mask=image.a*(1.-smoothstep(6.7,8.94,length(p)));
  float broken=mix(1.,.51+.43*grain,spread*strength);
  // Moving hull is absent from the static bed pass. Attenuate the
  // transmitted skylight beneath its silhouette in the near field.
  col*=1.-.44*seal*day;
  env=mix(env,reflected,mask*broken);
  float along=dot(p,dir),side=dot(p,vec2(-dir.y,dir.x));
  float lamp=exp(-abs(side+dot(slope,vec2(-dir.y,dir.x))*3.35)*2.65-abs(along-2.1)*.52);
  lamp*=smoothstep(.0,1.2,along)*(.46+1.94*n(vec2(along*6.-time,side*.8)));
  col+=vec3(1.,.43,.094)*(1.-day)*lamp*(.052+1.79*pow(grain,3.))*filterLight*nightCabin;
 }
 float bow=(1.-smoothstep(.018,.28,abs(dist-.056-.092*(grain-.5))))*smoothstep(.33,2.4,l.x);
 if(river>.5){
   vec2 current=texture2D(hydroField,nodeUV(q)).xy*speed;
   float upstream=max(0.,-dot(current,p)/max(.4,length(p)));
   float ripple=1.-smoothstep(.015,.18,abs(dist-.081+.045*(grain-.5)));
   col=mix(col,vec3(.69,.85,.86)*lux,min(.58,ripple*upstream*(.22+.69*grain)));
 }
 float spray=0.,fillet=0.;
 if(abs(dist)<.69){
   vec2 bubbles=l+vec2(time*(.085+drive.x*1.9),.0);
   vec2 pores=seaNoise((bubbles*26.+slope*5.7)/256.).xy;
   spray=smoothstep(.46,.79,.51*pores.x+.27*n(bubbles*7.)+.22*grain);
   float shoulder=1.-smoothstep(.035,.38,abs(dist-.12+.21*(pores.y-.5)));
   bow+=shoulder*smoothstep(-1.6,1.3,l.x)*spray*1.92;
   fillet=(1.-smoothstep(.002,.057,abs(dist-.012+.076*(pores.y-.5))))*(.042+.37*amp+.84*drive.x)*spray;
 }
 float white=(fillet+bow*(.22*amp*spray+drive.x)+trail)*(.33+1.37*grain);
 col=mix(col,vec3(.87,.98,1.)*lux,min(.94,white));
}
`;
