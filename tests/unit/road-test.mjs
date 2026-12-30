import { wakeMap } from "../../src/water/eddy.mjs";
import { shoalTops } from "../../src/water/soundings.mjs";
import assert from "node:assert/strict";
import { connections, grade } from "../../src/streets/crossing.mjs";
import {
  roadDefaults,
  strokePoints,
  pathAt,
  roadArea,
  chain,
  catchEnd,
} from "../../src/streets/ways.mjs";
import { home } from "../../src/streets/lot.mjs";
import { forra } from "../../src/places/forra.mjs";
import { cascadeField } from "../../src/water/cascades.mjs";
import { meshHeight } from "../../src/render/ground-ray.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
const flat = () => 1.32;
const hollow = (x, z) => Math.min(1.34, 0.073 * (x * x + z * z) - 2);
const points = [
  [-18, 1],
  [-12.2, 0],
  [0, 0],
  [16, 0],
  [20.7, -1.7],
];
const s = { seed: 31, level: 0, paths: [{ ...roadDefaults, id: 1, points }] };
const sketch = s.paths[0];
assert.deepEqual(
  strokePoints(
    [
      [3, 1],
      [3, 1],
      [3, 1],
    ],
    1.5,
  ),
  [[3, 1]],
);
assert.deepEqual(
  strokePoints(
    Array.from({ length: 501 }, (_, i) => [-25 + i * 0.1, Math.sin(i) * 0.02]),
  ),
  [
    [-25, 0],
    [25, -0.009],
  ],
);
assert.equal(grade(sketch, flat, 0).bridges.length, 0);
assert.equal(grade(sketch, hollow, 0).bridges.length, 1);
assert.equal(grade(sketch, hollow, -2.5).bridges.length, 0);
// A narrow watercourse against a stone bank used to put the ends of the
// bridge below the adjacent paving. Check both landings on either bank.
{
  const path = {
    ...roadDefaults,
    points: [
      [-7, 0],
      [7, 0],
    ],
    bridge: 1,
    paving: 4,
    width: 2.35,
  };
  const bank = (x) =>
    Math.min(1.02, Math.max(-1.15, 2.38 * (Math.abs(x) - 2.04)));
  const { q, bridges } = grade(path, bank, 0);
  assert.equal(bridges.length, 1);
  const [[a, b]] = bridges;
  assert(q[a].floor > 1 && q[b].floor > 1);
  assert(q[a + 3].lifted && q[b - 3].lifted);
  assert(Math.abs(q[a].y - q[a - 1].floor) < 0.06);
  assert(Math.abs(q[b].y - q[b + 1].floor) < 0.06);
}
const eroded = (x, z) => Math.min(hollow(x - 8, z), hollow(x + 8, z));
assert.equal(grade(sketch, eroded, 0).bridges.length, 2);
assert.deepEqual(
  catchEnd([0, -3.96], {
    houses: [home({ id: 1, d: 6.5, angle: 180 }, 0, 0)],
  }).map((n) => +n.toFixed(2)),
  [0, -3.82],
);
assert.equal(catchEnd([0, 0.27], s)[1], 0);

let seed = 72,
  tris = 0,
  samples = 0,
  grid = 0;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (let i = 0; i < 24; i++) {
  const way = {
    id: 1,
    width: 0.85 + rand() * 2.7,
    paving: i % 3,
    bridge: Math.floor(i / 3) % 3,
    rail: i % 2,
    rise: rand() * 100,
    points: Array.from({ length: 7 }, (_, k) => [
      -32 + 10.66 * k,
      4 * Math.sin(k * 1.72 + i * 0.5),
    ]),
  };
  const bed = (x, z) => 0.16 * z + 1.22 * Math.sin(0.28 * x + 0.57) - 0.42;
  const state = { ...s, paths: [way] };
  const sites = roadArea(state.paths);
  const contacts = [];
  const saved = connections(state, bed, (...v) => contacts.push(v), 51);
  const replay = [];
  const next = connections(state, bed, (...v) => replay.push(v), 51, saved);
  assert(next.cached && next.mask === null && !next.mesh);
  // Order-independent contacts use multiplicative opacity. Compare all
  // footprints even if the second run reuses the crossing mesh.
  assert.deepEqual(replay.sort(), contacts.sort());
  const { mesh } = saved;
  assert(mesh.vertices.every(Number.isFinite));
  assert(mesh.indices.every((n) => n < mesh.vertices.length / 13));
  for (let j = 0; j < mesh.vertices.length; j += 13) {
    assert(Math.abs(mesh.vertices[j]) <= 32.003);
    assert(Math.abs(mesh.vertices[j + 2]) <= 32.003);
  }
  tris += mesh.indices.length / 3;
  const q = grade(way, bed, state.level).q;
  for (const p of q) {
    assert(sites(p.x, p.z));
    const u = Math.floor((p.x + 32) * 16),
      v = Math.floor((p.z + 32) * 16);
    assert(saved.mask[u + v * 1024] > 223);
    if (p.lifted) assert(p.y >= p.hi + 0.04);
    samples++;
  }
  for (let j = 0; j < 500; j++) {
    const x = 64 * rand() - 32,
      z = 64 * rand() - 32;
    const r = 1.2 * rand();
    assert.equal(sites(x, z, r), !!pathAt([way], [x, z], r));
    grid++;
  }
}
console.log(
  "Sentieri ·",
  samples,
  "sezioni,",
  grid,
  "distanze,",
  tris,
  "triangoli. Letto asciutto, uno e due rami, posa e cache OK.",
);

