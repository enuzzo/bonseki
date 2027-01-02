// A cave cut by the sea: the sea gets in, somebody can stand on its banks, and the
// hill above stands where it stood before, with what grows on it.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { isola } from "../../src/places/isola.mjs";
import { elevation, hillside } from "../../src/land/bathymetry.mjs";
import { cavesOf, inCave, lidOf } from "../../src/land/cave.mjs";
import { plate } from "../../src/land/plate.mjs";

const s = readState(isola()),
  p = plate(s),
  [cave] = cavesOf(s);
assert.deepEqual(
  readState(JSON.parse(JSON.stringify(s))).caves,
  s.caves,
  "saved and read again",
);

let wet = 0,
  dry = 0;
for (let a = 0.5; a < cave.depth; a += 0.5)
  for (let b = -cave.width; b < cave.width; b += 0.5) {
    const [x, z] = cave.world(a, b),
      y = elevation(s, x, z),
      within = inCave(s, x, z);
    const [back, side] = cave.local(x, z);
    assert.ok(Math.abs(back - a) < 1e-9 && Math.abs(side - b) < 1e-9);
    if (!within) continue;
    if (y < s.level - 0.3) wet++;
    else if (within.vault - y > 1.9) dry++;
  }
assert.ok(wet > 60, "the sea gets in: " + wet);
assert.ok(dry > 60, "there is room to stand: " + dry);

const lid = lidOf(s, p, hillside);
assert.ok(lid.cells.size > 200);
for (const [k, y] of lid.top) {
  // The hill as it was, or the brow where the hill is lower than the cave.
  const x = p.x(k % p.nx),
    z = p.z(Math.floor(k / p.nx)),
    hill = hillside(s, x, z),
    den = inCave(s, x, z);
  assert.ok(y >= hill, "never under the hill");
  if (den) assert.ok(y > den.vault + 0.3, "a roof has a thickness");
  else assert.equal(y, hill);
}
// Far from the cave nothing has moved.
for (const [x, z] of [
  [-20, 0],
  [0, 20],
  [-4, -20],
])
  assert.equal(elevation(s, x, z), hillside(s, x, z));

// Without caves a place pays nothing.
const plain = { ...s, caves: [] };
assert.equal(lidOf(plain, p, hillside), null);
assert.equal(
  elevation(plain, ...cave.world(4, 0)),
  hillside(plain, ...cave.world(4, 0)),
);
