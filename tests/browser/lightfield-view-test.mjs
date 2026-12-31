import assert from "node:assert/strict";
import { gpuProbe } from "../support/gpu-probe.mjs";
import { waterIndex } from "../../src/water/refraction.mjs";
import {
  span,
  planes,
  limit,
  projectionGain,
} from "../../src/render/lightfield.mjs";
import { inspectSet } from "../support/inspect-set.mjs";
import { choose } from "./choice-test.mjs";
import { studio } from "../support/inquadrature.mjs";

// A known refracting grating on an otherwise flat surface. The fixture
// casts a shadow over half the pool. Read the actual additive target.
const gain = projectionGain(0.18, true);
const data = await gpuProbe(
  'export * as three from "three";export {projectLight} from "/src/render/lightfield.js";export {plateUniforms} from "/src/land/plate.mjs";',
  async ({ gain, limit }) => {
    const {
      three: T,
      projectLight,
      plateUniforms,
    } = await import("/measure.js");
    const r = new T.WebGLRenderer({ alpha: true });
    const side = 128;
    const slopes = new Float32Array(side * side * 4);
    const tex = new T.DataTexture(
      slopes,
      side,
      side,
      T.RGBAFormat,
      T.FloatType,
    );
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    const depth = new T.DepthTexture(24, 24, T.UnsignedIntType);
    depth.compareFunction = T.LessEqualCompare;
    const roof = new T.WebGLRenderTarget(24, 24, { depthTexture: depth });
    const half = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader:
          "void main(){gl_FragDepth=gl_FragCoord.x<12.?.23:.77;gl_FragColor=vec4(0.);}",
      }),
    );
    half.frustumCulled = false;
    r.setRenderTarget(roof);
    r.render(half, new T.Camera());
    r.setRenderTarget(null);
    const matrix = new T.Matrix4().set(
      1 / 64,
      0,
      0,
      0.5,
      0,
      0,
      1 / 64,
      0.5,
      0,
      0,
      0,
      0.5,
      0,
      0,
      0,
      1,
    );
    const u = Object.fromEntries(
      Object.entries({
        sun: new T.Vector3(0, 1, 0),
        solarDepth: depth,
        crownDepth: depth,
        crownMatrix: new T.Matrix4(),
        canopyPower: 0,
        lake: 1,
        amp: 0.18,
        river: 0,
        sea: 0,
        s2: tex,
      }).map(([k, value]) => [k, { value }]),
    );
    Object.assign(u, plateUniforms());
    const render = projectLight(u, { shadow: { matrix } });
    function shot(strength, phase = 0) {
      for (let i = 0; i < side * side; i++) {
        const a = (((i % side) + 0.5) * Math.PI * 8) / side;
        slopes[i * 4] = (Math.sin(a + phase) * strength) / gain;
      }
      tex.needsUpdate = true;
      const map = render(r).renderTarget;
      const w = map.width,
        h = map.height;
      const pixels = new Uint8Array(w * h * 4);
      r.readRenderTargetPixels(map, 0, 0, w, h, pixels);
      const slice = (x) =>
        [0, 1, 2, 3].map((d) => pixels[(x + w * (h >> 1)) * 4 + d]);
      let bad = 0;
      const energy = [0, 0];
      for (let i = 0; i < w * h; i++) {
        if (pixels[i * 4 + 3] !== (i % w < w >> 1 ? 0 : 255)) bad++;
        for (let band = 0; band <= 1; band++)
          energy[band] += pixels[i * 4 + band];
      }
      const norm = limit / (255 * w * h);
      return {
        dark: slice(0),
        bright: slice(w / 8),
        end: slice(w - 1),
        bad,
        energy: energy.map((y) => y * norm),
        error: r.getContext().getError(),
        restored: r.getRenderTarget() === null,
      };
    }
    const flat = shot(0);
    const curved = shot(0.16),
      shifted = shot(0.16, Math.PI);
    u.river.value = 1;
    const river = shot(0.16);
    u.river.value = 0;
    const again = shot(0.16);
    r.dispose();
    return { flat, curved, shifted, river, again };
  },
  { gain, limit },
);
for (const k of Object.keys(data)) {
  const s = data[k];
  assert.equal(s.error, 0);
  assert(s.restored);
  assert.equal(s.bad, 0);
  assert.deepEqual(
    s.dark,
    s.end.map((v, i) => (i === 3 ? 0 : v)),
  );
  for (const x of s.energy)
    assert(Math.abs(x - (k === "river" ? 0 : 1)) < 0.035);
}
assert.deepEqual(data.curved, data.again);
assert.equal(data.flat.dark[0], Math.round(255 / limit));
for (let band = 0; band <= 1; band++) {
  // At zero slope Snell's differential is (1 - 1/n). No transverse
  // focusing for this one-dimensional wave.
  const j = (((1 - 1 / waterIndex) * 0.16 * 8 * Math.PI) / span) * planes[band];
  for (const [site, expected] of [
    ["dark", 1 / (1 + j)],
    ["bright", 1 / (1 - j)],
  ]) {
    const value = (data.curved[site][band] * limit) / 255;
    assert(
      Math.abs(value - expected) < 0.04,
      [band, site, value, expected].join(" "),
    );
  }
  assert.equal(data.shifted.dark[band], data.curved.bright[band]);
}
console.log(
  "Sole sul fondo · lente cilindrica, ritardo di mezza onda, bordo, ombra, flusso e ritorno",
  data.curved,
);

