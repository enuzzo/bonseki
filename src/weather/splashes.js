import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";

// What rain does to the things it meets. The falling drops of rainfall.js are
// too few to be seen landing from close by, so around what the camera looks at
// every surface open to the sky gets its own splashes, and every edge that
// stands over something lower lets go of its drips: eaves, awnings, cables, the
// sills of a taxi. Nothing is listed by hand. The survey from above that stops
// the rain says how high each point is, so a new object is wet by itself.
//
// Photographs of rain on a street at night show no crowns. A drop that meets a
// wet, rough surface bursts into a few beads half a millimetre wide, each on a
// flight of its own, a few centimetres high and a tenth of a second long. And a
// bead is a lens: it sends light on almost straight ahead, so it burns white
// between the eye and a lamp and is next to nothing anywhere else.
const TILE = 16, // side of the square around the subject, in metres
  SPLASHES = 26000,
  DRIPS = 6000,
  BEADS = 8, // the first is the film heaving where the drop went in
  REACH = 40; // no splash is a pixel wide beyond this

const vertex = `
${plateGLSL}
precision highp sampler3D;
uniform sampler2D snowMap;
uniform sampler3D streetGlow;
uniform vec4 parkedAt[2]; uniform int parkedCount;
uniform vec3 heart;
uniform vec2 res,breeze;
uniform float time,rain,sea,day,litRooms,lanterns,exposure,windSpeed;
varying vec3 tint;
varying vec3 at; // across and along the stroke, in half widths; its length
varying vec2 kind; // how wide it is on the screen, film or bead
float hash(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 hash3(float n){return vec3(hash(n),hash(n+71.7),hash(n+213.3));}
float top(vec2 q){return roofAt(snowMap,plateUV(vec2(q.x,-q.y)));}
// A point that stays where it is in the world while the square follows the eye.
vec2 around(vec2 k){return mod(k*${TILE}.-heart.xz+${TILE / 2}.,vec2(${TILE}.))+heart.xz-${TILE / 2}.;}
// How much of the light that meets a bead leaves it at this angle, one being
// the same in every direction.
float through(float c){return .4375/pow(1.5625-1.5*c,1.5);}
vec3 glowAt(vec3 p,float cells){
  return texture(streetGlow,vec3(plateUV(p.xz),.5*clamp(p.y-sea,.5,cells-.5)/cells)).rgb;
}
vec3 lightAt(vec3 p){
  vec3 ray=normalize(p-cameraPosition);
  vec3 lit=mix(vec3(.05,.065,.1),vec3(.62,.7,.78),day)*(.7+.3*ray.y);
  float night=1.-smoothstep(.05,.84,day);
  if(night>0.&&textureSize(streetGlow,0).z>1){
    float cells=.5*float(textureSize(streetGlow,0).z);
    vec3 flux=glowAt(p,cells),grey=vec3(.3,.5,.2);
    // The light grows towards where it comes from.
    const float e=.7;
    vec3 rise=vec3(
      dot(glowAt(p+vec3(e,0.,0.),cells)-glowAt(p-vec3(e,0.,0.),cells),grey),
      dot(glowAt(p+vec3(0.,e,0.),cells)-glowAt(p-vec3(0.,e,0.),cells),grey),
      dot(glowAt(p+vec3(0.,0.,e),cells)-glowAt(p-vec3(0.,0.,e),cells),grey));
    float much=dot(flux,grey),steep=length(rise);
    float sure=clamp(1.6*steep/max(1e-4,much),0.,1.);
    vec3 way=(rise+vec3(0.,.25*steep,0.)+1e-6)/(steep*1.1+1e-6);
    float ahead=mix(.8,through(clamp(dot(ray,normalize(way)),-1.,.93)),sure);
    // A lamp seen through water is brighter than the film can hold: what is
    // left of its colour is little.
    vec3 hue=mix(flux,vec3(much),.62);
    lit+=hue*litRooms*lanterns*night*2.6*ahead*(1.-smoothstep(cells-1.5,cells+2.,p.y-sea));
  }
  // Drops in the beam of a car catch fire.
  for(int i=0;i<2;i++){
    if(i>=parkedCount)break;
    vec4 a=parkedAt[i]; vec2 d=p.xz-a.xy;
    vec2 l=vec2(a.z*d.x-a.w*d.y,a.w*d.x+a.z*d.y);
    float f=l.y-2.3;
    if(f>0.&&f<14.){
      vec2 w=(l.x+vec2(-.57,.57))/(.3+.19*f); w*=w;
      vec2 from=normalize(vec2(a.w,a.z));
      float ahead=.5+through(clamp(-dot(ray.xz,from),-1.,.9));
      lit+=night*vec3(1.,.93,.8)*(exp(-w.x)+exp(-w.y))*exp(-.24*f)*.4*ahead;
    }
  }
  return lit;
}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  int site=gl_InstanceID/${BEADS},bit=gl_InstanceID-site*${BEADS};
  float id=float(site);
  bool drip=site>=${SPLASHES};
  vec3 k=hash3(id+.5);
  vec3 p,v=vec3(0.); float age=-1.,wide=0.,strength=1.,round_,drop_;
  if(!drip){
    if(k.z>rain)return;
    float period=.34+.4*k.y,turn=time/period+k.x*7.;
    age=fract(turn)*period;
    if(age>.3)return;
    round_=mod(floor(turn),997.);
    vec3 now=hash3(id+.5+17.31*round_);
    // Many small drops, few large ones: millimetres across.
    drop_=.9+3.3*now.z*now.z*now.z;
    if(float(bit)>drop_*1.9)return;
    p.xz=around(now.xy);
    if(plateMargin(p.xz)<.05)return;
    p.y=top(p.xz);
  }else{
    // Walk a metre in one of four directions, looking for an edge to hang from.
    p.xz=around(k.xy);
    float q=floor(k.z*4.)*1.5707963;
    vec2 way=vec2(cos(q),sin(q))*.1;
    float here=top(p.xz),next=here;
    bool edge=false;
    for(int i=0;i<9;i++){
      next=top(p.xz+way);
      if(here-next>.28){edge=true;break;}
      p.xz+=way; here=next;
    }
    if(!edge||plateMargin(p.xz+way)<.05)return;
    vec2 in_=p.xz,out_=p.xz+way;
    for(int i=0;i<4;i++){
      vec2 m=.5*(in_+out_);
      if(here-top(m)>.28)out_=m;else in_=m;
    }
    p.xz=out_+way*.08;
    float low=top(out_+way*.35);
    vec3 j=hash3(id+401.);
    float fall=sqrt((here-low)/4.9),hang=mix(.35,2.6,j.x*j.x)/max(.3,rain);
    float whole=hang+fall+.3,t=mod(time+j.y*9.,whole);
    round_=mod(floor((time+j.y*9.)/whole),997.);
    drop_=4.4;
    if(t<hang+fall){
      if(bit>0)return;
      float g=smoothstep(.45*hang,hang,t),u=max(0.,t-hang);
      if(g<=0.)return;
      p.y=here-.03-.01*g-4.9*u*u; v.y=-9.8*u; wide=.0044*g;
      strength=.5;
    }else{
      p.y=low; age=t-hang-fall;
    }
  }
  // Open water answers with its own rings.
  if(age>=0.&&p.y<sea+.03)return;
  bool film=age>=0.&&bit==0;
  if(film){
    if(age>.07)return;
    wide=.0026*drop_*(.5+.5*smoothstep(0.,.05,age));
    strength=.05*(1.-age/.07);
    p.y+=.003;
  }else if(age>=0.){
    vec3 b=hash3(id*1.37+float(bit)*31.7+5.3*round_);
    float turn_=6.2831853*(float(bit)*.618+b.x*.5+k.x);
    float speed=(.45+1.25*b.y*b.y)*sqrt(drop_/2.6),climb=mix(.3,.93,b.z);
    vec3 off=vec3(cos(turn_)*sqrt(1.-climb*climb),climb,sin(turn_)*sqrt(1.-climb*climb))*speed;
    off.xz+=breeze*windSpeed*.03;
    if(age>off.y/4.905)return;
    p+=off*age+vec3(0.,.004-4.905*age*age,0.);
    v=off-vec3(0.,9.81*age,0.);
    wide=(.00022+.0005*b.x*b.x*b.x)*sqrt(drop_);
    // A bead tumbles and shivers: now and then it faces the lamp.
    strength=.16+2.2*pow(hash(b.x*91.+floor(age*48.)),5.);
  }
  vec4 eye=viewMatrix*vec4(p,1.);
  if(eye.z>-.25)return;
  float metre=res.y*projectionMatrix[1][1]*.5/-eye.z;
  vec4 A=projectionMatrix*eye;
  if(any(greaterThan(abs(A.xy),vec2(A.w*1.1))))return;
  float open=age<0.?exposure:min(exposure,age);
  vec4 B=projectionMatrix*(eye-viewMatrix*vec4(v*open,0.));
  vec2 run=(B.xy/B.w-A.xy/A.w)*.5*res;
  float len=length(run),real=wide*metre;
  vec2 unit=len<.01?vec2(0.,1.):run/len,side=vec2(unit.y,-unit.x);
  if(film){unit=vec2(0.,1.);side=vec2(1.,0.);}
  // Never thinner than a pixel, and smeared over the whole stroke while the
  // shutter is open: what is lost in strength is what a film would lose.
  float half_=max(.55,.5*real),tall=film?max(.55,half_*.34):half_;
  float thin=min(1.,.5*real/half_)*(film?min(1.,half_*.34/tall):(real+.6)/(real+.6+.55*len));
  float end=position.y*.5+.5,pad=1.9;
  vec4 clip=mix(A,B,film?0.:end);
  clip.xy+=(unit*position.y*tall+side*position.x*half_)*pad*2.*clip.w/res;
  gl_Position=clip;
  at=vec3(position.x*pad,film?position.y*pad:(len*end+position.y*half_*pad)/half_,film?0.:len/half_);
  kind=vec2(half_,film?1.:0.);
  float near_=smoothstep(.25,1.1,-eye.z);
  float rim=smoothstep(0.,1.5,${TILE / 2}.-max(abs(p.x-heart.x),abs(p.z-heart.z)));
  // The film bends over before white: a spark keeps its soft edge.
  tint=lightAt(p)*thin*strength*20.;
  tint*=near_*rim*.62/(.62+max(tint.r,max(tint.g,tint.b)));
  if(max(tint.r,max(tint.g,tint.b))<.002)gl_Position=vec4(2.,2.,2.,1.);
}`;

