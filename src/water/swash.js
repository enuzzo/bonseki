import { plateGLSL } from "../land/plate.mjs";
import { canopyShade, coverageGLSL, beamBand } from "../render/canopyLight";
// The wave surface and the residual film must have the same phase, including
// the signed travel time across dry cells. Heights and positions are in metres.
export const swash = `
float beachPhase(vec2 q,float tau,float t){
  // The travel map gives propagation normal to each segment of shore.
  // Keep the alongshore delay of the incident train as it refracts.
  float incident=dot(q,breeze);
  float crossWind=dot(q,vec2(-breeze.y,breeze.x));
  return 2.16*(min(30.,tau)+t)-.345*incident
      +.47*sin(.77*crossWind+.21*incident-.54*t)
      +.28*sin(1.81*crossWind-.61*incident+.86*t);
}
float uprush(float h,vec4 travelAtPoint,float energy,float phase){
  float exposure=clamp(.94+.24*dot(breeze,travelAtPoint.gb),.57,1.14);
  float wet=(1.-smoothstep(.0,1.22,abs(h)))*min(1.3,travelAtPoint.a)*energy*exposure;
  return wet*(.125+.19*sin(phase)+.055*sin(2.*phase-.72));
}`;

// Only the column over the set contains rain. Integrate along the line
// of sight back to the first side/top that the ray leaves. This keeps
// a near edge sharp even when the camera dollies far into the studio.
export const airInRain = `${plateGLSL}
vec3 throughRain(vec3 lightHere,vec3 p,float wet,float sunlit,float clouds,float level){
  if(wet<=.0)return lightHere;
  vec3 ray=cameraPosition-p;
  float span=max(.01,length(ray));
  vec3 V=ray/span;
  vec3 side=(vec3(plateSpan.x,23.+level,plateSpan.y)-p*sign(V))/max(abs(V),vec3(.0001));
  float m=clamp(min(side.x,min(side.y,side.z)),0.,span);
  float density=.00044*wet+.0036*wet*wet*wet;
  float optical=exp(-density*m);
  vec3 air=mix(vec3(.051,.079,.151),vec3(.416,.50,.57),sunlit);
  float cover=wet*wet*clouds*sunlit;
  vec3 lit=lightHere*(1.-vec3(.377,.315,.235)*cover);
  return mix(air,lit,optical);
}`;

