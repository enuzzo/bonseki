// A stair can be walked from top to bottom, the ground and the rock stay under
// it, it stands on something, and it survives being saved.
import assert from "node:assert/strict";
import { cliffHouse } from "../../src/places/scogliera.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { frame } from "../../src/streets/lot.mjs";
import {
  castStairs,
  clearance,
  cutting,
  onStairs,
  pieces,
} from "../../src/streets/stairs.mjs";

const s = readState(cliffHouse()),
  ground = (x, z) => elevation(s, x, z);
const [stair] = s.stairs,
  list = pieces(stair);
assert.deepEqual(readState(JSON.parse(JSON.stringify(s))).stairs, s.stairs);

// Each piece starts at the height where the one before ends.
let y = stair.points[0][1],
  risers = 0;
for (const p of list) {
  assert(Math.abs(p.y0 - y) < 1e-9);
  y = p.y1;
  if (!p.steps) continue;
  risers += p.steps;
  const rise = (p.y0 - p.y1) / p.steps,
    run = (2 * p.half) / (p.steps - 1);
  // Blondel: two risers and a tread make a stride.
  assert(rise > 0.14 && rise < 0.2, `riser ${rise}`);
  assert(run > 0.24 && run < 0.4, `tread ${run}`);
  assert(2 * rise + run > 0.56 && 2 * rise + run < 0.72);
}
assert(risers > 50);
// It leaves from the house and ends above the water, near it.
const [a, b] = frame(s.houses[0]).local(stair.points[0][0], stair.points[0][2]);
assert(Math.abs(a) < 9 && Math.abs(b) < 9);
assert(y > s.level + 0.6 && y < s.level + 4, `foot at ${y - s.level}`);

const on = onStairs(s.stairs);
for (const p of list)
  for (const u of [-0.9, 0, 0.9])
    for (const v of [-0.9, 0, 0.9]) {
      const x = p.x + p.ux * u * p.half - p.uz * v * p.wide,
        z = p.z + p.uz * u * p.half + p.ux * v * p.wide,
        top = p.y0 + ((p.y1 - p.y0) * (u + 1)) / 2;
      assert(on(x, z));
      assert(ground(x, z) < top - 0.2, "earth on the steps");
      assert(clearance(s, x, z) < top - 0.1, "rock on the steps");
    }
assert.equal(cutting(s, 25, 25), Infinity);
assert.equal(cutting({ ...s, stairs: [] }, 0, 0), Infinity);
assert(!onStairs([])(0, 0));

// The mesh is whole, the same every time, and rebuilt only when it changes.
let shade = 0;
const cast = (known, stairs = s.stairs) =>
  castStairs(stairs, ground, () => shade++, known);
const [entry] = cast();
const { vertices, indices } = entry.mesh;
assert(vertices.every(Number.isFinite));
assert(indices.length % 3 === 0 && indices.length / 3 < 20000);
assert.equal(shade, list.length);
assert.equal(cast({ [entry.h.id]: entry.key })[0].mesh, null);
assert.notEqual(cast({}, [{ ...stair, width: 2 }])[0].key, entry.key);

// A file made by hand is refused when it makes no sense.
for (const bad of [
  { width: 1.4, points: [[0, 0, 0]] },
  {
    width: 1.4,
    points: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  },
  {
    width: 90,
    points: [
      [0, 0, 0],
      [3, 1, 0],
    ],
  },
  {
    width: 1.4,
    points: [
      [0, 0, 0],
      [3, NaN, 0],
    ],
  },
])
  assert.throws(() => readState({ ...cliffHouse(), stairs: [bad] }));
console.log(`Scale: ${risers} gradini, ${indices.length / 3} triangoli`);
