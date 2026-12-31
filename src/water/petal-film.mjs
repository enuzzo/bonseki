import { plateGLSL } from "../land/plate.mjs";
// Fallen petals on a slow canal. They gather under the banks, stretch into
// streaks along the current and leave the middle open. Close up each petal is
// one shape; far away the same density becomes a tint, without shimmering.
export const fallenPetal = `
uniform float petalFilm;
vec3 petalHash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yxz+33.33);
  return fract((v.xxy+v.yzz)*v.zyx);
}
// x coverage, y tone
vec2 petalLayer(vec2 p,float density){
  vec2 g=p/.056,id=floor(g);
  vec3 h=petalHash(id+vec2(311.,97.));
  if(h.x>=density)return vec2(0.);
  float a=h.y*6.2831853,c=cos(a),s=sin(a);
  vec2 v=mat2(c,s,-s,c)*(fract(g)-.5-.16*(h.yz-.5));
  // Broad blade, narrow base and the small notch of a cherry petal.
  float r=length(v*vec2(1.,1.34+.7*v.x));
  r+=.13*smoothstep(.15,.4,v.x)*(1.-smoothstep(.0,.1,abs(v.y)));
  float w=max(.02,fwidth(g.x)+fwidth(g.y));
  return vec2(1.-smoothstep(.36-w*.4,.36+w*.4,r),h.z-.35*smoothstep(-.1,-.36,v.x));
}
`;
export const petalFilm =
  fallenPetal +
  `${plateGLSL}
float bankside(vec2 q){
  float near=0.;
  for(int i=0;i<8;i++){
    float a=float(i)*.7853982;
    vec2 e=vec2(cos(a),sin(a));
    near+=.6*step(-.35,texture2D(shore,nodeUV(q+.75*e)).r);
    near+=.4*step(-.35,texture2D(shore,nodeUV(q+1.7*e)).r);
  }
  return min(1.,near*.36);
}
vec4 petalCarpet(vec2 q,vec2 flow,float phase,float footprint,float stirred){
  // Two populations, reborn in turn before the current can shear them.
  float tick=phase/11.,a=fract(tick),k=floor(tick);
  float turn=fract(tick+.5),m=floor(tick+.5);
  vec2 A=q-flow*11.*a+vec2(13.7,5.3)*mod(k,37.);
  vec2 B=q-flow*11.*turn+vec2(7.9,17.1)*mod(m,41.)+3.7;
  float lod=max(0.,log2(footprint*3.));
  vec2 drift=q-flow*phase*.999;
  vec2 along=normalize(flow+vec2(.0001,.0002));
  vec2 frame=vec2(dot(drift,along)*.42,dot(q,vec2(-along.y,along.x))*2.1);
  vec4 streak=seaNoise(frame*2.2/256.,lod);
  vec4 clot=seaNoise((q-flow*phase)*4.7/256.,lod);
  float edge=bankside(q);
  float d=.62*edge+1.5*(streak.r-.5)+.75*(clot.g-.5)-.04;
  d=petalFilm*clamp(d,.012,.94)*(1.-.92*clamp(stirred,0.,1.));
  float wa=1.-abs(2.*a-1.),wb=1.-abs(2.*turn-1.);
  float detail=1.-smoothstep(.014,.05,footprint);
  vec2 film=vec2(0.);
  if(detail>0.){
    for(int i=0;i<2;i++){
      vec2 shift=float(i)*vec2(.0271,.0343);
      vec2 u=petalLayer(A+shift,d*min(1.,2.*wa)),v=petalLayer(B-shift,d*min(1.,2.*wb));
      if(u.x>film.x)film=u;
      if(v.x>film.x)film=v;
    }
  }
  film=mix(vec2(1.-pow(1.-.4*d,3.),.5+.4*(clot.b-.5)),film,detail);
  vec3 tint=mix(vec3(.80,.36,.44),vec3(1.,.80,.82),clamp(film.y,0.,1.));
  return vec4(tint,film.x);
}
`;

// The same petals on dry ground: scattered, swept into drifts and gathered
// where a kerb stops them. Expects noiseMap in the host shader.
export const petalLitter = `
vec4 petalsOnGround(vec2 q,float shelter,float footprint){
  vec3 gust=texture2D(noiseMap,q*.0117).rgb,eddy=texture2D(noiseMap,q*.061+.37).rgb;
  float d=.02+.16*smoothstep(.5,.74,.62*gust.r+.38*eddy.g)+.5*shelter*smoothstep(.3,.62,eddy.b+.3*gust.g);
  d=petalFilm*clamp(d,0.,.8);
  float detail=1.-smoothstep(.014,.05,footprint);
  vec2 film=vec2(0.);
  // Three turned grids, each bent by the ground: no rows survive.
  vec2 bend=.05*(texture2D(noiseMap,q*.19).rg-.5)+.021*(texture2D(noiseMap,q*.83).gb-.5);
  if(detail>0.)for(int i=0;i<3;i++){
    float t=.61+1.17*float(i);
    vec2 u=petalLayer((mat2(cos(t),sin(t),-sin(t),cos(t))*(q+bend))*.86+float(i)*vec2(3.0271,1.0343),d*.5);
    if(u.x>film.x)film=u;
  }
  film=mix(vec2(1.-pow(1.-.38*d,2.),.55),film,detail);
  return vec4(mix(vec3(.66,.33,.38),vec3(.95,.74,.76),clamp(film.y,0.,1.)),film.x);
}
`;
