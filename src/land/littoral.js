// Work in the tangent plane of the actual editable beach. Both lookups
// use the footprint of the original surface, never the gradient of a ray
// that may terminate on a different grain in the neighbouring pixel.
export const littoral = `
uniform float beach;
uniform sampler2D sedimentMap;
uniform vec3 sandSun;
uniform vec2 sandWind;

vec2 firstGrain(vec2 uv,vec2 span,vec2 dx,vec2 dy) {
  // At z=1 the ray is clear of the tallest grain. At z=0 it is buried.
  // Stop at the first change of sign and interpolate the two distances.
  float last=1.;
  float gap=1.-textureGrad(sedimentMap,uv+.47*span,dx,dy).b;
  for(int i=1;i<=5;i++){
    float z=1.-.2*float(i);
    float side=z-textureGrad(sedimentMap,uv+(z-.53)*span,dx,dy).b;
    if(side<=0.){
      float top=mix(z,last,clamp(-side/max(.0001,gap-side),0.,1.));
      return uv+(top-.53)*span;
    }
    last=z;
    gap=side;
  }
  return uv-.53*span;
}

// A line of shallow, staggered impressions on both sides of a furrow.
// Separate row and stride coordinates so the feet follow a meander even
// when it bends. Fade each row before reaching a cell boundary.
vec2 imprints(vec2 p,float pixel,float wet){
  float sharp=(1.-smoothstep(.0012,.0048,pixel))*(1.-smoothstep(.55,.91,wet));
  if(sharp<=0.)return vec2(0.);
  vec2 path=mat2(.8,.6,-.6,.8)*p;
  float row=floor(path.y/.73);
  float phase=hash(vec2(row,1.71))*6.28;
  float x=path.x+.27*phase;
  float pathY=.73*(row+.5)+.095*sin(4.49*x+phase)+.055*sin(7.*x-phase);
  float y=path.y-pathY;
  if(abs(y)>.035)return vec2(0.);
  sharp*=smoothstep(-.75,.39,cos(x*4.6-.42*phase))*(.82+.18*cos(x*15.3+phase));
  float s=x*66.+1.9*sin(6.7*x)+.85*sin(24.6*x)+.4*step(0.,y);
  float side=hash(vec2(floor(s),row-.77+.43*sign(y)));
  vec2 loc=vec2(fract(s)-.5,abs(y)-(.008+.005*side));
  float r=length(vec2(loc.x*3.71,loc.y*293.-.93*loc.x));
  float pit=1.-smoothstep(.44,1.24,r);
  float lip=1.-smoothstep(.05,.42,abs(r-1.4));
  float trail=1.-smoothstep(.0002,.0041,abs(y+.0013*sin(x*98.)));
  float depth=.58+.42*smoothstep(.03,.33,side);
  return sharp*vec2(depth*pit+.41*trail,depth*lip);
}

void limestone(vec3 point,vec3 N,vec2 dx,vec2 dy,float wet,float band,
               vec3 field,float shelter,inout vec3 sand,inout float height,out float lit,
               out float glaze) {
  lit=1.;
  glaze=0.;
  float pixel=max(length(dx),length(dy));
  float power=band*min(1.,grainPower)*(1.-smoothstep(.012,.036,pixel));
  if(power<=0.)return;

  // A low asymmetric drift, with intermittent crests. Its phase belongs
  // to the sand, not the camera. Wind and relief only comb dry patches.
  vec2 q=point.xz+seed*vec2(.031,.017);
  vec2 flow=vec2(dot(q,sandWind),dot(q,vec2(-sandWind.y,sandWind.x)));
  float bar=39.*flow.x+2.15*sin(3.55*flow.y+field.x)+5.2*field.y+3.1*field.x;
  float dry=(1.-wet)*(.4+.6*smoothstep(.22,.62,field.x+.38*field.y));
  float fork=bar*1.17-.96*flow.y+4.*field.x;
  float divide=.77*smoothstep(.28,.64,field.y+.13*sin(3.2*flow.y));
  float ridge=.71*mix(sin(bar),sin(fork),divide)+.22*sin(2.*bar-.68);

  float swell=(1.-smoothstep(.006,.026,pixel))*dry;
  vec2 track=imprints(q,pixel,wet)*(1.-smoothstep(.05,.46,shelter));
  height+=power*(.0095*swell*ridge-.0038*track.x+.0016*track.y);

  const mat2 axes=mat2(2.4,1.8,-1.8,2.4);
  vec2 u=axes*(q+.008*field.zy), ux=axes*dx, uy=axes*dy;
  float resolve=1.-smoothstep(.0012,.0046,pixel);
  float relief=.00315*(1.-.35*wet);
  if(resolve>0.){
    vec3 V=normalize(cameraPosition-point);
    vec2 span=axes*V.xz*(resolve*relief/max(.37,dot(V,N)));
    u=firstGrain(u,span,ux,uy);
  }
  vec3 bits=textureGrad(sedimentMap,u,ux,uy).rgb;
  vec3 warm=vec3(.092,-.088,-.41)*(bits.g-.42);
  vec3 fine=textureGrad(sedimentMap,q*7.,dx*7.,dy*7.).rgb;
  vec3 tone=mix(vec3(.79,.664,.51),vec3(.505,.334,.208),wet);
  vec3 albedo=mix(sand,tone,.52)*vec3(1.,.992,.98);
  albedo*=max(vec3(.062),.835+(.94-.28*wet)*(bits.r-.636)+warm+.52*(bits.b-.534)+.52*(fine.r-.637));
  albedo*=1.+swell*(.083*ridge-.055);
  albedo*=(1.-.057*wet)*(1.-.69*track.x+.235*track.y);
  height+=power*relief*(bits.b-.53);
  glaze=power*(.34+.66*wet)*(.21+.79*smoothstep(.41,.84,bits.b));

  // Broken shell grit. A change in the thickness of the fine layer
  // first reveals the tip of a chip, then its sides and darker foot.
  const mat2 drift=mat2(.91,-.51,.51,.91);
  vec2 uv=drift*(q+.016*field.zy);
  vec2 gx=drift*dx, gy=drift*dy;
  float line=1.-smoothstep(.0,.39,abs(wet-.52));
  float infill=clamp(.65-.31*line+.42*(field.z-.5),.16,.85);
  float chip=textureGrad(sedimentMap,uv,gx,gy).a;
  vec2 sunward=drift*sandSun.xz*(.009/max(.21,dot(sandSun,N)));
  float blocker=textureGrad(sedimentMap,uv+.175*sunward,gx,gy).a;
  float rise=max(0.,chip-infill);
  float deposit=smoothstep(.0,.16,rise);
  float iron=textureGrad(noiseMap,q*.16,dx*.16,dy*.16).g;
  vec3 broken=mix(vec3(.80,.73,.60),vec3(.428,.196,.073),smoothstep(.40,.58,iron));
  broken=mix(broken,vec3(.056,.044,.036),smoothstep(.63,.77,iron));
  vec2 lip=sunward*inversesqrt(max(1.e-7,dot(sunward,sunward)));
  float tip=textureGrad(sedimentMap,uv+.0018*lip,gx,gy).a;
  broken*=(.37+.735*chip)*(.78+.36*bits.r)*clamp(1.+.84*(chip-tip),.53,1.57);
  float foot=smoothstep(infill-.08,infill+.07,chip)*(1.-deposit);
  albedo=mix(albedo*(1.-foot*.43),broken,deposit);
  height+=power*rise*.010;
  lit-=power*.94*smoothstep(.0,.14,blocker-max(chip,infill)-.12);
  // Small-scale self-shadow attenuates only the direct sun. Leave the
  // hemisphere intact in the protected side of each pore.
  if(resolve>0. && sandSun.y>0.){
    vec2 ray=axes*sandSun.xz*(relief/max(.16,dot(sandSun,N)));
    float a=textureGrad(sedimentMap,u+.19*ray,ux,uy).b-bits.b-.19;
    float b=textureGrad(sedimentMap,u+.43*ray,ux,uy).b-bits.b-.43;
    lit*=1.-power*resolve*.83*smoothstep(.005,.15,max(a,b));
  }
  sand=mix(sand,albedo,power);
}
`;