// The dry scene is cached between camera moves. Reconstruct only its top
// pixels here, so newly exposed grains and bubbles can change every frame
// without repainting or re-lighting the whole beach.
const asphalt = `
// The static opaque depth identifies each point on the level street.
// Ripples are evaluated in metres, avoiding a full scene update in rain.
uniform sampler2D streetMirror,trackMap,nightFilm;
uniform float halation;
vec3 softLights(vec2 uv){
 float l=clamp(log2(res.y/490.),0.,3.);
 vec2 r=vec2(res.y/res.x,1.)*.007;
 vec3 rays=.031*textureLod(nightFilm,uv,l).rgb;
 rays+=.031*(textureLod(nightFilm,uv+r,l+1.).rgb+textureLod(nightFilm,uv-r,l+1.).rgb+
    textureLod(nightFilm,uv+vec2(-r.x,r.y),l+1.).rgb+textureLod(nightFilm,uv+vec2(r.x,-r.y),l+1.).rgb);
 return rays+.179*textureLod(nightFilm,uv,l+2.7).rgb;
}
uniform mat4 streetProject;
uniform float streetY,streetWet,time;
uniform vec4 parkedAt[2]; uniform int parkedCount;
// How much of a taxi is above this point, and how much of its lamps falls here.
vec2 underTaxi(vec2 q){
 vec2 r=vec2(0.);
 for(int i=0;i<2;i++){
   if(i>=parkedCount)break;
   vec4 at=parkedAt[i]; vec2 d=q-at.xy;
   vec2 l=vec2(at.z*d.x-at.w*d.y,at.w*d.x+at.z*d.y);
   vec2 e=abs(l)-vec2(.7,2.15);
   float out_=length(max(e,0.))+min(max(e.x,e.y),0.);
   r.x=max(r.x,1.-smoothstep(-.22,.3,out_));
   float f=l.y-2.3;
   if(f>0.&&f<14.){
     vec2 w=(l.x+vec2(-.57,.57))/(.3+.19*f); w*=w;
     r.y+=(exp(-w.x)+exp(-w.y))*smoothstep(.5,3.2,f)*exp(-.24*f);
   }
 }
 return r;
}
// In two independent scales, hit position, interval and travel speed
// depend on the cell and impact number. Coordinates come from the road
// surface. The ellipses therefore survive camera motion without sliding.
vec3 impact(vec2 p,float width,float hz,float impulse,float density){
 vec2 cell=floor(p);
 float seed=textureLod(noiseMap,(cell+.5)/256.,0.).b;
 float clock=time*hz*(.69+.67*seed)+seed*4.;
 vec4 key=textureLod(noiseMap,(cell+floor(clock)*vec2(17.,89.)+.5)/256.,0.);
 vec2 dx=fract(p)-.5-(key.xy-.5)*.49;
 float dist=length(dx);
 float age=fract(clock);
 float front=age*(.135+.111*key.b);
 float delta=dist-front;
 float weight=impulse*smoothstep(.011,.107,age)*(1.-smoothstep(.247,.998,age))
     *(1.-smoothstep(.201,.251,dist))*(1.-smoothstep(.012,.076,width))
     *smoothstep(key.w-.049,key.w+.136,density);
 float filterWidth=clamp(width,.0001,.12);
 float phase=delta*(171.+39.*key.z);
 float pulse=smoothstep(-.092,-.008,delta)*(1.-smoothstep(-.009,.008+filterWidth*.42,delta));
 float raised=sin(phase+2.44)*weight*pulse*(.46+.72*key.b);
 return vec3(dx/max(.006,dist)*raised,raised);
}
vec4 roadNoise(vec2 q,float k,vec4 grad){
 float f=k/256.;
 return textureGrad(noiseMap,q*f,grad.xy*f,grad.zw*f);
}
// How much water the road keeps here. Old asphalt drinks it where the mortar
// has opened and holds it where wheels have closed the surface or a hollow
// has sunk: metres of dull road, then a mirror with a clear edge.
float heldWater(vec2 q,float margin,vec4 grad,float fine){
 float wide=roadNoise(q,.31,grad).r,mid=roadNoise(q+vec2(37.,11.),.83,grad).g,small=roadNoise(q,2.6,grad).b;
 float lane=exp(-pow((margin-1.05)/.34,2.));
 return .5*wide+.3*mid+.14*small+.08*lane+.06*(fine-.5);
}
vec3 reflectionOnRoad(vec3 rgb,vec3 p,float wet,vec4 grad,vec4 path,vec2 vein){
 vec2 q=p.xz;
 float margin=4.6*(path.g-.5);
 if(path.a>.81)return rgb;
 // Away from the streets the rain wets only what lies open to the sky: the
 // gaps between the houses. Under an eave it arrives by splashing, half of it.
 float edge=smoothstep(-1.32,-1.03,margin),yard=1.-edge;
 if(yard>0.)yard*=1.-.5*smoothstep(.05,.3,roofAt(snowMap,plateUV(vec2(q.x,-q.y)))-p.y);
 if(edge+yard<.01)return rgb;
 float side=(1.-smoothstep(-.16,-.02,margin))*(1.-.5*yard);
 float kerb=1.-smoothstep(.064,.12,abs(margin+.031));
 float exposure=(1.-side*.37)*(1.-.58*kerb);
 vec4 ndc=streetProject*vec4(p.x,streetY,p.z,1.);
 vec2 rUV=ndc.xy*(.5/max(.001,ndc.w))+.5;
 if(any(greaterThan(abs(rUV-.5),vec2(.5))))return rgb;
 vec4 cell=roadNoise(q,1.72,grad);
 vec4 grit=roadNoise(q,27.68,grad);
 vec4 chip=roadNoise(q,5.81,grad);
 float wetness=clamp(wet*1.37,.0,1.);
 vec4 fleck=roadNoise(q,103.,grad);
 float gutter=1.-smoothstep(.072,.234,abs(margin-.175));
 float level=.52*cell.r+.27*chip.r+.096*grit.b+.114*fleck.g+.081*gutter-.091*side;
 float held=heldWater(q,margin,grad,grit.b);
 float keeps=mix(smoothstep(.505,.565,held+.18*gutter),.55,side);
 float pool=smoothstep(.932-.549*wetness,1.077-.476*wetness,level)*mix(.12,1.,keeps);
 pool=max(pool,(1.-side)*smoothstep(.556,.603,held-.045*(grit.b-.5)+.04*gutter)*smoothstep(.3,.8,wetness));
 float wetfilm=smoothstep(.196,.726,level);
 vec2 slope=.122*(cell.gb-.5)+.19*(chip.gb-.5)+.59*(grit.rg-.5)+.48*(fleck.br-.5);
 // Under standing water the stones no longer bend the picture.
 slope*=1.-.72*smoothstep(.6,1.,pool)*(1.-side);
 float rough=mix(mix(1.75,.96,keeps),.2,pool);
 float ring=0.;
 float pixel=length(abs(grad.xy)+abs(grad.zw));
 float nearWeight=1.-smoothstep(.019,.087,pixel);
 vec3 eye=cameraPosition-p;
 float range=length(eye);
 if(range<28. && nearWeight>0.){
    vec3 drop=impact(q*2.35,pixel*2.35,1.48,1.,wetness);
    mat2 spin=mat2(.8,.6,-.6,.8);
    vec3 small=impact(spin*q*3.97,pixel*3.97,1.743,.721,.86*wetness);
    vec3 total=(drop+vec3(small.xy*spin,small.z))*nearWeight*(.341+.73*wetfilm)*(1.-.7*side);
    ring=total.z*(.68+.98*(fleck.g-.5));
    slope+=total.xy*1.43;
 }
 vec2 forward=eye.xz*inversesqrt(.005+dot(eye.xz,eye.xz));
 vec2 lens=vec2(dot(slope,vec2(-forward.y,forward.x)),dot(slope,forward));
 float scatter=smoothstep(.22,.966,wetness);
 // The long specular streaks on the street break again where run-off
 // gathers along the curb. Advection follows the local road tangent.
 if(gutter>.01)lens+=gutter*vein*vec2(.09,.355);
 vec2 uv0=clamp(rUV+vec2(.018,.122)*lens*(.115+rough)*(.44+.56*scatter),.002,.998);
 float blur=rough*.072+.012;
 vec3 refl=textureLod(streetMirror,uv0,.31+rough*.868).rgb*.64
    +.18*textureLod(streetMirror,uv0+vec2(0.,blur),1.24).rgb
    +.18*textureLod(streetMirror,uv0-vec2(0.,blur),1.24).rgb;
 float grazing=pow(1.-clamp(normalize(eye).y,.0,1.),3.);
 float F=(.045+.421*grazing+.204*(1.-day))*(.679+.671*pool);
 float damp=exposure*max(edge,yard)*wetness;
 float patches=mix(.096+1.91*fleck.r*grit.b,1.,pool)+.4*(fleck.a-.5);
 // Fluorescent signs keep their hue in the wet patches, while the
 // dark backs of buildings cannot turn an entire lane into a mirror.
 float energy=max(refl.r,max(refl.g,refl.b));
 float streak=1.-side*.63;
 vec3 pores=roadNoise(q,178.,grad).rgb;
 float speck=clamp(.19*fleck.g+.57*pores.b+.24*grit.b,.0,1.);
 float sparkle=smoothstep(.591,.83,speck)*nearWeight;
 float gritLight=clamp(.31+.94*speck,.23,1.26);
 // A sparkling stone shows its lamp almost white; a dull road spreads the
 // colour of the signs over metres, never stone by stone.
 float lume=dot(refl,vec3(.3,.5,.2));
 refl=mix(mix(vec3(lume),refl,.62),refl,keeps);
 vec3 glint=mix(refl,vec3(lume)*vec3(1.,.97,.92),.7);
 patches=mix(.34+.2*(fleck.r-.5),patches,keeps);
 gritLight=mix(.8+.3*(speck-.4),gritLight,.35+.65*keeps*(1.-pool));
 float breakage=(.305+.706*smoothstep(.023,.274,energy)+.384*smoothstep(.33,.887,energy))*gritLight;
 vec3 light=F*(refl*patches*breakage+glint*sparkle*mix(.5,1.2,keeps))+sky*(.002+.015*grazing);
 light*=1.+min(.0,ring)*.72;
 light+=max(.0,ring)*(.175+refl*1.37+sparkle*.091);
 // The stones are in the picture of the road already: water only darkens them.
 float grain=.16*(1.-.58*pool)*(.5*(grit.b-.5)+.3*(pores.r-.5));
 float dark=mix(.489+.3*(1.-keeps)-.243*pool,.741-.23*pool,side)+grain;
 light+=smoothstep(.379,.921,energy)*nearWeight*(.089*refl*keeps+.12*glint*sparkle);
 // Where the water has sunk in, the road is a grey, rough surface again: it
 // takes the light of the whole street and gives it back in every direction.
 float dull=(1.-keeps)*(1.-pool)*(1.-side);
 vec3 around=textureLod(streetMirror,mix(rUV,vec2(.5),.25),6.).rgb;
 around=mix(vec3(dot(around,vec3(.3,.5,.2))),around,.45);
 light+=dull*around*(.42+1.2*rgb)*(.72+.5*(speck-.35)+.25*(fleck.r-.5));
 vec2 taxi=underTaxi(q);
 light*=1.-.93*taxi.x;
 dark*=1.-.72*taxi.x;
 // Each wet grain in the beam sends a spark to the eye, the film between
 // them almost nothing: that is why a wet road stays black before the lamps.
 light+=taxi.y*(1.-smoothstep(.05,.7,day))*vec3(1.,.83,.58)
   *(.034+.11*speck+.5*sparkle+.16*max(.0,ring)+.05*patches*breakage);
 return mix(rgb,rgb*dark+light,max(damp,.9*taxi.x));
}`;
export const copyWithSwash =
  canopyShade +
  coverageGLSL +
  airInRain +
  `${plateGLSL}
uniform sampler2D opaque,zbuf,froth,noiseMap,shore,travel;
uniform vec2 res;
uniform mat4 clipToGround;
uniform float beach,amp,sea,inspect,spume,cloud,day,rain;
uniform sampler2D snowMap;
uniform vec3 sky;
${asphalt}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 float d=texture2D(zbuf,uv).r;
 gl_FragDepth=d;
 vec4 rgba=texture2D(opaque,uv);
 float cover=plateCoverage(rgba.a);
 vec4 p=clipToGround*vec4(vec3(uv,d)*2.-1.,1.);
 vec3 surface=p.xyz/p.w;
 if(streetWet>.0&&inspect<.5){
    // Before rejecting pixels, compute the derivatives over each
    // complete quad. The gutter has its own coordinates and filter.
    vec2 q=surface.xz;
    vec4 path=texture2D(trackMap,plateUV(q));
    float margin=4.6*(path.g-.5);
    float angle=(path.b-.5)*6.2831853;
    float flow=dot(q,vec2(cos(angle),sin(angle)));
    vec2 vein=texture2D(noiseMap,vec2(flow*8.-time*.93,margin*92.)/256.).rb-.5;
    vec4 grad=vec4(dFdx(q),dFdy(q));
    // Opaque fittings carry 254, one code outside the sunlight band.
    if(d<.999999&&abs(surface.y-streetY)<.049&&abs(255.*rgba.a-254.)>.391)
       rgba.rgb=reflectionOnRoad(rgba.rgb,surface,streetWet,grad,path,vein);
 }
 // The same rings on whatever else lies flat under the sky: a bonnet, a
 // terrace, the top of a sign. The survey from above tells what is open.
 if(rain>.0&&inspect<.5&&d<.999999){
    vec3 X=dFdx(surface),Y=dFdy(surface),n=cross(X,Y);
    float flat_=smoothstep(.72,.93,abs(n.y)*inversesqrt(max(1e-12,dot(n,n))));
    float pixel=length(abs(X.xz)+abs(Y.xz)),range=distance(cameraPosition,surface);
    float near_=(1.-smoothstep(.019,.06,pixel))*(1.-smoothstep(18.,28.,range));
    bool road=streetWet>.0&&abs(surface.y-streetY)<.049;
    if(!road&&flat_*near_>.01&&surface.y>sea+.06
       &&abs(roofAt(snowMap,plateUV(vec2(surface.x,-surface.z)))-surface.y)<.05){
       vec3 big=impact(surface.xz*3.1,pixel*3.1,1.9,1.,min(1.,rain*1.3));
       vec3 fine=impact(surface.zx*5.3+7.,pixel*5.3,2.2,.8,min(1.,rain*1.2));
       float ring=(big.z+fine.z)*flat_*near_;
       rgba.rgb*=1.+.9*clamp(ring,-.8,1.6);
       rgba.rgb+=max(0.,ring)*(sky*.03+.3*rgba.rgb);
    }
 }
 if((rain>0. || canopyPower>0. || (beach>.5 && amp>.0)) && inspect<.5 && d<.999999){
    float h=surface.y-sea;
    if(canopyPower>0. && h>-1.2) {
       float shadow=underLeaves(surface,.75)*smoothstep(-1.2,.03,h);
       vec3 share=vec3(.76,.668,.522)*canopyPower;
       float code=255.*rgba.a/max(.25,cover);
       if(code>${beamBand.base - 3}. && code<254.){
          float directPart=clamp((code-${beamBand.base}.)/${beamBand.span}.,0.,1.);
          share=vec3(.995,.967,.901)*directPart;
       }
       rgba.rgb*=1.-share*shadow;
    }
    if(beach>.5 && amp>.0 && h>-.05 && h<.58){
      vec2 q=surface.xz;
      vec2 track=texture2D(froth,plateUV(q)).ba;
      float bed=texture2D(shore,nodeUV(q)).r;
      float onSand=1.-smoothstep(.015,.09,abs(h-bed));
      // Water runs up a beach; down a wall of rock it leaves no film to see.
      vec2 rise=vec2(texture2D(shore,nodeUV(q+vec2(.3,0.))).r,texture2D(shore,nodeUV(q+vec2(0.,.3))).r)-bed;
      onSand*=1.-smoothstep(.16,.36,length(rise));
      // A broken fringe sticks to the patch reached by the last crest.
      // Its finer structure is fixed to the beach rather than the camera.
      vec4 pores=texture2D(noiseMap,q*vec2(13.1,14.7)/256.);
      float grain=dot(pores,vec4(.19,.35,.29,.17));
      float moist=smoothstep(.03,.93,track.y+.15*(grain-.5))*onSand;
      float fresh=smoothstep(.02,.98,track.x+.11*(pores.a-.5))*onSand;
      vec3 sight=normalize(cameraPosition-surface);
      float grazing=pow(1.-clamp(sight.y,0.,1.),4.);
      vec3 wet=rgba.rgb*vec3(.78,.79,.80);
      rgba.rgb=mix(rgba.rgb,wet,moist);
      rgba.rgb=mix(rgba.rgb,sky*(.52+.47*day),(.008+.23*grazing)*fresh);
      float veil=smoothstep(.49,.86,grain+.055*track.x);
      float storm=smoothstep(.72,1.18,amp);
      if(storm>0. && fresh>.01){
        // The returning water gathers in streaks downhill. Filtered
        // off-centre taps elongate a world-space texture along the local run.
        vec2 axis=texture2D(travel,travelUV(q)).gb;
        vec2 uv0=q*vec2(8.7,7.9)/256.;
        vec2 step0=axis*.84/256.;
        float threads=.4*texture2D(noiseMap,uv0).r
          +.3*texture2D(noiseMap,uv0+step0).r+.3*texture2D(noiseMap,uv0-step0).r;
        veil+=storm*(.21+1.65*smoothstep(.57,.84,threads));
      }
      float frothAge=.14+.36*storm+.36*(1.-smoothstep(.0,.44,track.x));
      vec3 lightSand=vec3(.84,.91,.94)*(.21+.79*day)*(1.-.49*cloud);
      rgba.rgb=mix(rgba.rgb,lightSand,min(.68,fresh*veil*spume*frothAge));
    }
    if(rain>.0 && h>-.21)rgba.rgb=throughRain(rgba.rgb,surface,rain,day,cloud,sea);
 }
 if(halation>0.)rgba.rgb+=halation*softLights(uv)*(1.-min(rgba.rgb,.95));
 rgba.a=cover;
 gl_FragColor=rgba;
 #include <colorspace_fragment>
}`;
