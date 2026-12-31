// Gas flames over the stones of a fire table: four photographed tongues that
// blend into each other while the heat pulls them upwards. They turn to face the
// camera, add their light to what is behind them, and are drawn in every frame.
import * as T from "three";
import sheet from "./flames.webp";

let picture = null;
function photographs() {
  if (!picture) {
    picture = new T.TextureLoader().load(sheet);
    picture.colorSpace = T.SRGBColorSpace;
    picture.generateMipmaps = false;
    picture.minFilter = T.LinearFilter;
  }
  return picture;
}

// `x`, `y`, `z`: the middle of the burner; `long`: its length along x.
export function flames(un, { x, y, z, long }, count = 9) {
  const g = new T.InstancedBufferGeometry(),
    at = [],
    kind = [];
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0],
      3,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < count; i++) {
    const r = (k) => (Math.sin(127.1 * i + 311.7 * k) * 43758.5453) % 1,
      u = (i + 0.5 + 0.3 * r(1)) / count - 0.5;
    at.push(x + long * u, y, z + 0.05 * r(2));
    // Lower towards the ends of the burner.
    kind.push(0.5 + 0.5 * r(3), 0.44 * (1.05 - 1.3 * u * u) + 0.08 * r(4));
  }
  g.setAttribute("at", new T.InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute(
    "kind",
    new T.InstancedBufferAttribute(new Float32Array(kind), 2),
  );
  g.instanceCount = count;
  g.boundingSphere = new T.Sphere(new T.Vector3(x, y + 0.2, z), long);
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: {
        tongues: { value: photographs() },
        noiseMap: un.noiseMap,
        time: un.time,
        daylight: un.day,
      },
      transparent: true,
      depthWrite: false,
      // Light is added; the alpha of the picture is not ours to touch.
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      side: T.DoubleSide,
      vertexShader: `
attribute vec3 at; attribute vec2 kind;
varying vec2 q; varying float own;
void main(){
  q=vec2(position.x+.5,position.y);own=kind.x;
  vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-at;
  vec3 across=normalize(vec3(eye.z,0.,-eye.x)+vec3(1e-5,0.,0.));
  // Seen from above, the tongue leans away so that it keeps its height.
  vec3 up=normalize(vec3(0.,1.,0.)-.45*normalize(eye)*max(0.,normalize(eye).y));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(at+across*position.x*kind.y*.8+up*position.y*kind.y,1.);
}`,
      fragmentShader: `
uniform sampler2D tongues,noiseMap; uniform float time,daylight;
varying vec2 q; varying float own;
vec3 tongue(float n,vec2 p){
  p=clamp(p,vec2(.02,.0),vec2(.98,.995));
  return texture2D(tongues,vec2((mod(n,4.)+p.x)*.25,p.y)).rgb;
}
void main(){
  float beat=time*(1.5+.7*own)+own*37.;
  // The gas is torn more the higher it climbs.
  vec2 pull=texture2D(noiseMap,vec2(q.x*.21+own*3.7,q.y*.24-time*.34+own)).rg-.5;
  vec2 p=q+pull*vec2(.34,.22)*q.y;
  p.y*=1.+.22*sin(beat*2.3+own*9.)*sin(beat*1.1);
  float n=floor(beat),f=smoothstep(.25,1.,fract(beat));
  vec3 a=tongue(n+floor(own*4.),p),b=tongue(n+1.+floor(own*4.),vec2(1.-p.x,p.y));
  vec3 fire=mix(a,b,f)*smoothstep(1.,.86,p.y);
  gl_FragColor=vec4(fire*mix(1.5,2.4,daylight),1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  mesh.layers.set(1);
  mesh.renderOrder = 5;
  mesh.raycast = () => {};
  return mesh;
}
