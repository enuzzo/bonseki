// The water of the pool that hangs over the sea (coast-house.mjs). The basin is
// a box, so every ray that enters it can be followed exactly: it bends at the
// surface or at the clear side, meets the mosaic or the inside of another clear
// face, turns back when the angle is too shallow, and loses its reds on the way.
// The house mirrored on top is the list of its own slabs and glass, not a second
// picture of the scene. No textures but the shared noise.
import * as T from "three";
import { basin, masses } from "./coast-house.mjs";
import { mirrored } from "../render/backdrop.js";

const f = (v) => v.toFixed(3);
const vec = (...v) => `vec3(${v.map(f).join(",")})`;
const { x0, x1, y, z0, z1, deep } = basin;
const list = masses
  .map(
    ([a, b, c, d, e, g, kind], i) =>
      `boxOf(o,w,${vec(a, c, e)},${vec(b, d, g)},${i}.,${kind}.,best,hit,what);`,
  )
  .join("\n ");

const fragment = `
precision highp float;
${mirrored}
uniform sampler2D noiseMap;
uniform vec3 keySun,keyLight,skyAbove,skyBelow,heavens;
uniform float time,daylight,litRooms,rainfall;
varying vec3 at,eyeAt;
varying mat3 turn;
const vec3 lo=${vec(x0, y - deep, z0)},hi=${vec(x1, y, z1)};
const float bend=1.333;

void boxOf(vec3 o,vec3 w,vec3 a,vec3 b,float id,float kind,inout float best,inout vec3 hit,inout float what){
  vec3 inv=1./w,p=(a-o)*inv,q=(b-o)*inv,near=min(p,q),far=max(p,q);
  float t=max(near.x,max(near.y,near.z));
  if(t>.02&&t<min(far.x,min(far.y,far.z))&&t<best){
    best=t;what=kind;
    hit=t==near.x?vec3(-sign(w.x),0.,0.):t==near.y?vec3(0.,-sign(w.y),0.):vec3(0.,0.,-sign(w.z));
  }
}
float evening(){return litRooms*(1.-smoothstep(.1,.93,daylight));}
// What a ray that leaves the water meets: the house, or the sky behind the model.
vec3 around_(vec3 o,vec3 w){
  w+=vec3(1e-5);
  float best=1e3,what=-1.;vec3 hit=vec3(0.);
  ${list}
  vec3 world=turn*w;
  vec3 sky=staged>.5?mirroredSky(normalize(vec3(world.x,max(world.y,.015),world.z))):heavens*.8+.15*daylight;
  if(what<-.5)return sky;
  vec3 n=turn*hit;
  vec3 light=(max(0.,dot(n,keySun))*keyLight+mix(skyBelow,skyAbove,.5+.5*n.y)*.7)/3.14159;
  float lamps=evening();
  if(what>.5&&what<1.5){
    vec3 p=o+w*best;
    float bay=fract((abs(hit.x)>.5?p.z:p.x)/1.7),post=step(.03,bay)*step(bay,.97);
    float room=.6+.4*sin(floor((abs(hit.x)>.5?p.z:p.x)/3.4)*2.3+floor(p.y/3.1)*4.1);
    return post*(mix(vec3(.05,.045,.04),sky,.28)+vec3(1.,.66,.36)*.75*lamps*room);
  }
  if(hit.y<-.5)return vec3(.36,.15,.055)*(light+vec3(1.,.62,.32)*lamps*.75+.06*daylight);
  return vec3(.5,.46,.38)*light;
}
bool shaded(vec3 o,vec3 w){
  w+=vec3(1e-5);
  float best=1e3,what=-1.;vec3 hit=vec3(0.);
  ${list}
  return what>-.5;
}
float fresnel(float c,float from,float to){
  float s=from/to*sqrt(max(0.,1.-c*c));
  if(s>=1.)return 1.;
  float t=sqrt(1.-s*s),a=(from*c-to*t)/(from*c+to*t),b=(from*t-to*c)/(from*t+to*c);
  return .5*(a*a+b*b);
}
float ripple(vec2 p){
  float t=time;
  return .55*texture2D(noiseMap,p*.021+vec2(.006,.004)*t).r+.3*texture2D(noiseMap,p.yx*.049-vec2(.008,.011)*t).g
    +.15*texture2D(noiseMap,p*.113+vec2(-.019,.013)*t).b;
}
// The breeze from the sea comes in breaths: patches of fine wavelets run over the
// water towards the house and die out, and between them it lies almost still.
float breath(vec2 p){
  vec2 q=p*vec2(.052,.075)-vec2(.021,-.034)*time;
  float a=texture2D(noiseMap,q*.31).r,b=texture2D(noiseMap,q*.83+.37).g;
  return smoothstep(.47,.68,.62*a+.38*b);
}
vec2 wavelets(vec2 p){
  // Four short trains that fan out around the wind; each keeps its own pace.
  vec2 lean=vec2(0.);
  for(int i=0;i<4;i++){
    float k=9.+6.5*float(i),turnBy=2.28+(float(i)-1.5)*.42;
    vec2 way=vec2(cos(turnBy),sin(turnBy));
    float bend_=2.6*texture2D(noiseMap,p*.05+float(i)*.21).b;
    lean+=way*cos(k*dot(way,p)+bend_*3.1-time*sqrt(9.8*k))*(.036-.005*float(i));
  }
  return lean;
}
vec3 surface(vec2 p,float far){
  const float e=.05;
  float h=ripple(p),fade=1./(1.+.0012*far*far);
  vec2 d=vec2(ripple(p+vec2(e,0.))-h,ripple(p+vec2(0.,e))-h)/e;
  // In the lee of the terrace the water is calmer; from afar the wavelets blur.
  float open_=smoothstep(hi.x+.2,mix(hi.x,lo.x,.55),p.x);
  vec2 lean=d*fade*(1.+2.*rainfall)/28.
    +wavelets(p)*(.12+.88*breath(p))*(.35+.65*open_)/(1.+.0035*far*far);
  return normalize(vec3(-lean.x,1.,-lean.y));
}
// Light gathered into a moving net by the ripples above.
float net(vec2 p,float t){
  vec2 q=mod(p*6.2831853/2.3,6.2831853)-250.,i=q;
  float c=1.;
  for(int n=1;n<5;n++){
    float k=t*(1.-3.5/float(n));
    i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
    c+=1./length(vec2(q.x/(sin(i.x+k)/.005),q.y/(cos(i.y+k)/.005)));
  }
  c=1.17-pow(c/4.,1.4);
  return min(4.,pow(abs(c),8.));
}
const vec3 loss=vec3(.36,.052,.046);
vec3 mosaic(vec3 p,vec3 n,vec3 sunIn){
  vec2 uv=abs(n.y)>.5?p.xz:abs(n.x)>.5?p.zy:p.xy;
  vec2 q=uv/.06,cell=floor(q),e=abs(fract(q)-.5);
  float aa=fwidth(q.x)+fwidth(q.y);
  float fine=1.-smoothstep(.25,1.1,aa);
  vec3 r=fract(sin(dot(cell,vec2(12.989,78.233))+vec3(0.,1.7,3.1))*43758.5453);
  vec3 tile=mix(vec3(.2,.46,.52),mix(vec3(.11,.36,.46),vec3(.42,.64,.66),r.x),fine*.85);
  tile*=1.-.4*fine*smoothstep(.41,.47,max(e.x,e.y));
  float down=hi.y-p.y;
  vec3 dim=exp(-loss*down*1.2);
  vec3 light=skyAbove/3.14159*(.35+.45*max(0.,n.y))*dim;
  // Up the bent beam to the surface, and on to the sun if no slab is in the way.
  vec3 top=p-sunIn*(down/max(.05,-sunIn.y));
  vec3 up=transpose(turn)*keySun;
  if(top.x>lo.x-.6&&top.z<hi.z+.6&&!shaded(top,up))
    light+=keyLight/3.14159*max(0.,dot(n,-sunIn))*max(0.,up.y+.12)*2.2*dim*(.35+.65*net(top.xz+.4*ripple(top.xz),time*.55));
  // Three lamps in the wall under the terrace.
  float lamps=evening();
  if(lamps>.01)for(int i=0;i<3;i++){
    vec3 l=vec3(hi.x-.04,hi.y-.75,mix(lo.z,hi.z,(float(i)+.5)/3.))-p;
    float d=length(l);
    light+=lamps*vec3(.95,1.,.92)*(1.15*(.25+.75*max(0.,dot(n,l)/d))/(d*d+.55))*exp(-loss*d*.8);
  }
  return tile*light;
}
void main(){
  vec3 eye=normalize(at-eyeAt);
  float far=length(at-eyeAt);
  bool top=at.y>hi.y-.004;
  vec3 n=top?surface(at.xz,far):at.x<lo.x+.004?vec3(-1.,0.,0.):vec3(0.,0.,1.);
  float c=clamp(dot(-eye,n),.001,1.),F=fresnel(c,1.,bend);
  vec3 back=reflect(eye,n);
  if(top)back.y=abs(back.y);
  vec3 mirror=around_(at,back);
  vec3 up=transpose(turn)*keySun;
  float glint=top?pow(max(0.,dot(back,up)),900.)*40.+pow(max(0.,dot(back,up)),90.)*.35:0.;
  vec3 sunIn=refract(-up,vec3(0.,1.,0.),1./bend);
  bool dry=glint>.001&&!shaded(at,up);

  vec3 way=refract(eye,n,1./bend),p=at,left=vec3(1.),seen=vec3(0.);
  float path=0.;
  vec3 ambient=skyAbove/3.14159*.55+keyLight/3.14159*max(0.,up.y)*.7;
  float lamps=evening();
  for(int i=0;i<4;i++){
    vec3 w=way+vec3(1e-5);
    vec3 t=(mix(lo,hi,step(0.,w))-p)/w;
    float d=min(t.x,min(t.y,t.z));
    vec3 q=p+w*d;
    vec3 stay=exp(-loss*d);
    seen+=left*(1.-stay)*vec3(.015,.21,.2)*(ambient+lamps*vec3(.5,.8,.7)*.45);
    left*=stay;
    vec3 m=d==t.x?vec3(-sign(w.x),0.,0.):d==t.y?vec3(0.,-sign(w.y),0.):vec3(0.,0.,-sign(w.z));
    bool open=m.y<-.5||m.x>.5||m.z<-.5;
    if(!open){seen+=left*mosaic(q,m,sunIn);left=vec3(0.);break;}
    if(m.y<-.5){vec3 s=surface(q.xz,far);m=-normalize(vec3(s.x*2.,s.y,s.z*2.));}
    float k=clamp(dot(-w,m),.001,1.),R=fresnel(k,bend,1.);
    if(R<.999){
      vec3 out_=refract(normalize(w),m,bend);
      vec3 world=turn*out_;
      vec3 beyond=m.y<-.5?around_(q+vec3(0.,.01,0.),out_):staged>.5?mirroredSky(world):heavens;
      seen+=left*(1.-R)*beyond*(world.y<0.?.55:1.);
    }
    left*=R;
    if(max(left.r,max(left.g,left.b))<.02)break;
    p=q+m*.001;way=reflect(normalize(w),m);
  }
  seen+=left*vec3(.02,.12,.12)*ambient;
  vec3 colour=mix(seen,mirror,F)+(dry?glint*F*keyLight/3.14159:vec3(0.));
  // The polished edge of the acrylic, and the film that runs over it.
  vec3 rim=min(at-lo,hi-at);
  float edge=top?min(rim.x<rim.z?at.x-lo.x:9.,hi.z-at.z):hi.y-at.y;
  float px=max(fwidth(at.x)+fwidth(at.y)+fwidth(at.z),.002);
  float line=(1.-smoothstep(.035,.035+px,edge))*min(1.,.05/px);
  colour=mix(colour,mirroredSky(normalize(turn*vec3(n.x,.6,n.z)))*.8+vec3(.1,.3,.28)*ambient,.55*line);
  gl_FragColor=vec4(colour,1.);
  #include <colorspace_fragment>
}`;

