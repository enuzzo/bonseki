import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";

// A separate map centred on the moving vessel resolves the shadow
// of a 32 mm rail without redrawing the entire diorama from the sun.
const side = 704;
export const rigVertex = `
uniform vec3 sun;
varying vec3 sunChart,deckP;
vec3 projectRig(vec3 off){
   vec3 U=normalize(cross(vec3(.0,.0,1.),sun));
   vec3 V=cross(sun,U);
   vec3 p=off-vec3(.0,1.,.0);
   return vec3(dot(p,U),dot(p,V),-dot(p,sun))*.249;
}
`;
export function rigShadows(geo, uniforms, vertexShader) {
  const depth = new T.DepthTexture(side, side, T.UnsignedIntType);
  depth.minFilter = depth.magFilter = T.LinearFilter;
  depth.compareFunction = T.LessEqualCompare;
  const atlas = new T.WebGLRenderTarget(side, side, {
    format: T.RedFormat,
    depthTexture: depth,
  });
  uniforms.rigDepth = { value: depth };
  const shade = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      colorWrite: false,
      side: T.DoubleSide,
      defines: { LIGHT_PASS: 1 },
      fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
    }),
  );
  shade.frustumCulled = false;
  const eye = new T.Camera();
  return (r, hull) => {
    shade.geometry = hull;
    r.setRenderTarget(atlas);
    r.render(shade, eye);
  };
}
export const rigShadow = `
varying vec3 sunChart,deckP;
uniform highp sampler2DShadow rigDepth;
float onDeck(){
   const float size=${side}.;
   vec3 q=sunChart*.5+.5;
   vec3 dx=dFdx(q),dy=dFdy(q);
   float jac=dx.x*dy.y-dy.x*dx.y;
   vec2 slope=vec2(dx.z*dy.y-dy.z*dx.y,dy.z*dx.x-dx.z*dy.x)*(sign(jac)/max(1.e-10,abs(jac)));
   // Reproject to the nearest four pairs of depth texels. The remaining
   // sub-pixel bias corresponds to a few mm in this local solar chart.
   float z=q.z-.00053-clamp((abs(slope.x)+abs(slope.y))*.00081,.0,.004);
   vec2 h=clamp(slope,vec2(-2.2),vec2(2.2))*.64/size;
   vec2 k=vec2(.64/size);
   float f=texture(rigDepth,vec3(q.xy-k,z-h.x-h.y))
     +texture(rigDepth,vec3(q.xy+k,z+h.x+h.y))
     +texture(rigDepth,vec3(q.xy+k*vec2(-1.,1.),z-h.x+h.y))
     +texture(rigDepth,vec3(q.xy+k*vec2(1.,-1.),z+h.x-h.y));
   return .25*f;
}
`;

// Each pane transmits through two faces. Sum the geometric series of
// repeated internal reflections separately for both polarisations.
// Data = reflected, transmitted, absorbed, internal cosine.
export const thinGlass = `
vec4 marineGlass(float cosine,float stain){
   const float ior=1.514;
   float c=clamp(cosine,.0,1.);
   float t=sqrt(1.-(1.-c*c)/(ior*ior));
   vec2 amp=vec2((c-ior*t)/(c+ior*t),(ior*c-t)/(ior*c+t));
   vec2 F=amp*amp;
   float pass=exp(-max(.00001,stain)/t);
   vec2 T=(1.-F)*(1.-F)*pass/max(vec2(.000001),1.-F*F*pass*pass);
   vec2 R=F*(1.+T*pass);
   return vec4(.5*(R.x+R.y),.5*(T.x+T.y),max(.0,1.-.5*(R.x+R.y+T.x+T.y)),t);
}
`;

export const seaGlass =
  thinGlass +
  `${plateGLSL}
uniform sampler2D noiseMap,shore;
uniform float glazing,nightCabin,sea,rain,wear,wooden;
float grainAt(vec2 xy){return texture2D(noiseMap,xy/256.).r;}
vec3 cabinWorld(vec3 ray,vec3 p,float shine){
   // A narrow strip of distant sky is reflected below the visor.
   float ny=ray.y;
   float horizon=smoothstep(-.045,.066,ny);
   float bright=pow(1.-abs(ny),3.);
   float sunGlass=pow(max(.0,dot(normalize(sun),ray)),56.);
   float formation=grainAt(ray.xz*vec2(3.1,2.4)+ny*6.2+time*.012);
   float wool=grainAt(ray.xz*vec2(8.5,13.2)+ny*21.+time*.046);
   // Vary the reflected sky with angle. Reuse the two filtered noise
   // octaves so the cloud edge moves across panes as the boat rolls.
   float bank=smoothstep(.43,.64,.59*formation+.41*wool);
   vec3 clouds=mix(sky*1.12,vec3(1.32,1.35,1.38),.19*bright+(.37+.3*cloud)*bank);
   vec3 deep=mix(vec3(.012,.049,.051),water,.37+.23*bright);
   deep*=.63+.5*grainAt(ray.xz*11.+ny*38.-time*.23);
   vec3 env=mix(deep,clouds,horizon);
   env+=light*beam*(1.-cloud)*sunGlass*2.7;
   // Conservative silhouette of nearby banks sampled in the physical
   // direction of the reflected ray. At night the horizon stays cool.
   if(ny<.49){
      float land=.0;
      for(int i=1;i<=9;i++){
         float d=float(i);
         d=d*(1.29+.342*d);
         vec3 sampleP=p+ray*d;
         if(plateMargin(sampleP.xz)<0. || sampleP.y<sea-.06)break;
         float h=texture2D(shore,nodeUV(sampleP.xz)).r;
         land=max(land,smoothstep(-.33,.13,h+sea-sampleP.y));
      }
      env=mix(env,vec3(.053,.081,.072)*(.8+.41*wool),land*.94);
   }
   env+=vec3(.16,.18,.21)*bright;
   return env*(.029+.971*day)*shine;
}
float distanceToRect(vec2 xz,vec2 halfSize){
  return length(max(abs(xz)-halfSize,vec2(0.)));
}
float boatOcclusion(vec3 p,float inside){
   vec2 deck=p.xz-vec2(.47,.0);
   float cabinet=distanceToRect(deck,vec2(1.443,.888));
   float toe=exp(-8.*cabinet)*smoothstep(.0,.46,p.y)*(1.-smoothstep(.6,.81,p.y));
   float visor=distanceToRect(p.xz-vec2(.053,0.),vec2(1.42,.928));
   float lip=exp(-8.*visor-6.1*abs(1.982-p.y));
   float edge=1.-.29*toe-.21*lip;
   float top=distanceToRect(p.xz+vec2(.29,.0),vec2(.44,.49));
   float below=distanceToRect(p.xz-vec2(2.42,.0),vec2(.3,.404));
   edge*=1.-.37*exp(-11.*top-35.*abs(p.y-2.14));
   edge*=1.-.33*exp(-11.*below-6.*abs(p.y-.7));
   edge*=1.-.37*exp(-7.*abs(p.x+.95)-6.*abs(p.y-.66));
   edge*=1.-.28*exp(-15.*length(vec2(p.x-.46,p.z))-11.*abs(p.y-2.16));
   return max(.18,mix(edge,1.,wooden))*(1.-.56*inside*(1.-.6*wooden));
}
`;
