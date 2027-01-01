// A bench for smoke: every number of smoke.mjs under a slider, three lights, and
// something of the right size under the plume. Only the development server opens
// it, at /src/air/bench.html; the recipe it writes is pasted into the code.
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { airborne } from "./plumes.js";
import { PLUMES, RANGES, RECIPES, smoke } from "./smoke.mjs";

const names = {
  broth: "Pentolone",
  bowl: "Ciotola",
  coffee: "Caffè",
  roast: "Brace",
  manhole: "Tombino",
  chimney: "Comignolo",
  hearth: "Stufa a legna",
};
const words = {
  amount: "Quantità",
  density: "Densità",
  clear: "Trasparenza",
  mouth: "Bocca (m)",
  height: "Altezza (m)",
  spread: "Apertura",
  throw: "Proiezione (m)",
  towards: "Direzione (°)",
  sway: "Quanto lo piega il vento",
  pace: "Velocità",
  gap: "Vuoto sopra la bocca",
  soot: "Fuliggine",
  shelter: "Al coperto",
  wind: "Vento",
};
const lights = {
  studio: "Controluce",
  night: "Notte",
  day: "Giorno",
};

const canvas = document.querySelector("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.autoClear = false;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(32, 1, 0.02, 200),
  controls = new OrbitControls(camera, canvas),
  target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
target.depthTexture = new T.DepthTexture(4, 4);
const un = {};
for (const [k, value] of Object.entries({
  sun: new T.Vector3(0.5, 0.6, -0.6).normalize(),
  light: new T.Color(),
  sky: new T.Color(),
  breeze: new T.Vector2(1, 0.2).normalize(),
  time: 0,
  windSpeed: 2,
  day: 0,
  lampHour: 0,
  litRooms: 1,
  lanterns: 1,
  beam: 1,
  inspect: 0,
  zbuf: target.depthTexture,
  clipToGround: new T.Matrix4(),
  res: new T.Vector2(),
}))
  un[k] = { value };

const key = new T.DirectionalLight(0xffffff, 0),
  sky = new T.HemisphereLight(0xffffff, 0x555555, 0);
scene.add(key, sky);
const paint = (color, rough = 0.8, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness: rough, metalness });
const floor = new T.Mesh(new T.CircleGeometry(40, 64), paint(0x3a3a3c));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const thing = new T.Group(),
  bulbs = new T.Group(),
  air = new T.Group();
scene.add(thing, bulbs, air);
const rise = airborne(air, un);

let recipe = "broth",
  light = "studio",
  row = {},
  still = null;
const state = { wind: 2 };

// What smokes, as large as its mouth: a pot, a hole in the road, a chimney.
function build() {
  thing.clear();
  const m = row.mouth,
    kind =
      recipe === "manhole"
        ? "hole"
        : /chimney|hearth/.test(recipe)
          ? "stack"
          : "pot";
  let top;
  if (kind === "hole") {
    const ring = new T.Mesh(
      new T.TorusGeometry(m * 0.55, m * 0.06, 12, 64),
      paint(0x2a2b2d, 0.5, 0.6),
    );
    ring.rotation.x = Math.PI / 2;
    thing.add(ring);
    top = 0.01;
  } else if (kind === "stack") {
    top = m * 4;
    const body = new T.Mesh(
      new T.BoxGeometry(m * 1.7, top, m * 1.7),
      paint(0x7c4433),
    );
    body.position.y = top / 2 - m * 0.1;
    thing.add(body);
  } else {
    top = m * 0.95;
    const wall = new T.Mesh(
      new T.CylinderGeometry(m * 0.58, m * 0.55, top, 64, 1, true),
      new T.MeshStandardMaterial({
        color: 0xb9bcc0,
        roughness: 0.5,
        metalness: 0.25,
        side: T.DoubleSide,
      }),
    );
    wall.position.y = top / 2;
    const soup = new T.Mesh(
      new T.CircleGeometry(m * 0.56, 48),
      paint(0x5a3616, 0.3),
    );
    soup.rotation.x = -Math.PI / 2;
    soup.position.y = top * 0.86;
    thing.add(wall, soup);
    top *= 0.88;
  }
  return top;
}

function illuminate(top) {
  const day = light === "day",
    h = row.height,
    far = 0.75 * h;
  bulbs.clear();
  un.day.value = un.lampHour.value = day ? 1 : 0;
  un.light.value.set(day ? 0xfff0d8 : 0x000000);
  un.sky.value.set(day ? 0xa9c4de : 0x000000);
  key.intensity = day ? 3 : 0;
  key.position.copy(un.sun.value).multiplyScalar(20);
  sky.intensity = day ? 1.3 : 0.03;
  scene.background = new T.Color(
    day ? 0x7f9bb5 : light === "studio" ? 0x020203 : 0x0b0d14,
  );
  const lamps =
    light === "studio"
      ? [[-far, 0.6 * h, -far * 1.2, 0xfff2e2, 3.4]]
      : light === "night"
        ? [
            [far, 0.8 * h, -far * 0.7, 0xffa04a, 2.2],
            [-far * 1.1, 0.5 * h, far * 0.2, 0xff3fae, 0.9],
            [0, 1.3 * h, -far, 0x49b8ff, 0.5],
          ]
        : [];
  const size = h * h + 0.32;
  return lamps.map(([x, y, z, hue, power]) => {
    const c = new T.Color(hue),
      p = new T.PointLight(hue, power * size * 2, 0);
    p.position.set(x, top + y, z);
    bulbs.add(p);
    if (light === "night") {
      const ball = new T.Mesh(
        new T.SphereGeometry(h * 0.045, 24, 16),
        new T.MeshBasicMaterial({ color: c }),
      );
      ball.position.copy(p.position);
      bulbs.add(ball);
    }
    const k = power * size;
    return [x, top + y, z, c.r * k, c.g * k, c.b * k, 1 / (36 * size)];
  });
}

