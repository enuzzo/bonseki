import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";

// What rain does to the things it meets. The falling drops of rainfall.js are
// too few to be seen landing from close by, so around what the camera looks at
// every surface open to the sky gets its own splashes, and every edge that
// stands over something lower lets go of its drips: eaves, awnings, cables, the
// sills of a taxi. Nothing is listed by hand. The survey from above that stops
// the rain says how high each point is, so a new object is wet by itself.
const TILE = 16, // side of the square around the subject, in metres
  SPLASHES = 34000,
  DRIPS = 6000,
  REACH = 40; // no splash is a pixel wide beyond this

const vertex = `
${plateGLSL}
precision highp sampler3D;
uniform sampler2D snowMap;
uniform sampler3D streetGlow;
uniform vec4 parkedAt[2]; uniform int parkedCount;
uniform vec3 heart;
uniform vec2 res;
uniform float time,rain,sea,day,litRooms,lanterns,exposure;
varying vec3 tint;
varying vec2 at;
varying vec4 kind; // age of the splash, its chance, bead or splash, strength
float hash(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 hash3(float n){return vec3(hash(n),hash(n+71.7),hash(n+213.3));}
float top(vec2 q){return roofAt(snowMap,plateUV(vec2(q.x,-q.y)));}
// A point that stays where it is in the world while the square follows the eye.
vec2 around(vec2 k){return mod(k*${TILE}.-heart.xz+${TILE / 2}.,vec2(${TILE}.))+heart.xz-${TILE / 2}.;}
vec3 lightAt(vec3 p){
  vec3 sky=mix(vec3(.05,.065,.1),vec3(.62,.7,.78),day);
  float night=1.-smoothstep(.05,.84,day);
  if(night>0.&&textureSize(streetGlow,0).z>1){
    float cells=.5*float(textureSize(streetGlow,0).z),h=p.y-sea;
    vec3 flux=texture(streetGlow,vec3(plateUV(p.xz),.5*clamp(h,.5,cells-.5)/cells)).rgb;
    sky+=flux*litRooms*lanterns*night*2.6*(1.-smoothstep(cells-1.5,cells+2.,h));
  }
  // Drops in the beam of a car catch fire.
  for(int i=0;i<2;i++){
    if(i>=parkedCount)break;
    vec4 a=parkedAt[i]; vec2 d=p.xz-a.xy;
    vec2 l=vec2(a.z*d.x-a.w*d.y,a.w*d.x+a.z*d.y);
    float f=l.y-2.3;
    if(f>0.&&f<14.){
      vec2 w=(l.x+vec2(-.57,.57))/(.3+.19*f); w*=w;
      sky+=night*vec3(1.,.83,.58)*(exp(-w.x)+exp(-w.y))*exp(-.24*f)*.9;
    }
  }
  return sky;
}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  float id=float(gl_InstanceID);
  bool drip=gl_InstanceID>=${SPLASHES};
  vec3 k=hash3(id+.5);
  vec3 p; float age=-1.,size,bead=0.,fallen=0.,round_;
  if(!drip){
    if(k.z>rain)return;
    float period=.34+.4*k.y,turn=time/period+k.x*7.;
    round_=mod(floor(turn),997.);
    vec3 now=hash3(id+.5+17.31*round_);
    p.xz=around(now.xy);
    if(plateMargin(p.xz)<.05)return;
    p.y=top(p.xz);
    age=fract(turn)*period/.19;
    if(age>1.)return;
    size=mix(.03,.1,now.z*now.z*now.z);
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
    float drop_=here-low;
    vec3 j=hash3(id+401.);
    float fall=sqrt(drop_/4.9),hang=mix(.35,2.6,j.x*j.x)/max(.3,rain);
    float whole=hang+fall+.19,t=mod(time+j.y*9.,whole);
    round_=mod(floor((time+j.y*9.)/whole),997.);
    if(t<hang){
      float g=smoothstep(.45*hang,hang,t);
      if(g<=0.)return;
      bead=1.; p.y=here-.03-.012*g; size=.0045*g; fallen=.0;
    }else if(t<hang+fall){
      float u=t-hang;
      bead=1.; p.y=here-.04-4.9*u*u; size=.0032; fallen=min(9.8*u*exposure,.5);
    }else{
      p.y=low; age=(t-hang-fall)/.19; size=mix(.05,.09,j.z);
    }
  }
  // Open water answers with its own rings.
  if(bead<.5&&p.y<sea+.03)return;
  vec4 eye=viewMatrix*vec4(p,1.);
  float metre=res.y*projectionMatrix[1][1]*.5/-eye.z;
  if(eye.z>-.25||size*metre<(bead>.5?.35:1.1))return;
  // Never thinner than a pixel: what is missing in width is taken from the light.
  float wide=max(size,.75/metre),thin=size/wide;
  at=position.xy;
  vec3 side=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 up=vec3(0.,1.,0.);
  vec3 o=bead>.5?side*at.x*wide*1.6+up*at.y*(wide*1.6+.5*fallen)
                :side*at.x*size*1.25+up*(at.y*.5+.46)*size*1.5;
  gl_Position=projectionMatrix*viewMatrix*vec4(p+o,1.);
  kind=vec4(age,hash(id+3.7*round_),bead,1.);
  tint=lightAt(p)*thin;
  // Most splashes are barely there; one in ten catches the light.
  if(bead<.5)tint*=mix(.16,.85,pow(hash(id*1.7+5.3*round_),4.));
  float edgeFade=smoothstep(0.,1.5,${TILE / 2}.-max(abs(p.x-heart.x),abs(p.z-heart.z)));
  kind.w=edgeFade*smoothstep(.25,1.2,-eye.z)*(bead>.5?1.:smoothstep(1.1,3.,size*metre));
}`;