// RMS difference of consecutive raw RGB plates. Bright and dark portions of
// each caustic nearly cancel in a whole-window luminance measurement.
await inspectSet(
  {
    pose: studio("riva"),
    patch: { tilt: 0, fish: 0, leafFall: 0, sway: 0 },
    areas: {
      porch: [520, 43, 265, 151, "diff"],
      pool: [778, 491, 264, 139, "diff"],
    },
  },
  async ({ p, sample, slider, ready }) => {
    const read = {};
    const panel = () => p.locator("aside button").nth(2).tap();
    const power = slider("Luce sul fondo");
    await panel();
    assert.equal(await power.inputValue(), "75");
    read.start = await sample();
    await power.press("Home");
    read.off = await sample();
    await power.press("End");
    read.on = await sample();
    read.still = await sample();
    await p.evaluate(() => window.advance(10));
    read.flow = await sample();
    const direct = slider("Sole diretto");
    await direct.fill("0");
    await sample();
    await power.press("Home");
    read.flat = await sample();
    await direct.fill("82");
    await choose(p, "Meteo", "Pioggia");
    await slider("Intensità pioggia").fill("88");
    await p.evaluate(() => window.advance(6));
    await sample();
    await power.press("End");
    read.rain = await sample();
    await choose(p, "Meteo", "Sereno");
    await p.evaluate(() => window.advance(6));
    await sample();
    await power.press("Home");
    read.dry = await sample();
    console.table(read);
    for (const v of Object.values(read)) assert.equal(v.gen, read.start.gen);
    for (const k of ["off", "on", "flow", "dry"]) assert(read[k].pool > 1, k);
    for (const k of ["off", "on", "dry"]) assert(read[k].porch < 0.7, k);
    for (const k of ["still", "flat", "rain"]) assert(read[k].pool < 0.7, k);
    await power.fill("46");
    await p.waitForFunction(
      () => JSON.parse(localStorage["isola.lab1"]).caustics === 46,
    );
    // Sample the visibility channel at the water, not the bridge that
    // occludes it in the final photograph. The hook lives in this page only.
    await p.addInitScript(() => {
      const prototype = WebGL2RenderingContext.prototype;
      const draw = prototype.drawElementsInstanced;
      prototype.drawElementsInstanced = function (...args) {
        draw.apply(this, args);
        if (
          args[1] !== 144 * 144 * 6 ||
          args[4] !== 2 ||
          window.poolShadow !== undefined ||
          performance.now() < 1300
        )
          return;
        const w = 60,
          h = 42;
        const raw = new Uint8Array(w * h * 4);
        this.readPixels(114, 96, w, h, this.RGBA, this.UNSIGNED_BYTE, raw);
        let m = 0;
        for (let i = 3; i < raw.length; i += 4) m += 1 - raw[i] / 255;
        window.poolShadow = m / 36;
      };
    });
    await p.reload();
    await ready();
    await panel();
    assert.equal(await power.getAttribute("aria-valuetext"), "46%");
    const bridge = await p.evaluate(() => window.poolShadow);
    await p.evaluate(() => {
      const s = JSON.parse(localStorage["isola.lab1"]);
      s.paths = s.paths.filter((line) => line.id !== 1);
      localStorage["isola.lab1"] = JSON.stringify(s);
    });
    await p.reload();
    await ready();
    const open = await p.evaluate(() => window.poolShadow);
    console.log("Ombra sul lago in m² nello stesso rettangolo", {
      bridge,
      open,
    });
    assert(bridge - open > 4);
    await panel();
    await slider("Ora locale").fill("1");
    await sample();
    await power.press("Home");
    assert((await sample()).pool < 0.7);
    await slider("Ora locale").fill("9");
    await slider("Nuvolosità").press("End");
    await sample();
    await power.press("End");
    assert((await sample()).pool < 0.7);
  },
);