function refresh(frame = false) {
  const top = build(),
    obj = new T.Object3D();
  obj.userData = {
    steam: [[0, top, 0, smoke(recipe, row)]],
    fixtures: illuminate(top),
  };
  rise(new Map([["bench", obj]]));
  un.windSpeed.value = state.wind;
  if (frame) {
    const h = row.height;
    controls.target.set(0, top + 0.42 * h, 0);
    camera.position.set(0.3 * h, top + 0.62 * h, 2.5 * h);
  }
  const base = smoke(recipe),
    changed = Object.entries(smoke(recipe, row)).filter(
      ([k, v]) => base[k] !== v,
    );
  document.querySelector("#text").textContent =
    `g.smoke(x, y, z, "${recipe}"` +
    (changed.length
      ? `, { ${changed.map(([k, v]) => `${k}: ${+(+v).toFixed(3)}`).join(", ")} }`
      : "") +
    ")";
}

function panel() {
  const box = document.querySelector("#sliders");
  box.replaceChildren();
  const add = (k, least, most, from, title) => {
    const label = document.createElement("label"),
      head = document.createElement("span"),
      out = document.createElement("output"),
      input = document.createElement("input");
    // Heights and mouths go from a cup to a power station: even steps in scale.
    const scale = k === "height" || k === "mouth",
      to = (v) => (scale ? Math.log(v) : v),
      back = (v) => (scale ? Math.exp(v) : v);
    Object.assign(input, {
      type: "range",
      min: to(least),
      max: to(most),
      step: "any",
      value: to(from[k]),
      name: k,
    });
    label.title = title;
    const say = () =>
      (out.textContent = (+from[k]).toFixed(k === "towards" ? 0 : 2));
    say();
    input.addEventListener("input", () => {
      from[k] = back(+input.value);
      say();
      refresh();
    });
    head.append(words[k], out);
    label.append(head, input);
    box.append(label);
  };
  for (const [k, [least, most, , title]] of Object.entries(RANGES))
    add(k, least, most, row, title);
  add("wind", 0, 14, state, "metres a second");
}

function choices(id, list, now, pick) {
  const box = document.querySelector(id);
  box.replaceChildren(
    ...Object.entries(list).map(([k, text]) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.setAttribute("aria-pressed", k === now);
      b.onclick = () => {
        for (const o of box.children) o.setAttribute("aria-pressed", o === b);
        pick(k);
      };
      return b;
    }),
  );
}
function take(name) {
  recipe = name;
  const { plume, ...numbers } = smoke(name);
  if (!PLUMES[plume]) throw new Error(plume);
  row = numbers;
  panel();
  refresh(true);
}
choices(
  "#recipes",
  Object.fromEntries(Object.keys(RECIPES).map((k) => [k, names[k] ?? k])),
  recipe,
  take,
);
choices("#lights", lights, light, (k) => {
  light = k;
  refresh();
});
document.querySelector("#copy").onclick = async (e) => {
  await navigator.clipboard.writeText(
    document.querySelector("#text").textContent,
  );
  e.target.textContent = "Copiata";
  setTimeout(() => (e.target.textContent = "Copia la ricetta"), 1400);
};

// The solid scene, then what is in the air over it, as the engine does.
const copy = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { shot: { value: target.texture } },
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:
      "uniform sampler2D shot;varying vec2 q;void main(){vec3 c=texture2D(shot,q).rgb;gl_FragColor=vec4(1.-exp(-c),1.);\n#include <colorspace_fragment>\n}",
  }),
);
copy.frustumCulled = false;
const sheet = new T.Scene();
sheet.add(copy);
function frame(ms) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    size = renderer.getDrawingBufferSize(new T.Vector2());
  const ratio = renderer.getPixelRatio();
  if (size.x !== Math.floor(w * ratio) || size.y !== Math.floor(h * ratio)) {
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x, size.y);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  un.res.value.copy(size);
  un.time.value = still ?? ms / 1000;
  controls.update();
  camera.updateMatrixWorld();
  un.clipToGround.value.multiplyMatrices(
    camera.matrixWorld,
    camera.projectionMatrixInverse,
  );
  camera.layers.set(0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(sheet, camera);
  camera.layers.set(1);
  const sky = scene.background;
  scene.background = null;
  renderer.render(scene, camera);
  scene.background = sky;
  requestAnimationFrame(frame);
}
take(recipe);
requestAnimationFrame(frame);

// For the camera that photographs the bench.
window.bench = {
  take,
  light(k) {
    light = k;
    refresh();
  },
  set(more) {
    Object.assign(row, more);
    refresh(true);
  },
  hold: (t) => (still = t),
};
