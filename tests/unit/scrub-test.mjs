// The scrub covers the hill, keeps off houses, pool, water and bare rock, and is
// the same every time.
import assert from "node:assert/strict";
import { cliffHouse } from "../../src/places/scogliera.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { growScrub, STRIDE } from "../../src/plants/scrub.mjs";

const s = readState(cliffHouse()),
  p = plate(s);
const grid = Float32Array.from({ length: p.size }, (_, k) =>
  elevation(s, p.x(k % p.nx), p.z(Math.floor(k / p.nx))),
);
const at = gridSampler(grid, p);
const taken = (x, z, r = 0) => Math.hypot(x, z) < 6 + r;
let feet = 0;
const grow = (state = s, bare = () => false) =>
  growScrub(state, at, bare, taken, () => feet++);

const plants = grow();
const n = plants.length / STRIDE;
assert(Number.isInteger(n) && n > 1500 && n < 9000, `${n} plants`);
assert(feet > 0);
assert.deepEqual(grow(), plants);
const kinds = new Set();
for (let i = 0; i < n; i++) {
  const [x, y, z, , w, h, , , kind] = plants.subarray(i * STRIDE);
  assert(y > s.level + 1.5 && Math.abs(y - at(x, z)) < 0.2);
  assert(Math.hypot(x, z) > 6.4 && p.margin(x, z) > 0.3);
  assert(w > 0.1 && w < 2 && h > 0.1 && h < 2);
  assert(kind >= 0 && kind < 8);
  kinds.add(Math.floor(kind));
}
assert.equal(kinds.size, 8);
// Rock keeps a plant only in a crack here and there.
const cracks = grow(s, () => true);
assert(cracks.length < 0.12 * plants.length);
assert(grow({ ...s, growth: 30 }).length < plants.length);
assert.equal(grow({ ...s, growth: 0 }), null);
// Only where the rock is that of a dry coast.
assert.equal(grow({ ...s, rock: 1 }), null);
console.log(`Macchia: ${n} piante, 8 specie`);
