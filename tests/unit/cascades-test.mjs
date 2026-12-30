import assert from "node:assert/strict";
import { cascadeField } from "../../src/water/cascades.mjs";
import { drainage } from "../../src/water/hydro.mjs";

const N = 161,
  at = (i, j) => j * N + i;
const springs = [
  [0, 16, 3200],
  [6, 6, 1450],
];
const field = new Float32Array(N * N).fill(10);
field.fill(-2, 0, 13 * N);
for (let z = 13; z <= 120; z++) {
  let h = (2 * (z - 12)) / 52,
    radius = 0;
  if (z > 64 && z < 90) {
    h = 0.25;
    radius = 5;
  } else if (z >= 90 && z < 100) h = 3 + 0.03 * (z - 90);
  else if (z === 100) h = 6;
  else if (z > 100 && z < 112) {
    h = 4.3;
    radius = 4;
  } else if (z >= 112) h = 6.2 + (z - 112) * 0.14;
  for (let dx = -radius; dx <= radius; dx++) field[at(80 + dx, z)] = h;
}
for (let x = 81; x <= 95; x++) field[at(x, 95)] = 3.15 + 0.1 * (x - 80);
field[at(59, 80)] = 0.5;
field[at(60, 80)] = 1;

const untouched = field.slice();
const { map, falls, outflow } = cascadeField(field, springs);
const height = (x, z) => map[at(x, z) * 4];
assert.deepEqual(field, untouched);
assert.equal(outflow, 4.65);
assert.equal(map.length, 4 * field.length);
assert(map.every(Number.isFinite));
assert.equal(height(59, 80), 0); // isolated hollow
assert.equal(height(80, 8), 0); // open sea
assert(height(80, 106) > 6 && height(80, 106) < 6.7);
assert(height(80, 80) > 2 && height(80, 80) < 2.7);
for (let x = 76; x <= 84; x++) assert.equal(height(x, 106), height(80, 106));
// The apron extends horizontally underneath the bank, without wetting it.
assert.equal(height(85, 106), height(84, 106));
assert(height(85, 106) < field[at(85, 106)]);
assert.equal(height(86, 106), 0);
assert.equal(falls.length, 2);
const [drop] = falls;
assert.equal(drop.q, 3.2);
assert.equal(drop.dx, 0);
assert.equal(drop.dz, -1);
assert(drop.width > 0 && drop.width < 0.8);
assert(drop.y - drop.footY > 2.6);
assert(map[4 * at(80, 99) + 3] > 0.85);
assert(map[4 * at(80, 97) + 3] < map[4 * at(80, 99) + 3]);
assert(map[4 * at(89, 95) + 1] < 0);
assert(map[4 * at(80, 42) + 2] < 0);
assert(map[4 * at(80, 42) + 3] > 0);
const lowerOnly = cascadeField(field, [springs[1]]);
assert.equal(lowerOnly.map[4 * at(80, 106)], 0);
assert.equal(lowerOnly.falls.length, 1);
assert(lowerOnly.map[4 * at(80, 64)] < height(80, 64));
// A tributary just below the lower sill can back up the flow. Raise the
// whole lake in that case, not only the line of cells bearing discharge.
const backed = cascadeField(field, [
  [0, 16, 10],
  [0, -7.2, 5000],
]);
const backwater = backed.map[at(80, 80) * 4];
assert(backwater > 2.3);
for (let x = 75; x <= 85; x++)
  assert.equal(backed.map[at(x, 80) * 4], backwater);
const opened = field.slice();
opened[at(80, 100)] = 5;
const reduced = cascadeField(opened, springs);
assert.equal(reduced.map[4 * at(80, 106)], height(80, 106) - 1);
assert.equal(reduced.map[4 * at(80, 80)], height(80, 80));
assert.equal(reduced.outflow, outflow);
assert(cascadeField(opened, []).map.every((v) => v === 0));
assert.throws(() => cascadeField(field, [[33, 0, 30]]), RangeError);
assert.throws(() => cascadeField(field, [[0, 0, -1]]), RangeError);
assert.throws(() => cascadeField(field.subarray(1), []), RangeError);
// Check the entire wetted centreline independently of the appearance.
const { discharge, downstream, salt } = drainage(field, [
  [at(80, 120), 3.2],
  [at(95, 95), 1.45],
]);
for (let i = 0; i < field.length; i++) {
  assert(map[4 * i] >= 0);
  assert(map[4 * i + 3] >= 0 && map[4 * i + 3] <= 1);
  if (salt[i]) assert.equal(map[4 * i], 0);
  if (!discharge[i] || salt[i]) continue;
  assert(map[4 * i] > field[i]);
  if (downstream[i] >= 0) assert(map[4 * i] >= map[4 * downstream[i]]);
}
console.log(
  "Due quote, soglia modificata, confluenza, velo continuo, schiuma e foce",
  outflow,
  "m³/s",
);

// The channel is cut once in the same ground, independent of flow.
const banks = new Float32Array(map.length);
assert.deepEqual(cascadeField(field, springs, banks), { map, falls, outflow });
const fixed = banks.slice();
assert(fixed.some((v) => v > 0) && fixed.every(Number.isFinite));
for (const [a, b] of [
  [10, 10],
  [500, 4000],
  [5000, 350],
  [3200, 1450],
]) {
  const rates = springs.map(([x, z], k) => [x, z, k ? b : a]);
  const stream = cascadeField(field, rates, banks);
  assert.deepEqual(fixed, banks);
  assert(Math.abs(stream.outflow - (a + b) / 1000) < 1e-10);
  if (a !== 3200) assert.notDeepEqual(stream.map, map);
}
cascadeField(opened, springs, banks);
assert.notDeepEqual(banks, fixed);
cascadeField(field, [springs[1]], banks);
assert.notDeepEqual(banks, fixed);
cascadeField(field, [], banks);
assert(banks.every((v) => v === 0));
assert.throws(() => cascadeField(field, springs, field), RangeError);
console.log(
  "Alveo fermo con quattro portate e ricalcolato dopo scavo, rimozione e prosciugamento.",
);