export function poolWater(un) {
  return new T.ShaderMaterial({
    uniforms: {
      around: un.around,
      staged: un.staged,
      noiseMap: un.noiseMap,
      keySun: un.sun,
      keyLight: un.keyLight,
      skyAbove: un.skyAbove,
      skyBelow: un.skyBelow,
      heavens: un.sky,
      time: un.time,
      daylight: un.day,
      litRooms: un.litRooms,
      rainfall: un.rain ?? { value: 0 },
    },
    vertexShader: `
varying vec3 at,eyeAt;
varying mat3 turn;
void main(){
  at=position;turn=mat3(modelMatrix);
  eyeAt=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,
    fragmentShader: fragment,
  });
}

// The three faces that can be seen: the surface, the side and the far end.
export function poolShape() {
  const b = y - deep;
  const quads = [
    [
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
    ],
    [
      [x0, b, z0],
      [x0, b, z1],
      [x0, y, z1],
      [x0, y, z0],
    ],
    [
      [x0, b, z1],
      [x1, b, z1],
      [x1, y, z1],
      [x0, y, z1],
    ],
  ];
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      quads.flatMap(([a, c, d, e]) => [a, c, d, a, d, e].flat()),
      3,
    ),
  );
  g.computeBoundingSphere();
  return g;
}