const fragment = `
varying vec3 tint;
varying vec2 at;
varying vec4 kind;
void main(){
  float light=0.;
  if(kind.z>.5){
    float r=dot(at,at);
    light=.9*exp(-3.2*r)+.6*exp(-26.*dot(at-vec2(-.25,.3),at-vec2(-.25,.3)));
  }else{
    float a=kind.x;
    vec2 q=vec2(at.x*1.25,at.y*.75+.69); // in units of its size
    // What the eye catches is not a crown: a breath of spray low over the
    // surface, a thread of water going up and a few beads thrown aside.
    light+=.2*(1.-a)*exp(-pow(q.x/(.2+.55*a),2.)-pow((q.y-.08)/(.1+.22*a),2.));
    float jet=(.12+.75*kind.y*kind.y)*sin(3.1416*min(1.,a*1.1));
    light+=.5*exp(-pow((q.x-.1*(kind.y-.5)*q.y)/.035,2.))*smoothstep(jet,jet*.35,q.y)*smoothstep(-.06,.03,q.y);
    for(int i=0;i<6;i++){
      float h=fract(kind.y*91.7+float(i)*.618),s=(float(i)-2.5)*.33+.5*(h-.5);
      float lift=.7+1.35*h*h;
      vec2 c=vec2(s*(.12+a),lift*a*1.5-1.75*a*a+.03);
      // Open shutter: each bead is a short stroke along its flight.
      vec2 v=normalize(vec2(s,lift*1.5-3.5*a)+1e-3),d=q-c;
      float along=dot(d,v),across=d.x*v.y-d.y*v.x,r=.016+.016*h;
      light+=.75*exp(-pow(along/(r*3.4),2.)-pow(across/r,2.))*(1.-.7*a)*step(0.,c.y);
    }
    light*=smoothstep(0.,.07,a)*(1.-smoothstep(.72,1.,a));
  }
  light=min(1.,light)*kind.w;
  if(light<.004)discard;
  gl_FragColor=vec4(tint*light,.2*light);
  #include <colorspace_fragment>
}`;

export function splashes(scene, un) {
  const quad = new T.InstancedBufferGeometry();
  quad.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  quad.setIndex([0, 1, 2, 2, 3, 0]);
  quad.instanceCount = SPLASHES + DRIPS;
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
