import { plateGLSL, plateIn } from "../land/plate.mjs";
import * as T from "three";
import { surfaceDrift } from "./eddy.mjs";
// A moving illustration of the very same surface velocity used by the
// foam shader. Leave the photographic branch and its samples untouched.
export const trace = `
#ifndef WALL
vec3 crestTraces(vec2 q,float y){
 float h=y/max(.034,amp);
 vec3 colour=mix(vec3(.008,.025,.089),vec3(.008,.24,.35),smoothstep(-.86,.13,h));
 colour=mix(colour,vec3(.035,.77,.62),smoothstep(.0,.54,h));
 colour=mix(colour,vec3(1.,.71,.23),smoothstep(.42,1.19,h));
 float z=h*4.;
 float distance=abs(fract(z+.5)-.5);
 float w=fwidth(z);
 float lines=(1.-smoothstep(.01,.025+w,distance))*(1.-smoothstep(.36,.8,w));
 float gloss=.65+.35*clamp(.65+dot(normalize(cross(dFdx(pos),dFdy(pos))),sun),.0,1.);
 // Rivela owns the otherwise idle land sampler, including at sea.
 float foam=1.-texture2D(reflectedLand,q/85.).w;
 return colour*gloss+vec3(.18,.42,.49)*lines*smoothstep(.002,.021,w)+smoothstep(.20,.41,foam)*.36;
}
#endif
`;

// Pre-integrate the streamlines once per physical patch, independent of
// the number of display pixels and MSAA. No draw when the view is closed.
export function currentMap(r, u) {
  const film = new T.WebGLRenderTarget(512, 512, { depthBuffer: false });
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: u,
      vertexShader:
        plateGLSL +
        "varying vec2 world;void main(){world=position.xy*plateSpan.xy;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `${plateGLSL}
    varying vec2 world;
    uniform sampler2D flow,shore,noiseMap;
    uniform float speed,flowPhase;
    ${surfaceDrift}
    vec3 streamTraces(vec2 q,vec2 v){
 float m=length(v);
 float rate=m*speed;
 float strength=1.-exp(-.6*rate);
 vec3 colour=mix(vec3(.006,.026,.057),vec3(.014,.34,.43),strength);
 colour=mix(colour,vec3(.1,.76,.61),smoothstep(.58,.93,strength));
 // Backtrace along the local field. Two fading noise injections avoid
 // sharp restarts at the end of the integration window.
 vec2 p=q;
 float t=flowPhase*.79;
 float k=floor(t),a=fract(t);
 vec2 band=vec2(0.);
 float stepLength=.085+.079*min(1.7,m);
 float lod=max(0.,log2(length(fwidth(q))*5.));
 for(int i=0;i<8;i++){
   vec2 st=nodeUV(p);
   vec2 velocity=texture2D(flow,st).xy;
   velocity=threadVelocity(p,velocity,texture2D(shore,st).ba,flowPhase);
   vec2 d=velocity/max(.03,length(velocity));
   vec2 drift=mix(v,velocity,.25)/.79;
   vec2 A=(p-a*drift)*6.25+mod(k,64.)*vec2(31.,17.);
   vec2 B=(p+(1.-a)*drift)*6.25+mod(k+1.,64.)*vec2(31.,17.);
   band+=vec2(textureLod(noiseMap,A/256.,lod).x,textureLod(noiseMap,B/256.,lod).x);
   p-=stepLength*d;
 }
 float line=mix(band.x,band.y,smoothstep(.0,1.,a))/8.;
 float highlight=smoothstep(.48,.73,line)*smoothstep(.03,.31,rate);
 vec3 spray=mix(vec3(.38,1.,.98),vec3(1.,.88,.48),smoothstep(1.9,3.8,rate));
 colour+=.84*spray*highlight;
 return colour;
}

    void main(){
      vec2 uv=nodeUV(world);
      vec4 field=texture2D(flow,uv);
      if(field.w<=.0){gl_FragColor=vec4(.006,.026,.057,1.);return;}
      vec2 v=threadVelocity(world,field.xy,texture2D(shore,uv).ba,flowPhase);
      gl_FragColor=vec4(streamTraces(world,v),1.);
    }`,
    }),
  );
  const c = new T.Camera();
  quad.frustumCulled = false;
  return () => {
    film.setSize(...plateIn(u).map(512));
    r.setRenderTarget(film);
    r.render(quad, c);
    r.setRenderTarget(null);
    return film.texture;
  };
}
