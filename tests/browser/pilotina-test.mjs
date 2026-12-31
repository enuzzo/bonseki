import assert from "node:assert/strict";
import { gpuProbe } from "../support/gpu-probe.mjs";
import { inspectSet } from "../support/inspect-set.mjs";

// A separate implementation that follows every internal reflection, instead
// of the closed form used on screen. Check real compiled code in WebGL.
const tests = await gpuProbe(
  'export * as three from "three";export {thinGlass} from "/src/boat/marine.js";export {hull} from "/src/boat/hull.mjs";',
  async () => {
    const { three: T, thinGlass, hull } = await import("/measure.js");
    const r = new T.WebGLRenderer(),
      rt = new T.WebGLRenderTarget(1, 1, {
        depthBuffer: false,
        type: T.FloatType,
      });
    const eye = new T.Camera(),
      u = { point: { value: new T.Vector2() } };
    const g = new T.PlaneGeometry(2, 2);
    const p = new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:
        thinGlass +
        " uniform vec2 point; void main(){gl_FragColor=marineGlass(point.x,point.y);}",
    });
    const [body, glass] = hull(),
      triangles = glass.attributes.position.count / 3;
    const point = new T.Vector3(),
      normal = new T.Vector3();
    let negative = 0;
    for (let i = 0; i < triangles; i++) {
      point.set(0, 0, 0);
      for (let j = 0; j < 3; j++)
        point.addScaledVector(
          normal.fromBufferAttribute(glass.attributes.position, 3 * i + j),
          1 / 3,
        );
      point.sub(new T.Vector3(0.2, 1.56, 0));
      if (
        point.dot(normal.fromBufferAttribute(glass.attributes.normal, 3 * i)) <=
        0
      )
        negative++;
    }
    const rows = [],
      pixel = new Float32Array(4),
      mesh = new T.Mesh(g, p);
    mesh.frustumCulled = false;
    try {
      r.setRenderTarget(rt);
      for (const i of [
        0, 5, 21, 34, 48, 55.5, 62, 70, 75, 82, 86, 88, 89.8, 90,
      ]) {
        const cosine = Math.cos((i * Math.PI) / 180);
        for (const stain of [0.018, 0.11, 0.375, 0.63, 1.34]) {
          u.point.value.set(cosine, stain);
          r.render(mesh, eye);
          r.readRenderTargetPixels(rt, 0, 0, 1, 1, pixel);
          rows.push([cosine, stain, ...pixel]);
        }
      }
      return {
        rows,
        negative,
        triangles,
        opaque: body.attributes.position.count / 3,
        err: r.getContext().getError(),
      };
    } finally {
      rt.dispose();
      p.dispose();
      g.dispose();
      body.dispose();
      glass.dispose();
      r.dispose();
    }
  },
);
assert.equal(tests.err, 0);
assert.equal(tests.negative, 0);
assert(tests.triangles >= 18);
let maxError = 0;
for (const [c, stain, r, t, a, ct] of tests.rows) {
  const n = 1.514,
    d = Math.sqrt(1 - (1 - c * c) / (n * n)),
    pass = Math.exp(-stain / d);
  let R = 0,
    T = 0,
    A = 0;
  for (const amp of [(c - n * d) / (c + n * d), (d - n * c) / (d + n * c)]) {
    const f = amp * amp;
    R += 0.5 * f;
    let power = 0.5 * (1 - f);
    for (let i = 0; i < 1800 && power > 1e-12; i++) {
      A += power * (1 - pass);
      power *= pass;
      if (i % 2) R += power * (1 - f);
      else T += power * (1 - f);
      power *= f;
    }
  }
  maxError = Math.max(
    maxError,
    Math.abs(r - R),
    Math.abs(t - T),
    Math.abs(a - A),
    Math.abs(ct - d),
    Math.abs(1 - r - t - a),
  );
}
console.log(
  "Pilotina · facce",
  tests.opaque,
  tests.triangles,
  "raggi",
  tests.rows.length,
  "errore",
  maxError,
);
assert(maxError < 0.000005);
const controls = ["Vetro fumé", "Luce in cabina"];
const entry = (p) => p.locator('footer button[title="Barca"]');
const cabin = {
  eye: [6.3, 4.35, -37.4],
  target: [0.75, 1.04, -19],
  pin: [0.32, 1.23, -19.58],
};
await inspectSet(
  {
    place: "corallo",
    patch: { tide: 1, hour: 11 },
    pose: cabin,
    areas: {
      glass: [465, 283, 88, 42],
      chair: [537, 287, 40, 39],
      hull: [359, 416, 84, 21],
      mast: [350, 203, 97, 32],
      floor: [377, 490, 93, 26],
    },
  },
  async ({ p, slider, sample, ready }) => {
    const base = await sample();
    await entry(p).click();
    const pane = slider(controls[0]);
    assert.equal(await pane.inputValue(), "34");
    await pane.press("End");
    const smoked = await sample();
    await pane.press("Home");
    const clear = await sample();
    await pane.fill("34");
    const restored = await sample();
    console.table({ base, clear, smoked, restored });
    assert(clear.chair > smoked.chair + 3);
    for (const zone of ["hull", "mast", "floor"])
      assert(Math.abs(clear[zone] - smoked[zone]) < 0.7);
    assert(Math.abs(base.chair - restored.chair) < 0.6);
    await pane.fill("72");
    await slider(controls[1]).fill("44");
    await p.waitForFunction(
      () => JSON.parse(localStorage["isola.lab1"]).cabinLight === 44,
    );
    await p.reload();
    await ready();
    await p.setViewportSize({ width: 375, height: 720 });
    await entry(p).tap();
    for (const [k, name] of controls.entries()) {
      const knob = slider(name);
      assert.equal(
        await knob.getAttribute("aria-valuetext"),
        ["72%", "44%"][k],
      );
      await knob.scrollIntoViewIfNeeded();
      const rect = await knob.boundingBox();
      assert(
        rect.x >= 0 &&
          rect.y >= 0 &&
          rect.x + rect.width <= 375 &&
          rect.y + rect.height <= 720,
      );
      await knob.tap({
        position: { x: rect.width * 0.19, y: rect.height * 0.5 },
      });
      assert(+(await knob.inputValue()) < 28);
    }
  },
);
await inspectSet(
  {
    place: "corallo",
    patch: { tide: 2, hour: 21.33 },
    pose: {
      eye: [-5.3, 5.49, -36.95],
      target: [0.75, 1.04, -19],
      pin: [0.35, 1.28, -19.58],
    },
    areas: {
      cabin: [450, 318, 119, 42],
      water: [448, 484, 153, 69],
      light: [361, 249, 21, 31],
      beach: [226, 186, 159, 61],
    },
  },
  async ({ p, slider, sample }) => {
    await entry(p).click();
    const knob = slider(controls[1]);
    await knob.press("Home");
    const dark = await sample();
    await knob.fill("50");
    const half = await sample();
    await knob.press("End");
    const lit = await sample();
    console.table({ dark, half, lit });
    for (const zone of ["water", "cabin"])
      assert(dark[zone] + 2 < half[zone] && half[zone] + 1 < lit[zone]);
    assert.equal(dark.gen, lit.gen);
    for (const area of ["light", "beach"])
      // Beyond the reach of the lamp only the light meter answers.
      assert(Math.abs(dark[area] - lit[area]) < 2);
  },
);
console.log(
  "Pilotina · trasmissione, luce notturna, acqua, comandi, persistenza, tocco e tastiera.",
);
