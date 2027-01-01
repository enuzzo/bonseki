// The small train that crosses the open stretch of a line: streets/shuttle.mjs says
// where it is, this draws it. It moves over a picture of the village that stays
// as it was, so a passing train costs three cars and a shadow, not a new scene.
import * as T from "three";
import { course, headAt, carsAt, stock } from "../streets/shuttle.mjs";
import { sizeOf } from "../streets/railway.mjs";

// A real car without its middle: what lies between the two cuts goes, and the
// ends meet. Triangles that cross a cut are cut with it.
const CUT = [-5.6, 5.2];
// What the cars are painted: the body, and its lower band with the doors. A line
// chooses with `coat`.
const coats = [
  [
    [150, 16, 9],
    [226, 196, 138],
  ],
  [
    [8, 74, 82],
    [226, 196, 138],
  ],
  [
    [12, 62, 30],
    [226, 196, 138],
  ],
  [
    [222, 128, 14],
    [232, 214, 176],
  ],
];
// The colours they were made with, which of the two covers each, and where it
// ends. Shade is baked into them, so a colour is known by its proportions.
const parts = [
  [[17, 23, 33], 0],
  [[14, 17, 22], 0],
  [[87, 99, 108], 1],
  [[115, 124, 125], 1, 3],
  [[255, 133, 3], 1],
].map(([made, part, top = 9]) => ({
  made,
  full: Math.max(...made),
  part,
  top,
}));

function shorten(from) {
  const names = ["position", "normal", "uv", "color"],
    source = names.map((n) => from.getAttribute(n)),
    index = from.index.array,
    out = names.map(() => []),
    p = source[0],
    [a, b] = CUT,
    half = (b - a) / 2,
    middle = (a + b) / 2,
    read = (i) =>
      source.map((s) =>
        Array.from({ length: s.itemSize }, (_, k) => s.getComponent(i, k)),
      ),
    mix = (u, v, t) =>
      u.map((list, n) => list.map((x, k) => x + (v[n][k] - x) * t));
  const emit = (v, shift) =>
    v.forEach((list, n) => {
      const q = list.slice();
      if (!n) q[2] += shift;
      out[n].push(...q);
    });
  const keep = (polygon, side, at, shift) => {
    const list = [];
    for (let i = 0; i < polygon.length; i++) {
      const u = polygon[i],
        v = polygon[(i + 1) % polygon.length],
        du = side * (u[0][2] - at),
        dv = side * (v[0][2] - at);
      if (du >= 0) list.push(u);
      if (du >= 0 !== dv >= 0) list.push(mix(u, v, du / (du - dv)));
    }
    for (let i = 2; i < list.length; i++)
      for (const v of [list[0], list[i - 1], list[i]]) emit(v, shift);
  };
  for (let i = 0; i < index.length; i += 3) {
    const t = [0, 1, 2].map((k) => index[i + k]),
      z = t.map((v) => p.getZ(v));
    if (Math.min(...z) >= a && Math.max(...z) <= b) continue;
    // The model has a cross of hair-thin slivers on its flank: no such thing here.
    const corner = t.map((v) => new T.Vector3().fromBufferAttribute(p, v)),
      longest = Math.max(
        ...[0, 1, 2].map((k) => corner[k].distanceTo(corner[(k + 1) % 3])),
      );
    if (
      longest > 0.8 &&
      (2 * new T.Triangle(...corner).getArea()) / longest < 0.012 &&
      Math.round(255 * source[3].getX(t[0])) === 17
    )
      continue;
    const polygon = t.map(read);
    keep(polygon, -1, a, half - middle);
    keep(polygon, 1, b, -half - middle);
  }
  const g = new T.BufferGeometry();
  names.forEach((n, i) =>
    g.setAttribute(n, new T.Float32BufferAttribute(out[i], source[i].itemSize)),
  );
  return g;
}

function paint(g, coat = 0) {
  const c = g.getAttribute("color"),
    p = g.getAttribute("position"),
    wear = coats[coat] ?? coats[0];
  for (let i = 0; i < c.count; i++) {
    const was = [0, 1, 2].map((k) => 255 * c.getComponent(i, k)),
      most = Math.max(...was);
    if (most < 7) continue;
    for (const { made, full, part, top } of parts) {
      const k = most / full;
      if (k > 1.02 || p.getY(i) > top) continue;
      if (made.some((v, n) => Math.abs(v * k - was[n]) > 0.6 + 0.02 * most))
        continue;
      c.setXYZ(i, ...wear[part].map((v) => (v * k) / 255));
      break;
    }
  }
  return g;
}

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
    forms = [],
    coat = 0,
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
    for (const g of forms) g.dispose();
    forms = ["car_end", "car_mid"].map((n) =>
      paint(shorten(kit.forms[n]), coat),
    );
    for (const m of meshes) (scene.remove(m), m.dispose());
    meshes = forms.map((g, i) => {
      const m = new T.InstancedMesh(g, kit.m, i ? stock.cars - 2 : 2);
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
    body.value.set(stock.wide * size, 4.1 * size, (stock.long / 2) * size);
    list.forEach(([x, y, z, yaw], i) => {
      const last = i === list.length - 1,
        end = !i || last;
      o.position.set(x, y, z);
      o.quaternion.setFromAxisAngle(up, yaw + (last ? Math.PI : 0));
      o.scale.setScalar(size);
      o.updateMatrix();
      meshes[end ? 0 : 1].setMatrixAt(end ? (last ? 1 : 0) : i - 1, o.matrix);
      cars.value[i].set(x, y, z, yaw);
      turns.value[i].set(Math.sin(yaw), Math.cos(yaw));
      box3.expandByPoint(point.set(x, y, z));
    });
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    // As far as the shadow may fall, down to the water under the arches.
    const drop = (4.1 * size + 14) / Math.max(0.25, sun.value.y);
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
      coat = railway.coat ?? 0;
      kitOf("railway")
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
