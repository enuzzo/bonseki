import { strict as assert } from "node:assert";
import { aside, pace } from "../../src/app/walking.mjs";

const h = { x: 0, z: 0, w: 8, d: 6, angle: 0, floors: 2, style: 1 };
// Straight into a wall stops at it, along it slides, above the roof flies.
let [x, z] = aside([h], [-10, 1.6, 0], [-2, 1.6 - 1.6]);
assert(Math.abs(x + 4.35) < 1e-9 && z === 0);
[x, z] = aside([h], [-10, 1.6, 0], [-3, 2]);
assert(Math.abs(x + 4.35) < 1e-9 && Math.abs(z - 2) < 1e-9);
assert.deepEqual(aside([h], [-10, 40, 0], [-2, 0]), [-2, 0]);
assert.deepEqual(aside([h], [-10, 1.6, 0], [-2, 9]), [-2, 9]);
// A camera composed inside a house is free to come out of it.
assert.deepEqual(aside([h], [0, 1.6, 0], [1, 0]), [1, 0]);
// The house may stand turned and on a hill.
[x, z] = aside([{ ...h, angle: 90 }], [-10, 1.6, 0], [-1, 0]);
assert(Math.abs(x + 3.35) < 1e-9);
assert.notDeepEqual(
  aside([h], [-10, 40, 0], [-2, 0], () => 38),
  [-2, 0],
);
assert(pace(5) >= 1.4 && pace(5) < 3 && pace(400) === 26);
assert(pace(5, true) > 2 * pace(5));
console.log("walking ok");
