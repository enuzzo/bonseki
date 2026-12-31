import { plateGLSL } from "../land/plate.mjs";
import * as T from "three";
import { throughWater } from "../water/refraction.mjs";

// A low, tapered and flexible stalk. It shares the refracted tank and its
// depth with the swimmers. Do not bend the rhizome with the waves.
const stem = `${plateGLSL}
  uniform float sea,time,river,speed;
  uniform sampler2D waves;
  attribute vec4 siteP;
  attribute vec3 rootP;
  varying float lit;
  void main(){
    float t=position.y+.5;
    float depth=sea-rootP.z;
    vec3 surface=texture2D(waves,nodeUV(siteP.xy)).xyz;
    vec2 shift=vec2(.11*sin(siteP.w+time*.6),.07*cos(2.37*siteP.w+time*.33));
    shift.y+=river*.17*speed;
    vec3 transformed=vec3(position.x,mix(rootP.z-.057,sea+surface.y,t),position.z);
    transformed.xz+=mix(rootP.xy,siteP.xy+surface.xz,t*(1.7-.7*t))+
        (shift+surface.xz)*sin(t*3.141593)*min(.85,depth);
    lit=(.83-.29*normal.x+.12*normal.z)*(.67+.33*t)*(.93+.07*cos(13.*siteP.w));
    #include <project_vertex>
  }
`;
const stick = `
  uniform sampler2D zbuf;
  uniform vec2 res;
  uniform float day;
  varying float lit;
  void main(){
    if(texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z)discard;
    gl_FragColor=vec4(vec3(.108,.131,.039)*lit*(.08+.96*day),.73);
  }
`;
const foot = `${plateGLSL}
  uniform sampler2D shore;
  uniform float sea,day,cloud,beam;
  uniform vec3 sun;
  attribute vec4 siteP,tintP;
  varying vec2 q;
  varying float shade;
  void main(){
    float h=max(.04,sea-tintP.w);
    vec2 p=siteP.xy-sun.xz*h*.68;
    float spread=1.04+.56*h;
    p+=position.xy*siteP.z*spread;
    float bed=texture2D(shore,nodeUV(p)).r+sea;
    vec3 transformed=vec3(p.x,bed+.018,p.y);
    shade=.306*day*min(1.,beam)*(1.-cloud)*exp(-.51*h);
    q=position.xy;
    #include <project_vertex>
  }
`;
const cast = `
  uniform vec2 res;
  uniform sampler2D zbuf;
  varying vec2 q;
  varying float shade;
  void main(){
     float value=shade*(1.-smoothstep(.21,1.,dot(q,q)));
     if(value<.006||texture2D(zbuf,gl_FragCoord.xy/res).r<gl_FragCoord.z-.00004)discard;
     gl_FragColor=vec4(0.,0.,0.,value);
  }
`;
export function submergedPart(un, attributes, flower) {
  const root = new T.Group();
  function batch(g, vertexShader, fragmentShader) {
    const geometry = new T.InstancedBufferGeometry().copy(g);
    for (const [name, attr] of Object.entries(attributes))
      geometry.setAttribute(name, attr);
    geometry.instanceCount = 0;
    const material = new T.ShaderMaterial({
      uniforms: un,
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
    });
    throughWater(material, un);
    const item = new T.Mesh(geometry, material);
    item.frustumCulled = false;
    item.layers.set(1);
    root.add(item);
    return item;
  }
  batch(
    new T.CylinderGeometry(flower ? 0.009 : 0.006, 0.009, 1, 5, 6, true),
    stem,
    stick,
  );
  if (!flower)
    batch(new T.PlaneGeometry(2, 2, 2, 2), foot, cast).renderOrder = -3;
  return root;
}
