// Relief follows arc length along a bough, even where it changes
// direction. The circumference has a whole number of cells. Both sides
// of the seam use the same sites and the same underlying grain.
export const scales = /* glsl */ `
vec3 pineSite(vec2 site,float wrap){
  vec3 q=fract(vec3(mod(site.x,wrap),site.y,wrap+site.y)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
float pineVein(vec2 p,float wrap){
  vec2 i=floor(p);
  vec2 f=fract(p); f=f*f*(3.-2.*f);
  vec2 x=vec2(1.,0.);
  return mix(mix(pineSite(i,wrap).x,pineSite(i+x,wrap).x,f.x),
             mix(pineSite(i+x.yx,wrap).x,pineSite(i+1.,wrap).x,f.x),f.y);
}
// Distance and direction to the seam between the nearest two plates.
vec4 pineShell(vec2 p,float wrap){
  vec2 base=floor(p);
  vec3 attributes=vec3(0.);
  float nearD=8.,farD=8.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 grid=base+vec2(float(i),float(j));
    vec3 seed=pineSite(grid,wrap);
    vec2 d=(p-grid)-.11-.78*seed.xy;
    float r=dot(d,d);
    if(r<nearD){
      farD=nearD;
      nearD=r;
      attributes=vec3(d,seed.z);
    }else farD=min(r,farD);
  }
  return vec4(attributes,.5*(sqrt(farD)-sqrt(nearD)));
}
vec4 pineBark(vec2 uv,float circumference,vec3 grain){
  vec2 phase=(uv-vec2(.77125,.22875))*vec2(1./.0977325,-1./.2075);
  vec2 p=phase*vec2(circumference,49.5);
  float aa=clamp(max(length(dFdx(p)),length(dFdy(p))),.003,.65);
  float along=pineVein(p*vec2(2.,.84)+.45,2.*circumference)-.5;
  float mid=pineVein(p*4.,4.*circumference)-.5;
  float fine=pineVein(p*vec2(13.,6.5),13.*circumference)-.5;
  float fiber=pineVein(p*vec2(29.,16.),29.*circumference)-.5;
  p+=vec2(.19*along-.184*mid,.275*mid+.087*along)+(.091*fine+.057*fiber);
  vec4 a=pineShell(p,circumference);
  vec4 b=pineShell(p*vec2(2.,2.55)+vec2(.124,.93),circumference*2.);
  float split=(1.-smoothstep(.007,.062+aa,b.w+.052*fiber))*(.26+.54*b.z);
  float gap=a.w+.024*fine+.042*fiber+.01*mid;
  float crack=1.-smoothstep(.004-aa*.51,.056+aa*.66,gap);
  float lip=(1.-smoothstep(.055,.105+aa,gap))*(1.-crack);
  float recess=1.-smoothstep(.02,.24,gap);
  float textureLevel=1.-smoothstep(.06,.42,aa);
  float flake=.82*(a.z-.5)+.37*(b.z-.5);
  float ring=1.-smoothstep(.004,.044+aa*.52,abs(.27-abs(a.x)+.067*mid+.04*fine));
  float striae=(.295*along+.375*mid+.41*fine+.47*fiber-.25*ring-.38*split);
  float warp=.25*flake+.15*a.y-.49*recess+.12*lip-.48*crack+.23*striae-.21*split;
  vec3 heart=vec3(.91,.601,.45);
  vec3 outer=mix(vec3(.964,.712,.586),vec3(1.04,1.084,1.226),.83*a.z+.1);
  vec3 color=mix(outer,heart,.64*crack);
  color*=mix(1.,clamp(1.12+.497*flake+.046*a.x-.206*a.y+striae-.415*recess-.34*crack+.29*lip,.227,2.52),textureLevel);
  color*=mix(vec3(1.),grain,.33);
  float relief=warp*textureLevel*min(.009,.00078*circumference);
  return vec4(color,relief);
}
`;
export const pineNormal = /* glsl */ `
if(spray<-.5){
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 vec3 r1=cross(dy,normal),r2=cross(normal,dx);
 float det=dot(dx,r1);
 vec3 grad=sign(det)*(dFdx(plate)*r1+dFdy(plate)*r2);
 normal=normalize(max(1.e-12,abs(det))*normal-grad);
}
`;
