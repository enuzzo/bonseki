// The small train that crosses the open stretch of a line: streets/shuttle.mjs says
// where it is, this draws it. It moves over a picture of the village that stays
// as it was, so a passing train costs three cars and a shadow, not a new scene.
import * as T from "three";
import { course, headAt, carsAt, stock } from "../streets/shuttle.mjs";
import { sizeOf } from "../streets/railway.mjs";

// The locomotive, the coaches and the driving trailer, which faces backwards. A
// line chooses between the two noses they were built with.
const made = (nose) => ["loco_" + "ab"[nose], "coach_a", "pilot_" + "ab"[nose]];
// How high their roofs stand over the foot of the ballast, for the shadow.
const roof = 4.6;

// What the train takes from the picture under it: the sun, where its boxes stand
// in the way, and a little of the sky close beside them.
const shade = `
uniform sampler2D zbuf,opaque; uniform mat4 clipToGround; uniform vec2 res;
uniform vec3 sun,body; uniform float sunny; uniform vec4 cars[${stock.cars}]; uniform vec2 turns[${stock.cars}];
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  float d=texture2D(zbuf,uv).r;
  if(d>.999999) discard;
  vec4 h=clipToGround*vec4(vec3(uv,d)*2.-1.,1.);
  vec3 site=h.xyz/h.w;
  float dark=0.,near=0.;
  for(int i=0;i<${stock.cars};i++){
    vec3 p=site-cars[i].xyz; vec2 t=turns[i];
    // Into the numbers of the car: across it, up, along it.
    p.xz=vec2(p.x*t.y-p.z*t.x,p.x*t.x+p.z*t.y);
    vec3 w=vec3(sun.x*t.y-sun.z*t.x,sun.y,sun.x*t.x+sun.z*t.y);
    w+=step(abs(w),vec3(1e-4))*1e-4;
    vec3 a=(vec3(-body.x,.16*body.y,-body.z)-p)/w,b=(body-p)/w,lo=min(a,b),hi=max(a,b);
    float enter=max(max(lo.x,lo.y),max(lo.z,0.)),leave=min(hi.x,min(hi.y,hi.z));
    dark=max(dark,smoothstep(0.,.3+.12*enter,leave-enter));
    vec2 q=max(abs(p.xz)-body.xz,0.);
    near=max(near,exp(-3.2*length(q))*(1.-smoothstep(.1,.45,abs(p.y)/body.y)));
  }
  if(dark+near<.004) discard;
  // The cached picture says how much of each pixel was sunlight.
  float code=255.*texture2D(opaque,uv).a,share=sunny;
  if(code>194.&&code<254.) share=clamp((code-197.)/54.,0.,1.);
  gl_FragColor=vec4((1.-vec3(.995,.967,.901)*share*dark)*(1.-.6*near),1.);
}`;

export function littleTrain(scene, un, kitOf, repaint) {
  const still = matchMedia("(prefers-reduced-motion: reduce)"),
    box = new T.BoxGeometry(1, 1, 1),
    up = new T.Vector3(0, 1, 0),
    o = new T.Object3D();
  let line = null,
    key = "",
    size = 1,
    clock = 0,
    nose = 0,
    meshes = [];
  const shadow = new T.Mesh(
    box,
    new T.ShaderMaterial({
      uniforms: {
        zbuf: un.zbuf,
        opaque: un.opaque,
        clipToGround: un.clipToGround,
        res: un.res,
        sun: un.sun,
        sunny: { value: 0 },
        body: { value: new T.Vector3() },
        cars: {
          value: Array.from({ length: stock.cars }, () => new T.Vector4()),
        },
        turns: {
          value: Array.from({ length: stock.cars }, () => new T.Vector2()),
        },
      },
      vertexShader:
        "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: shade,
      side: T.BackSide,
      depthTest: false,
      depthWrite: false,
      transparent: false,
      blending: T.CustomBlending,
      blendSrc: T.ZeroFactor,
      blendDst: T.SrcColorFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
    }),
  );
  shadow.layers.set(1);
  shadow.renderOrder = -900;
  shadow.visible = false;
  scene.add(shadow);

  function build(kit) {
    for (const m of meshes) (scene.remove(m), m.dispose());
    meshes = made(nose).map((name, i) => {
      const m = new T.InstancedMesh(
        kit.forms[name],
        kit.m,
        i === 1 ? stock.cars - 2 : 1,
      );
      for (let k = 0; k < m.count; k++) m.setColorAt(k, new T.Color(1, 1, 1));
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.raycast = () => {};
      // Drawn in every frame over the cached village, and in the water's mirror.
      m.layers.set(1);
      m.layers.enable(2);
      scene.add(m);
      return m;
    });
    place();
  }

  function place(seen = true) {
    const [head] = headAt(line, still.matches ? 0 : clock),
      tail = head - line.train,
      out = seen && head > line.open[0] && tail < line.open[1];
    for (const m of meshes) m.visible = out;
    shadow.visible = out && meshes.length > 0;
    if (!out || !meshes.length) return;
    const { cars, turns, body, sunny, sun } = shadow.material.uniforms,
      list = carsAt(line, head, size),
      box3 = new T.Box3(),
      point = new T.Vector3();
    body.value.set(stock.wide * size, roof * size, (stock.long / 2) * size);
    list.forEach(([x, y, z, yaw], i) => {
      const last = i === list.length - 1;
      o.position.set(x, y, z);
      o.quaternion.setFromAxisAngle(up, yaw + (last ? Math.PI : 0));
      o.scale.setScalar(size);
      o.updateMatrix();
      meshes[last ? 2 : i ? 1 : 0].setMatrixAt(
        last || !i ? 0 : i - 1,
        o.matrix,
      );
      cars.value[i].set(x, y, z, yaw);
      turns.value[i].set(Math.sin(yaw), Math.cos(yaw));
      box3.expandByPoint(point.set(x, y, z));
    });
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    // As far as the shadow may fall, down to the water under the arches.
    const drop = (roof * size + 14) / Math.max(0.25, sun.value.y);
    box3.expandByScalar((stock.long / 2 + 1) * size);
    box3.expandByPoint(point.copy(box3.min).addScaledVector(sun.value, -drop));
    box3.expandByPoint(point.copy(box3.max).addScaledVector(sun.value, -drop));
    box3.getCenter(shadow.position);
    box3.getSize(shadow.scale);
    sunny.value =
      0.7 *
      un.day.value *
      (1 - 0.78 * un.cloud.value) *
      Math.min(1, un.beam.value);
  }

  return {
    set(railway) {
      const now = railway?.through ? JSON.stringify(railway) : "";
      if (now === key) return;
      key = now;
      line = now ? course(railway) : null;
      if (!line) {
        for (const m of meshes) (scene.remove(m), m.dispose());
        meshes = [];
        shadow.visible = false;
        return;
      }
      size = sizeOf(railway);
      nose = railway.nose ?? 0;
      kitOf("train")
        .then((kit) => {
          if (!line) return;
          build(kit);
          repaint();
        })
        .catch(() => {});
    },
    // Seconds since the last frame, and whether the objects are being shown.
    advance(dt, seen) {
      if (!line || !meshes.length) return;
      clock += dt;
      place(seen);
    },
    // For a photograph taken at a given second.
    at(t) {
      clock = t;
      if (line) place();
    },
  };
}
