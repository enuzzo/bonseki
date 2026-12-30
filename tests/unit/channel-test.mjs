import { elevation } from "../../src/land/bathymetry.mjs";
import { current } from "../../src/water/current.mjs";
import assert from "node:assert/strict";
export const scene = {
  seed: 1,
  depth: 9.5,
  relief: 4,
  islands: 2,
  bed: 4,
  type: 4,
  level: 0.3,
  current: 1.25,
};
function measure(s) {
  const bed = Float32Array.from(
    { length: 161 ** 2 },
    (_, i) =>
      elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32) -
      s.level,
  );
  const { result, minQ, maxQ } = current(bed);
  const rows = [9.2, -9.2, -24].map((z) => {
    const start = Math.round((z + 32) * 2.5) * 161;
    let area = 0,
      depth = 0,
      q = 0;
    for (let i = start; i < start + 161; i++) {
      const h = Math.max(0, -bed[i]);
      area += h * 0.4;
      depth = Math.max(h, depth);
      q -= result[i * 4 + 1] * h * 0.4 * s.current;
    }
    return { z, area, depth, q, speed: q / area };
  });
  console.table(rows);
  console.log(minQ, maxQ);
  return { rows, result, bed };
}
measure({ ...scene, type: 0 });
const { rows, result } = measure(scene);
assert.ok(
  rows[1].depth > 9.5 &&
    rows[1].speed > 1.5 * rows[0].speed &&
    rows[1].speed > 1.5 * rows[2].speed,
);
assert.ok(
  Math.max(...rows.map((r) => r.q)) / Math.min(...rows.map((r) => r.q)) < 1.01,
);
import { hullMotion } from "../../src/boat/response.mjs";
import { riverSurface } from "../../src/water/river.mjs";
const water = riverSurface(result),
  motion = hullMotion();
const trace = [[], [], []];
for (let step = 0; step < 900; step++) {
  water.advance((step * scene.current) / 60);
  motion(water, 1, 1 / 60, -3, 9, -0.22).forEach((value, i) =>
    trace[i].push(i ? (Math.atan(0.15 * value) * 180) / Math.PI : 0.15 * value),
  );
}
trace.forEach((v, i) => {
  const span = Math.max(...v) - Math.min(...v);
  console.log(["heave", "pitch", "roll"][i], span);
  assert.ok(span > (i ? 0.1 : 0.035) && span < (i ? 30 : 1));
});
// Estimate motion from successive height maps alone. For each cross-channel
// strip, find the downstream shift with minimum squared prediction error.
for (const z of [-9.2, 9.2, -24]) {
  const strips = [[], []];
  const row = 161 * Math.round(80 + z * 2.5);
  for (let i = row - 4 * 161; i < row + 5 * 161; i++) {
    const d = result[i * 4 + 2];
    if (d > 0.7 && d < 1.6) strips[0].push(i);
    if (d > 4) strips[1].push(i);
  }
  const errors = strips.map(() => Array(31).fill(0));
  for (let sample = 0; sample < 60; sample++) {
    const t = sample * 0.51;
    water.advance(t);
    const from = strips.map((ids) =>
      ids.map((i) =>
        water.height((i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
      ),
    );
    water.advance(t + 0.16 * scene.current);
    strips.forEach((ids, j) =>
      ids.forEach((i, k) => {
        for (let step = 0; step <= 30; step++) {
          const y = water.height(
            (i % 161) * 0.4 - 32,
            Math.floor(i / 161) * 0.4 - 32 - step * 0.016,
          );
          errors[j][step] += (from[j][k] - y) ** 2;
        }
      }),
    );
  }
  const [edge, core] = errors.map((e) => e.indexOf(Math.min(...e)) / 10);
  console.log({ z, edge, core });
  assert.ok(strips.every((a) => a.length) && core > edge * 1.6 && core > 0.4);
}

// Changing stage changes the wetted section, not the datum of a deposit.
const stages = [
  [-0.8, 0.45],
  [0, 1.25],
  [1.2, 2.4],
].map(([level, current]) => measure({ ...scene, level, current }).rows);
for (const section of stages) {
  const q = section.map((r) => r.q);
  assert.ok(Math.max(...q) / Math.min(...q) < 1.01 && Math.min(...q) > 0);
  assert.ok(
    section[1].speed > section[0].speed && section[1].speed > section[2].speed,
  );
}
for (let i = 1; i < stages.length; i++) {
  const prev = stages[i - 1][1],
    now = stages[i][1];
  assert.ok(now.area > prev.area && now.q > prev.q);
}

// Same edited-bed layout as the shore worker, including flats. Flooding
// must not overwrite the single-datum input used by the current solver.
import { drainage } from "../../src/water/hydro.mjs";
const terrain = Float32Array.from(
  { length: 161 ** 2 },
  (_, i) =>
    elevation(scene, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32) -
    scene.level,
);
const original = terrain.slice();
const sources = [];
for (let i = 0; i < terrain.length; i += 17)
  if (terrain[i] > 0) sources.push([i, 0.125]);
assert(sources.length > 0);
const started = performance.now();
const basin = drainage(terrain, sources);
console.log(
  "Bacini 161 × 161",
  sources.length,
  "sorgenti",
  (performance.now() - started).toFixed(2),
  "ms",
);
assert.deepEqual(terrain, original);
assert.equal(basin.outflow, sources.length / 8);
const accounted = new Float64Array(terrain.length);
for (const [i, q] of sources) accounted[i] += q;
for (let i = 0; i < terrain.length; i++) {
  const j = basin.downstream[i];
  assert(basin.level[i] >= terrain[i]);
  if (j === -1) {
    assert(
      basin.salt[i] ||
        i < 161 ||
        i >= 160 * 161 ||
        i % 161 === 0 ||
        i % 161 === 160,
    );
    continue;
  }
  assert.equal(
    Math.abs((i % 161) - (j % 161)) +
      Math.abs(Math.floor(i / 161) - Math.floor(j / 161)),
    1,
  );
  assert(basin.level[i] >= basin.level[j]);
  accounted[j] += basin.discharge[i];
}
assert.deepEqual(basin.discharge, accounted);