const fragment = `
varying vec3 tint;
varying vec3 at;
varying vec2 kind;
void main(){
  float d=max(0.,max(-at.y,at.y-at.z));
  float light=exp(-1.9*(at.x*at.x+d*d));
  // The shutter opens and closes: a stroke has no sharp ends.
  if(at.z>1.)light*=.25+.75*sin(3.1416*clamp(at.y/at.z,0.,1.));
  if(kind.y<.5){
    // From close by a stroke of water is two threads of light with the street
    // turned upside down between them.
    float close_=smoothstep(1.4,3.5,kind.x);
    float threads=exp(-22.*pow(at.x+.52,2.))+.55*exp(-30.*pow(at.x-.6,2.));
    light=mix(light,exp(-3.*d*d)*(.95*threads+.1*(1.-smoothstep(.8,1.05,abs(at.x)))),close_);
  }
  gl_FragColor=vec4(tint*light,.0);
  #include <colorspace_fragment>
}`;

export function splashes(scene, un) {
  const quad = new T.InstancedBufferGeometry();
  quad.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  quad.setIndex([0, 1, 2, 2, 3, 0]);
  quad.instanceCount = (SPLASHES + DRIPS) * BEADS;
  const heart = { value: new T.Vector3() };
  const mesh = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms: { ...un, heart, exposure: { value: 1 / 75 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: vertex,
      fragmentShader: fragment,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.layers.set(1);
  mesh.renderOrder = 6;
  scene.add(mesh);
  const way = new T.Vector3();
  return (raining, camera, target) => {
    const far = camera.position.distanceTo(target);
    mesh.visible = raining && !!un.snowMap.value && far < REACH;
    if (!mesh.visible) return;
    // In front of the eye, no further than where splashes can still be seen.
    camera.getWorldDirection(way);
    heart.value
      .copy(camera.position)
      .addScaledVector(way, Math.min(far, TILE * 0.55));
  };
}
