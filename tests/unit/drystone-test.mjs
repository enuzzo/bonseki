import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { plate } from "../../src/land/plate.mjs";
import { cultivate } from "../../src/plants/vineyard.mjs";
import { sets } from "../../src/props/props.mjs";
import { stepped, terraces } from "../../src/streets/drystone.mjs";

const fields = { from: 6, tall: 2 },
  s = readState({ ...initial, fields, growth: 100 }),
  p = plate(s),
  slope = (x, z) => Math.max(0, 14 - 0.6 * z),
  ground = (x, z) => stepped(fields, x, z, slope(x, z), s.seed);
// The ground below the fields is left alone; above, it never goes down uphill.
for (let z = -30; z < 30; z += 0.1) {
  if (slope(0, z) < fields.from) assert.equal(ground(0, z), slope(0, z));
  assert(ground(0, z) >= ground(0, z + 0.1) - 1e-9);
  assert(Math.abs(ground(0, z) - slope(0, z)) < fields.tall);
}
const free = () => false,
  runs = terraces(s, p, ground, free);
assert(runs.length > 3);
for (const [x, z, a, b, low, high] of runs.flat()) {
  assert(high > low && p.margin(x, z) > 0);
  assert(ground(x + 0.5 * a, z + 0.5 * b) <= ground(x - 0.5 * a, z - 0.5 * b));
}
// Nothing is built where there is no room, nor on a hill without fields.
assert.equal(terraces(s, p, ground, () => true).length, 0);
assert.equal(terraces({ ...s, fields: null }, p, ground, free).length, 0);

const crops = cultivate(s, p, runs, ground, free);
assert(crops.some(([name]) => name.startsWith("vine_row")));
for (const [name, x, y, z] of crops) {
  assert(sets.trees.includes(name), name);
  assert(p.margin(x, z) > 0.5 && y > ground(x, z) - 1.6 && y <= ground(x, z));
}
assert.deepEqual(crops, cultivate(s, p, runs, ground, free));
// A hill that is worked only in part keeps its slope elsewhere, and fewer walls.
const some = { ...fields, share: 0.3 },
  rough = (x, z) => stepped(some, x, z, slope(x, z), s.seed),
  few = terraces({ ...s, fields: some }, p, rough, free);
assert(few.length > 0 && few.flat().length < 0.7 * runs.flat().length);
let slopes = 0;
for (let x = -30; x < 30; x += 1)
  for (let z = -30; z < 12; z += 1) slopes += rough(x, z) === slope(x, z);
assert(slopes > 800);
for (const wrong of [
  { from: 0, tall: 2 },
  { from: 6, tall: 9 },
  { from: 6, tall: 2, share: 2 },
])
  assert.throws(() => readState({ ...initial, fields: wrong }));
console.log("drystone: " + runs.length + " walls, " + crops.length + " plants");
