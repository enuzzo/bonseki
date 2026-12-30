// Independent image-space check. No access to flow, height textures or simulation clock.
// Compare green-channel patches between rendered frames in a fixed, dry-weather view.
import { withChrome } from "../support/browser-test.mjs";
import { PerspectiveCamera, Vector3 } from "three";
import assert from "node:assert/strict";
import { elevation } from "../../src/land/bathymetry.mjs";
const scene = {
  seed: 1,
  type: 4,
  bed: 4,
  depth: 9.5,
  relief: 4,
  islands: 2,
  current: 1.25,
  level: 0.3,
  tide: 3,
  tilt: 0,
  boatMode: 0,
  hour: 14,
  weather: 0,
  cloud: 10,
  clarity: 42,
};
const camera = new PerspectiveCamera(
  (360 / Math.PI) * Math.atan(38.8 / Math.hypot(64, 100.3, 144)),
  1.6,
  1,
  520,
);
camera.position.set(64, 97, -144);
camera.lookAt(0, -3.3, 0);
camera.updateMatrixWorld();
const project = (x, z) => {
  const v = new Vector3(x, scene.level, z).project(camera);
  return [(v.x + 1) * 640, (v.y + 1) * 400];
};
const bands = [[], []];
for (let z = -12; z <= -6; z += 0.4) {
  const wet = [];
  for (let x = -15; x <= 18; x += 0.2)
    if (elevation(scene, x, z) < scene.level) wet.push(x);
  for (const x of wet) {
    const fromEdge = Math.min(x - wet[0], wet.at(-1) - x);
    const band = fromEdge > 0.75 && fromEdge < 1.6 ? 0 : fromEdge > 4 ? 1 : -1;
    if (band < 0) continue;
    const [u, v] = project(x, z),
      [r, s] = project(x, z - 1);
    bands[band].push([u, v, r - u, s - v]);
  }
}
await withChrome(async (b) => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const baseline = await p.evaluate(async () => {
    const times = [];
    const screen = document.createElement("canvas");
    screen.width = 1280;
    screen.height = 800;
    document.body.appendChild(screen);
    const ctx = screen.getContext("2d");
    while (!times.length || times.at(-1) - times[0] < 4000) {
      const t = await new Promise((resolve) => requestAnimationFrame(resolve));
      ctx.fillStyle = times.length % 2 ? "#888" : "#878787";
      ctx.fillRect(0, 0, 1280, 800);
      times.push(t);
    }
    return ((times.length - 1) * 1000) / (times.at(-1) - times[0]);
  });
  console.log("Controllo 2D 1280×800", baseline.toFixed(2));
  await p.addInitScript((s) => {
    localStorage["isola.lab1"] = JSON.stringify(s);
  }, scene);
  await p.goto("http://127.0.0.1:5186/?acqua");
  await p.waitForFunction(
    () => document.querySelector("canvas")?.dataset.flow === "ready",
    null,
    { timeout: 90000 },
  );
  await p.waitForTimeout(1450);
  const result = await p.evaluate(async (groups) => {
    const canvas = document.querySelector("canvas"),
      gl = canvas.getContext("webgl2");
    const W = 480,
      H = 280,
      x0 = 400,
      y0 = 200;
    const a = new Uint8Array(W * H * 4),
      b = new Uint8Array(a.length);
    const errors = groups.map(() => new Float64Array(46));
    const at = (data, x, y) => {
      const u = x - x0 - 0.5,
        v = y - y0 - 0.5,
        i = (Math.floor(v) * W + Math.floor(u)) * 4 + 1;
      const s = u % 1,
        t = v % 1,
        j = i + W * 4;
      return (
        (1 - t) * ((1 - s) * data[i] + s * data[i + 4]) +
        t * ((1 - s) * data[j] + s * data[j + 4])
      );
    };
    const grab = (target, min) =>
      new Promise((resolve) => {
        function capture(t) {
          if (t < min) return requestAnimationFrame(capture);
          gl.readPixels(x0, y0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, target);
          resolve(t);
        }
        requestAnimationFrame(capture);
      });
    let count = 0;
    for (let i = 0; i < 32; i++) {
      const t = await grab(a, 0),
        dt = ((await grab(b, t + 145)) - t) / 1000;
      if (dt > 0.29) continue;
      count++;
      groups.forEach((g, k) => {
        for (const [x, y, dx, dy] of g) {
          for (let index = 0; index < 46; index++) {
            const dz = (index - 10) * 0.1 * dt;
            // Shift both frames symmetrically to avoid a blur bias toward zero.
            const d =
              at(a, x - dx * dz * 0.5, y - dy * dz * 0.5) -
              at(b, x + dx * dz * 0.5, y + dy * dz * 0.5);
            errors[k][index] += Math.min(625, d * d);
          }
        }
      });
    }
    return errors.map((e, i) => ({
      pairs: count,
      points: groups[i].length,
      shift: (e.indexOf(Math.min(...e)) - 10) / 10,
      improvement: 1 - Math.min(...e) / e[10],
    }));
  }, bands);
  console.table(result);
  assert.ok(
    result[0].pairs >= 8 && result.every((v) => Number.isFinite(v.improvement)),
  );
  assert.ok(
    result[1].shift > result[0].shift && result[1].shift > 0,
    "Il centro deve scorrere più velocemente delle sponde",
  );
});
