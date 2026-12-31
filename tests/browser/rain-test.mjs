import assert from "node:assert/strict";
import { gpuProbe } from "../support/gpu-probe.mjs";
import { inspectSet } from "../support/inspect-set.mjs";
import { choose } from "./choice-test.mjs";

// A half-roof, a perfectly level slab of water raised 18.75 cm, and
// 1.35 m/s of current. Test behaviour from a readback, not telemetry.
const measures = await gpuProbe(
  'export * as three from "three";export {precipitation, rainPower} from "/src/weather/rainfall.js";export {plateUniforms} from "/src/land/plate.mjs";',
  async () => {
    const {
      three: T,
      precipitation,
      rainPower,
      plateUniforms,
    } = await import("/measure.js");
    const r = new T.WebGLRenderer({ alpha: true });
    const scene = new T.Scene();
    const makeTex = (fn, n = 2) => {
      const a = new Float32Array(n * n * 4);
      for (let i = 0; i < a.length; i += 4) a.set(fn((i >> 2) % n), i);
      const t = new T.DataTexture(a, n, n, T.RGBAFormat, T.FloatType);
      t.needsUpdate = true;
      return t;
    };
    const waves = makeTex(() => [0, 0.1875, 0, 1], 161);
    const u = Object.fromEntries(
      Object.entries({
        sea: 0,
        snowMap: makeTex((i) => [(56 - (i ? -2 : 4)) / 96, 0, 0, 0]),
        river: 1,
        flow: makeTex(() => [0, 1.35, 0, 0]),
        speed: 1,
        shore: makeTex(() => [-2, 0, 0, 0]),
        flowPhase: 0,
        windSpeed: 0,
        breeze: new T.Vector2(0, 1),
        vortices: 0,
        vessel: new T.Vector4(),
        drive: new T.Vector3(-1, 0, 0),
        rain: 1,
        rainMap: null,
        spillMap: makeTex(() => [0, 0, 0, 0]),
        litRooms: 1,
        lanterns: 1,
        sun: new T.Vector3(0, 1, 0),
        res: new T.Vector2(448, 320),
        day: 1,
        beam: 1,
        cloud: 1,
      }).map(([k, value]) => [k, { value }]),
    );
    Object.assign(u, plateUniforms());
    const out = {};
    const effect = precipitation(scene, u);
    effect.draw(r, false, 1 / 60, {}, waves);
    out.lazy = scene.children.length === 0 && !u.rainMap.value;
    const run = (dt = 1 / 60, shutter = 1) =>
      effect.draw(r, true, dt, { shutter }, waves);
    run();
    const particles = scene.children[0];
    const uniform = particles.material.uniforms;
    const current = () => {
      const target = uniform.stateMap.value.renderTarget;
      const data = new Float32Array(target.width * target.height * 4);
      r.readRenderTargetPixels(target, 0, 0, target.width, target.height, data);
      return data;
    };
    const a = current();
    run();
    const b = current();
    let onRoof = 0,
      wet = 0,
      falling = 0,
      leak = 0,
      distance = 0,
      advected = 0,
      bad = 0;
    for (let i = 0; i < b.length; i += 4) {
      const [x, y, z, stage] = b.subarray(i, i + 4);
      if (!Number.isFinite(x + y + z + stage)) bad++;
      const level = x < 0 ? 4 : 0.1875;
      if (stage < 0) {
        if (y < level - 1e-5) leak++;
        if (a[i + 3] < 0) {
          falling++;
          const D = uniform.seedMap.value.image.data[i + 2];
          distance = Math.max(
            distance,
            Math.abs((a[i + 1] - y) * 60 - (9.65 - 10.3 * Math.exp(-0.6 * D))),
          );
        }
      } else {
        if (stage >= 2) onRoof++;
        else wet++;
        if (stage >= 2 !== x < 0 || Math.abs(level - y) > 0.00001) leak++;
        if (stage < 1 && a[i + 3] >= 0) {
          advected++;
          distance = Math.max(distance, Math.abs((z - a[i + 2]) * 60 - 1.35));
        }
      }
    }
    const field = u.rainMap.value.renderTarget;
    const map = new Uint8Array(field.width * 32 * 4);
    r.readRenderTargetPixels(field, 0, field.height / 2, field.width, 32, map);
    let sheltered = 0,
      open = 0;
    for (let i = 0; i < map.length; i += 4) {
      const x = ((i / 4) % field.width) / field.width;
      const slope =
        Math.abs(map[i] - map[i + 2]) + Math.abs(map[i + 1] - map[i + 3]);
      if (slope < 2) continue;
      if (x < 0.47) sheltered++;
      if (x > 0.53) open++;
    }
    Object.assign(out, {
      onRoof,
      wet,
      falling,
      leak,
      distance,
      advected,
      bad,
      sheltered,
      open,
    });
    // Isolate streaks against black. A winding error used to cull every drop.
    r.setSize(448, 320);
    const cam = new T.PerspectiveCamera(26, 448 / 320, 1, 90);
    cam.layers.set(1);
    cam.position.set(13, 5, -25);
    cam.lookAt(12, 5, 0);
    const capture = (shutter) => {
      run(0, shutter);
      r.render(scene, cam);
      const gl = r.getContext();
      const bytes = new Uint8Array(448 * 320 * 4);
      gl.readPixels(0, 0, 448, 320, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      let lit = 0,
        energy = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        if (bytes[i] > 2) lit++;
        energy += bytes[i];
      }
      return { lit, energy };
    };
    out.fast = capture(0);
    out.slow = capture(2);
    u.rain.value = rainPower({ weather: 2, rainfall: 13 });
    out.light = capture(2);
    effect.draw(r, false, 1 / 60, {}, waves);
    out.hidden = !particles.visible;
    out.error = r.getContext().getError();
    r.dispose();
    return out;
  },
);
console.log(measures);
const {
  onRoof,
  wet,
  falling,
  leak,
  bad,
  distance,
  advected,
  sheltered,
  open,
  fast,
  slow,
  light,
} = measures;
assert(measures.lazy && measures.hidden);
assert.equal(measures.error, 0);
assert(onRoof > 3000 && wet > 3000 && falling > 30000 && advected > 3000);
assert.equal(leak + bad + sheltered, 0);
assert(open > 100);
assert(distance < 0.0002);
assert(
  fast.lit > 80 && slow.lit > fast.lit * 1.35 && light.lit < slow.lit * 0.34,
);