const elevated = connections(
  { ...s, paths: [{ ...sketch, bridge: 2 }] },
  hollow,
  () => {},
);
assert(elevated.piers.length > 3);
const refuge = shoalTops([], [], elevated.piers);
const uv = new Float32Array(161 * 161 * 4),
  field = uv.slice();
for (let i = 0; i < uv.length; i += 4) {
  uv[i + 1] = 1;
  uv[i + 3] = 1;
}
for (const [x, z] of elevated.piers)
  assert.equal(
    refuge[Math.round((32 + x) * 2.5) + 161 * Math.round((32 + z) * 2.5)],
    64,
  );
const currents = wakeMap(
  field,
  uv,
  elevated.piers.map(([x, z, d, h]) => [x, z, Math.max(d, 0.405), h]),
);
assert(currents.active === elevated.piers.length && currents.altered > 50);
console.log("Pali bagnati", currents.active, "nodi deviati", currents.altered);

// A raised surface meeting the ground is just the dry apron. Check a
// narrow tributary under one side of the deck at a nonzero water datum.
const traverse = {
  ...sketch,
  points: [
    [-7, 0],
    [7, 0],
  ],
};
const dryBank = () => 3.7;
assert.equal(grade(traverse, dryBank, 2, [], () => 1.7).bridges.length, 0);
const sideFlow = (x, z) => (Math.abs(x) < 0.4 && z > 0.38 ? 3 : 0);
const sideways = grade(traverse, dryBank, 2, [], sideFlow);
assert.equal(sideways.bridges.length, 1);
for (const p of sideways.q)
  if (sideFlow(p.x, 0.5)) assert(p.lifted && p.y >= 5.59);

// Replay La forra's terrace strokes. Before applying the local stage
// both walks were dry in the planner, submerged in the renderer.
const gorge = forra.state;
const heights = Float32Array.from({ length: 161 ** 2 }, (_, i) => {
  const x = (i % 161) * 0.4 - 32,
    z = Math.floor(i / 161) * 0.4 - 32;
  let h = Math.fround(elevation(gorge, Math.fround(x), Math.fround(z)));
  for (const [a, b, r, , tool, power, soft, alt] of gorge.marks) {
    if (tool !== 4) continue;
    const t = Math.max(
      0,
      Math.min(1, (1 - Math.hypot(x - a, z - b) / r) / soft),
    );
    h = Math.fround(h + (alt - h) * power * t * t * (3 - 2 * t));
  }
  return h;
});
const bed = meshHeight((i) => heights[i]);
const { map } = cascadeField(
  heights.map((y) => y - gorge.level),
  gorge.springs,
);
const stage = meshHeight((i) => map[i * 4]);
for (const [start, end, z] of [
  [-10, -1, 7.4],
  [-5, 4, -5.3],
]) {
  const path = {
    ...roadDefaults,
    id: 1,
    paving: 2,
    points: [
      [start, z],
      [end, z],
    ],
  };
  const { q, bridges } = grade(path, bed, gorge.level, [], stage);
  assert.equal(bridges.length, 1);
  let covered = 0,
    least = Infinity;
  for (const p of q) {
    // Include the outer lip of each board on the steep bank and sample
    // the moving water across its width more finely than the planner.
    if (p.lifted)
      for (let i = -32; i <= 32; i++) {
        const w = ((path.width / 2 + 0.013) * i) / 32;
        const x = p.x + w * p.dz,
          z = p.z - w * p.dx;
        const ground = bed(x, z),
          water = gorge.level + stage(x, z);
        assert(p.y >= ground + 0.04);
        if (water > ground + 0.001) assert(p.y >= water + 0.59);
      }
    const y = gorge.level + stage(p.x, p.z);
    if (y <= p.floor + 0.001) continue;
    assert(p.lifted);
    least = Math.min(least, p.y - y);
    covered++;
  }
  assert(covered > q.length / 2 && least >= 0.59);
  const state = { ...gorge, paths: [path] };
  const saved = connections(state, bed, () => {}, 1, null, stage);
  assert(saved.spans === 1 && saved.piers.length > 0);
  for (const [x, z] of saved.piers)
    assert(bed(x, z) < gorge.level + stage(x, z) - 0.045);
  assert(connections(state, bed, () => {}, 1, saved, stage).cached);
  const dry = connections({ ...state, springs: [] }, bed, () => {}, 1, saved);
  assert(!dry.cached && dry.spans === 0 && !dry.piers.length);
  console.log(
    "Passerella",
    z,
    "m · sezioni bagnate",
    covered,
    "franco minimo",
    least.toFixed(3),
  );
}
