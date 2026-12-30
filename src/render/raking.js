// The only extra per-garden data are three 10+10-bit pairs in the RGB
// slots of the gravel quad. Read the centres of the same stones that the
// worker placed, in bed units. A zero component denotes no island.
export const raking = `
vec2 island(vec2 local, float radius, float cell, float extent) {
 if(cell<.0000001) return vec2(100.);
 float key=floor(cell*1048576.);
 vec2 centre=vec2(mod(key,1024.),floor(key/1024.))/511.5-1.;
 vec2 delta=(local-centre*radius)*vec2(1.,1.24);
 float span=length(delta);
 return vec2(span-extent*radius,span);
}
float pairDistance(float a, float b,float s) {
 float q=max(0.,s-abs(a-b))/s;
 return min(a,b)-.25*s*q*q;
}
// Ordered angular chips. Keep the two nearest centres to darken the
// contact seam. Do not light individual grains below a pixel.
vec3 chips(vec2 q){
 vec2 cell=floor(q),f=fract(q);
 vec2 d=vec2(12.);
 float variation=.5;
 for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
   vec2 b=vec2(float(x),float(y));
   vec3 xi=textureLod(patina,(mod(cell+b,256.)+.5)/256.,0.).rgb;
   vec2 r=b+.5+.842*(xi.rg-.5)-f;
   float m=dot(r,r)+.066*max(abs(r.x),abs(r.y));
   if(m<d.x){
     d=vec2(m,d.x);
     variation=xi.z;
   } else d.y=min(d.y,m);
 }
 return vec3(smoothstep(.01,.134,d.y-d.x),1.-smoothstep(.012,.521,d.x),variation-.5);
}
`;
export const gardenPigment = `
float gardenRelief=0.;
float bedOcclusion=1.;
if(kind==47.){
 // A comb makes broad straight passes, then the narrow teeth travel
 // around one moss skirt or a pair. Where the passes meet only one
 // ridge pattern should dominate. Small irregularities have world scale.
 float radius=abs(key);
 vec2 local=p*vec2(1.,-1.);
 vec3 centres=diffuseColor.rgb;
 float first=island(local,radius,centres.r,.254).x;
 float second=island(local,radius,centres.g,.186).x;
 float third=island(local,radius,centres.b,.124).x;
 float t=min(.069,.063*radius);
 float around=pairDistance(first,pairDistance(second,third,.147*radius),.136*radius);
 float boundary=min(.814*radius-abs(local.x),.522*radius-abs(local.y));
 float waviness=.0039*pat.r+.0052*darkPat.y+.0024*pat.b;
 float width=length(fwidth(houseP.xz));
 vec3 dust=texture2D(patina,houseP.xz*.87).bgr-.5;
 float grains=1.-smoothstep(.0022,.0108,width);
 vec3 grain=vec3(.807,.554,0.);
 if(grains>.0)grain=mix(grain,chips(houseP.xz*102.269+.37*pat.zy),grains);
 float scatter=waviness+.0054*grain.b+.0031*dust.g;
 float phase=6.2831853/t;
 float ring=cos(phase*(around+.732*scatter));
 float straight=cos(phase*(local.y+scatter+min(.034,radius*.016)*(1.-smoothstep(2.36*t,6.51*t,around))));
 float turns=1.-smoothstep(3.87*t,4.27*t,around);
 float crest=mix(straight,ring,turns)*(1.-smoothstep(t*.25,t*.92,width));
 float ripple=crest-.136*crest*crest;
 float ridge=smoothstep(-.986,.93,crest);
 float contact=smoothstep(-.036,.123,around+.024*pat.b);
 float edge=key<0.?1.:smoothstep(.016,.109,boundary);
 gardenRelief=.081*t*ripple+.00218*(grain.g+.33*grain.r)+.00069*dust.r;
 float tone=1.+.105*ripple+.131*(ridge-.5)+.417*grain.z+.32*(grain.r-.807)+.204*(grain.g-.554);
 value=max(.119,tone+.21*pat.g+.161*darkPat.y+.278*dust.y+.386*dust.r+.112*dust.b);
 value*=mix(.524,1.,contact)*mix(.536,1.,edge);
 diffuseColor.rgb=vec3(.626,.592,.551)+vec3(.062,.019,-.048)*grain.b;
 shine=.31+wetWeather*.51;
 bedOcclusion=.035;
}else if(kind==51.){
  float fibre=sin(p.x*626.+pat.y*3.1)*(1.-smoothstep(.006,.013,w));
  value*=.947+.223*darkPat.y+.16*darkPat.g+.167*pat.x+.126*fibre;
  shine=.53+.43*wetWeather;
}else if(kind==48.||kind==49.||kind==50.){
 vec3 pos=houseP+vec3(key*1.572,.0,key*2.013);
 vec2 axis=pos.xz+pos.y*vec2(.31,-.596);
 vec2 crossCut=pos.zy+pos.x*vec2(-.745,.695);
 vec3 grain=texture2D(patina,axis*.967).rgb-.5;
 vec3 fine=texture2D(patina,2.104*crossCut).rgb-.5;
 vec3 pore=texture2D(patina,(axis+crossCut)*.264).rgb-.5;
 vec3 stain=texture2D(patina,axis*.031).rgb-.5;
 float textureDetail=clamp(1.13-12.*w,.0,1.);
 if(kind==48.){
   // Weathered schist, stepped cleavage and off-white mineral veins.
   float lamina=.945*pos.x-.648*pos.z+.407*pos.y+.039*pat.g+.006*grain.b+.035*stain.z;
   float bed=sin(lamina*189.+pore.x*2.07);
   float graininess=.97*grain.g+.43*fine.x+.35*grain.b;
   float folia=sin(15.*lamina+darkPat.z*.82+graininess*.139);
   float vein=1.-smoothstep(.006,.078+w*6.,abs(folia+.16*pat.b+.039*pore.y));
   // A broken lens of milky quartz cuts across, occasionally split
   // along an oxide-stained fault. It must traverse adjacent faces.
   float fracture=pos.z*.362+pos.x*.658-pos.y*.311;
   float broken=fracture+.021*pore.z+.008*grain.y+.025*stain.x+.011*fine.g;
   float m=abs(fract(broken*2.612)-.5);
   float quartz=(1.-smoothstep(.007,.03+3.*w,m))*
     smoothstep(-.22,.171,.63*stain.g+pat.r+.063)*(1.-smoothstep(.005,.024,w));
   float split=smoothstep(.15,.256,stain.r+.3*pat.g+.127*pore.g);
   float fleck=smoothstep(.231,.448,grain.z*.7+fine.y*.71+pore.g*.34);
   value=clamp(.918+.273*stain.z+.52*pore.x+.357*pat.z+.67*darkPat.g-.292*split+.144*folia+
      textureDetail*(.145*bed*(1.-smoothstep(.004,.019,w))+.511*graininess+.35*fleck+
      (.265+.271*stain.b+.127*pat.b)*vein+.318*quartz),.2,2.48);
   diffuseColor.rgb+=vec3(.189,.153,.102)*quartz+vec3(.074,.057,.033)*textureDetail*(.41*fleck+vein*(.663+.735*grain.z));
   diffuseColor.rgb+=vec3(.061,.026,-.011)*smoothstep(.169,.432,stain.g+.407*grain.r);
   gardenRelief=textureDetail*(.011*stain.g+.0027*pat.g+.0017*pore.x+.00066*graininess+.00083*bed-.00061*vein);
   value*=1.335;
   shine=.55+wetWeather*1.926;
 }else{
   float leaf=kind==50.?1.:0.;
   float wet=smoothstep(.12,.48,darkPat.y+.264*pore.z+.229*stain.x);
   float crown=smoothstep(-.147,.563,pore.y+.702*grain.g+.334*stain.r+.413*fine.g);
   value=max(.158,.946+.574*pat.z+.684*stain.z-.29*wet+.185*darkPat.y+.725*pore.y+
      textureDetail*(.542*grain.b+.594*fine.r+.56*grain.g+.318*crown));
   diffuseColor.rgb+=vec3(.088,.111,.008)*crown*(.615+.85*grain.g+.36*leaf);
   gardenRelief=textureDetail*(.0035*pore.g+.0019*grain.b+.0025*pat.r+.0034*crown);
   shine=.084+.328*leaf+wetWeather*.591;
   bedOcclusion=.72;
  if(kind==50.&&key>1.) value*=1.24+.275*crown;
 }
}`;
export const gardenNormals = `
if(kind>=47.&&kind<=50.){
 vec3 dx=dFdx(houseP),dy=dFdy(houseP);
 vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 tx=cross(dy,N),ty=cross(N,dx);
 float det=dot(dx,tx);
 vec3 gradient=tx*dFdx(gardenRelief)+ty*dFdy(gardenRelief);
 vec3 disturbed=N-sign(det)*gradient/max(abs(det),1.e-10);
 normal=normalize(mat3(viewMatrix)*disturbed);
}`;