await inspectSet(
  {
    patch: { weather: 2, tide: 0, hour: 11, wind: 2, cloud: 75 },
    pose: {
      eye: [9.42, 11.02, -40.32],
      target: [-4.1, 0.23, -13.6],
      pin: [-5.65, 0.18, -13.4],
    },
    areas: { pond: [620, 439, 220, 110], house: [90, 80, 150, 82] },
  },
  async ({ p, slider, sample, ready }) => {
    const panel = p.locator("aside button").nth(2);
    await panel.click();
    const knob = slider("Intensità pioggia");
    const pick = p.getByRole("combobox", { name: "Scatto", exact: true });
    assert.equal(await knob.inputValue(), "64");
    await choose(p, "Scatto", "Lento");
    await knob.press("Home");
    assert.equal(await pick.count(), 0);
    await p.evaluate(() => window.advance(6));
    const pixels = () =>
      p.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const gl = document.querySelector("canvas").getContext("webgl2");
        const texels = new Uint8Array(220 * 110 * 4);
        gl.readPixels(
          620,
          684 - 549,
          220,
          110,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          texels,
        );
        return Array.from({ length: 220 * 110 }, (_, i) => texels[i * 4 + 1]);
      });
    const dry = await sample();
    const dryPond = await pixels();
    await knob.press("End");
    await p.evaluate(() => window.advance(12));
    const wet = await sample();
    assert.equal(dry.gen, wet.gen);
    assert(Math.abs(dry.house - wet.house) > 0.65);
    const wetPond = await pixels();
    const delta = wetPond
      .map((x, i) => Math.abs(x - dryPond[i]))
      .sort((a, b) => a - b);
    console.table({ dry, wet });
    const p95 = delta[Math.floor(delta.length * 0.95)];
    console.log("Differenza sullo stagno al 95° percentile", p95);
    assert(p95 > 4);
    await choose(p, "Meteo", "Neve");
    assert.equal(await knob.count(), 0);
    await choose(p, "Meteo", "Temporale");
    await choose(p, "Scatto", "Rapido");
    await knob.fill("72");
    await p.waitForFunction(() => {
      const state = JSON.parse(localStorage["isola.lab1"]);
      return state.rainfall === 72 && state.shutter === 0;
    });
    await p.reload();
    await ready();
    await p.setViewportSize({ width: 375, height: 720 });
    await panel.tap();
    assert.equal(await knob.getAttribute("aria-valuetext"), "72%");
    await knob.scrollIntoViewIfNeeded();
    const box = await knob.boundingBox();
    assert(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= 375 &&
        box.y + box.height <= 720,
    );
    await knob.tap({ position: { x: box.width * 0.18, y: box.height * 0.5 } });
    assert(+(await knob.inputValue()) < 28);
    await pick.tap();
    await p.getByRole("option", { name: "Naturale", exact: true }).tap();
    console.log(
      "Pioggia · impatto, trasporto, riparo, scatto, intensità, ripristino, tastiera e tocco.",
    );
  },
);
