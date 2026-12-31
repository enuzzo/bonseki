import { waterIndex } from "./refraction.mjs";

// A fixed (vertical) analyser in the camera frame, exposure compensated.
// rs and rp are field amplitudes. Square them before mixing irradiances.
export const reflectionLaw = `
uniform vec4 lensRange;
vec2 airToWater(vec3 n,vec3 v,vec3 up,float filterStrength) {
  const float index=${waterIndex};
  float ci=clamp(dot(n,v),0.,1.);
  float ct=sqrt(1.-(1.-ci*ci)/(index*index));
  float rs=(ci-index*ct)/(ci+index*ct);
  float rp=(ct-index*ci)/(ct+index*ci);
  float unpolarized=.5*(rs*rs+rp*rp);
  float selected=unpolarized;
  if(filterStrength>.0) {
    vec3 s=cross(n,v);
    vec3 axis=up-v*dot(v,up);
    float alignment=dot(axis,s);
    float share=clamp(alignment*alignment/max(1e-8,dot(s,s)*dot(axis,axis)),0.,1.);
    selected=mix(selected,mix(rp*rp,rs*rs,share),filterStrength);
  }
  return vec2(selected,selected/max(unpolarized,1e-5));
}
// Perspective divide of the *reflected direction*. A tilted surface moves
// the image horizontally and vertically, including when the set turns.
vec2 mirrorDirection(vec3 ray,mat3 view,vec2 filmScale) {
  vec3 r=view*(ray*vec3(1.,-1.,1.));
  return .5+.5*filmScale*vec2(r.x,-r.y)/max(.18,-r.z);
}
float mirrorLever(float zSurface, float sampleDepth) {
  float inverseZ=(lensRange.y-lensRange.z*sampleDepth)/lensRange.w;
  return clamp(1.-zSurface*inverseZ,0.,1.);
}
`;

