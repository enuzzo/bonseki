import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";
import { hoodGLSL, most } from "../render/lamps.js";
// Each point represents a small aggregate in the exposed air column.
// The first height sample below the camera masks snow under eaves. At night a
// flake is seen only near a lamp, most of all when the lamp stands behind it.
export function snowfall(drops, un) {
  const mesh = new T.Points(
    drops,
    new T.ShaderMaterial({
      uniforms: un,
      transparent: true,
      depthWrite: false,
      vertexShader: `${plateGLSL}${hoodGLSL}
    varying vec2 grain;
    varying float alpha;
    varying vec3 lit;
    uniform vec4 lampAt[${most}]; uniform vec3 lampHue[${most}]; uniform int lampCount,keyLamp;
    uniform float day,lampHour,litRooms;
    uniform vec2 res,drift,breeze;
    uniform float sea,time,flakes,driftSpeed;
    uniform sampler2D snowMap,cascades;
    uniform float hasCascade;
    void main(){
      float seed=fract(float(gl_VertexID)*.24443465+.28235);
      float group=fract(float(gl_VertexID)*.7282419+.5329);
      float heavy=fract(group*32.714);
      float terminal=mix(.69,1.26,heavy);
      float swirl=group*22.5+time*(1.1+seed*1.25);
      vec2 flutter=(.08+.22*group)*vec2(sin(swirl),.79*cos(swirl*.76));
      vec2 q=mod(position.xz*plateSpan.xy+drift+flutter+plateSpan.xy,2.*plateSpan.xy)-plateSpan.xy;
      float column=24.*fallHeight();
      float h=mod(position.y*fallHeight()-terminal*time+.062*sin(swirl*.59),column);
      float H=roofAt(snowMap,plateUV(vec2(q.x,-q.y)));
      float stage=sea+(hasCascade>.5?texture2D(cascades,nodeUV(q)).r:0.);
      float clearance=sea+h-max(stage,H);
      vec4 v=modelViewMatrix*vec4(q.x,sea+h,q.y,1.);
      gl_Position=projectionMatrix*v;
      float metre=res.y*projectionMatrix[1][1]*.5/max(1.,-v.z);
      float disk=metre*(.009+.026*heavy*heavy)+.6;
      vec2 speed=(mat3(viewMatrix)*vec3(breeze.x*driftSpeed,-terminal,breeze.y*driftSpeed)).xy;
      float shutter=.013*metre*length(speed);
      float size=clamp(disk+shutter,1.64,14.);
      gl_PointSize=size;
      grain=normalize(speed+vec2(.0001))*min(2.5,size/disk);
      float edge=plateMargin(q);
      alpha=smoothstep(-.01,.14,clearance)*smoothstep(0.,2.,edge)*
            smoothstep(0.,3.5,column-h)*smoothstep(seed-.08,seed+.06,flakes)*
            (.36+.46*heavy)*clamp(disk*.68,.48,1.);
      lit=mix(vec3(.318,.425,.61),vec3(.959,.983,1.08),day);
      float dusk=litRooms*(1.-smoothstep(.55,.98,lampHour));
      if(lampCount>0&&dusk>0.){
        vec3 flake=vec3(q.x,sea+h,q.y),eye=normalize(flake-cameraPosition),glow=vec3(0.);
        for(int i=0;i<lampCount;i++){
          vec3 way=lampAt[i].xyz-flake;
          float far=dot(way,way),reach=lampAt[i].w*lampAt[i].w;
          if(far>reach)continue;
          float fade=1.-far/reach,ahead=max(0.,dot(eye,way*inversesqrt(far+1e-4)));
          if(i==keyLamp)fade*=sqrt(hooded(way.y*inversesqrt(far+1e-4)));
          glow+=lampHue[i]*(fade*fade/(far+.35)*(.32+1.3*ahead*ahead*ahead*ahead));
        }
        glow*=dusk;
        // In the dark what is left is the blue of the sky, and very little of it.
        lit=mix(lit,vec3(.05,.085,.17)+.9*day,dusk)+1.5*glow;
        alpha*=mix(1.,clamp(.1+.5*day+2.2*max(glow.r,glow.b),0.,1.),dusk);
      }
    }`,
      fragmentShader: `
    varying vec2 grain;
    varying float alpha;
    varying vec3 lit;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      vec2 shape=vec2(dot(p,vec2(grain.x,-grain.y))/length(grain),dot(p,grain.yx));
      float coverage=1.-smoothstep(.05,.94,dot(shape,shape));
      if(alpha*coverage<.009)discard;
      gl_FragColor=vec4(lit,alpha*coverage);
      #include <colorspace_fragment>
    }`,
    }),
  );
  mesh.layers.set(1);
  mesh.frustumCulled = false;
  return mesh;
}