export const projectedMirror = `
uniform sampler2D reflectedDepth;
varying vec3 mirrorBlur;
// How far out of focus a mirrored thing is, as a share of the frame's height.
// It stands as far behind the water as it does in front of it, so the lens
// must not judge it by the distance of the surface that carries it.
float mirrorDefocus(float stored,float y) {
  float inverseZ=(lensRange.y-lensRange.z*min(stored,.999999))/lensRange.w;
  return min(.017,max(0.,mirrorBlur.x+mirrorBlur.y*y-inverseZ*mirrorBlur.z));
}
uniform mat4 projectionMatrix;
vec4 banks(vec3 ray) {
  // At the contact line there is no lever arm. A distant roof takes the
  // same angular deflection as a post, but travels much farther in pixels.
  vec2 start=.5+.5*mirroredClip.xy/max(.1,mirroredClip.z);
  vec2 dir=mirrorDirection(ray,mat3(viewMatrix),
          vec2(projectionMatrix[0][0],projectionMatrix[1][1]))-start;
  float sky=4.8/(4.8+abs(cameraPosition.y-sea));
  float z0=textureLod(reflectedDepth,start,0.).x;
  float first=z0>=.999999?sky:mirrorLever(mirroredClip.z,z0);
  vec2 guess=start+dir*first;
  float z1=textureLod(reflectedDepth,guess,0.).x;
  float second=z1>=.999999?first:mirrorLever(mirroredClip.z,z1);
  // One correction, bounded at depth discontinuities.
  float lever=first+clamp(second-first,-.12,.12);
  // A crest a few cm above mean sea level can shift the lookup
  // across a complete stone at macro scale. A seed from a gap between
  // two distant leaves then jumps over the near side of the stone.
  // Search for the first crossing of the displaced ray instead.
  float drift=length(dir*res);
  float nearWater=(1.-smoothstep(3.,7.,mirroredClip.z))*beach;
  float solve=nearWater*smoothstep(3.,14.,drift);
  if(solve>.0) {
    float lo=.0, hi=1.;
    for(int i=1;i<=5;i++) {
      float t=float(i)/6.;
      float z=textureLod(reflectedDepth,start+t*dir,0.).x;
      if(z<.999999 && mirrorLever(mirroredClip.z,z)<=t) {hi=t;break;}
      lo=t;
    }
    for(int i=0;i<3;i++) {
      float t=.5*(lo+hi);
      float z=textureLod(reflectedDepth,start+t*dir,0.).x;
      if(z<.999999 && mirrorLever(mirroredClip.z,z)<=t) hi=t;
      else lo=t;
    }
    float z=textureLod(reflectedDepth,start+hi*dir,0.).x;
    float t=z>=.999999?1.:clamp(mirrorLever(mirroredClip.z,z),lo,hi);
    lever=mix(lever,t,solve);
  }
  vec2 lookup=start+dir*lever;
  vec2 outside=abs(lookup-.5);
  float visible=1.-smoothstep(.48,.5,max(outside.x,outside.y));
  // Do not differentiate the depth step along silhouettes. It would
  // turn the contour of every leaf into a falsely defocused halo.
  vec2 dx=dFdx(start)+lever*dFdx(dir);
  vec2 dy=dFdy(start)+lever*dFdy(dir);
  // A finite angular cone around the reflected ray. At the footprint
  // of the stone this is zero. A distant trunk subtends only a few
  // arc minutes, so the same ripples collect light from its sides.
  float spread=nearWater*min(1.,amp*2.7)*lever*(.008+.015*solve);
  dx*=sqrt(1.+spread*spread/max(.000000001,dot(dx,dx)));
  dy*=sqrt(1.+spread*spread/max(.000000001,dot(dy,dy)));
  vec4 plain=textureGrad(reflectedLand,lookup,dx,dy)*visible;
  // Ripples too fine to draw lengthen what they mirror towards the eye, the
  // more the farther it stands from its own foot.
  float drawn=river*lever;
  float here=mirrorDefocus(textureLod(reflectedDepth,lookup,0.).x,gl_FragCoord.y/res.y);
  vec2 wide=vec2(max(here,mirrorBlur.x>0.?.6*here+.0015*drawn:0.)+.002*drawn,here+.018*drawn);
  float tall=float(textureSize(reflectedLand,0).y);
  float inked=smoothstep(.6,1.6,wide.y*tall);
  if(inked<=0.)return plain;
  float turn=.12*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float level=max(0.,log2(sqrt(wide.x*wide.y/14.)*1.8*tall));
  vec4 soft=vec4(0.);
  float total=0.;
  for(int i=0;i<14;i++) {
    float f=sqrt((float(i)+.5)/14.),a=float(i)*2.39996323+turn;
    vec2 at=lookup+f*vec2(cos(a)*wide.x*res.y/res.x,sin(a)*wide.y);
    // A sharp thing keeps its light to itself: only blurred ones reach out.
    float reach=mirrorDefocus(textureLod(reflectedDepth,at,0.).x,gl_FragCoord.y/res.y)+.012*drawn;
    float w=mix(.12,1.,smoothstep(.55*f*wide.y,f*wide.y+.0008,reach));
    soft+=w*textureLod(reflectedLand,at,level);
    total+=w;
  }
  return mix(plain,soft/total*visible,inked);
}
// Ripples too small to draw stretch each lamp into a column of light.
vec3 lampColumns(vec3 ray,float broken) {
  vec2 start=.5+.5*mirroredClip.xy/max(.1,mirroredClip.z);
  vec2 dir=mirrorDirection(ray,mat3(viewMatrix),
          vec2(projectionMatrix[0][0],projectionMatrix[1][1]))-start;
  vec3 sum=vec3(0.);
  // The same share of the picture in each tap, whatever the size of the mirror.
  float lod=log2(max(1.,float(textureSize(reflectedLand,0).y)*.0068));
  for(int i=-6;i<=6;i++) {
    float f=float(i);
    vec2 at=start+vec2(dir.x*.45,dir.y*.3+f*.034);
    vec3 c=textureLod(reflectedLand,at,lod).rgb;
    float inside=step(abs(at.y-.5),.5)*step(abs(at.x-.5),.5);
    sum+=c*c*smoothstep(.42,.9,max(c.r,max(c.g,c.b)))*exp(-.3*abs(f))*inside;
  }
  return sum*broken;
}
`;
