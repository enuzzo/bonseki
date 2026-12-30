import { flood } from "../../src/water/hydro.mjs";
import assert from "node:assert/strict";
const h = Array(49).fill(2);
h[24] = -1;
h[23] = 0.75;
h[22] = 0.75;
h[21] = -2;
let a = flood(h, 7);
assert.equal(a.level[24], 0.75);
assert.equal(a.depth[24], 1.75);
assert.equal(a.salt[24], 0);
assert.equal(a.salt[21], 1);
h[22] = h[23] = -0.3;
a = flood(h, 7);
assert.equal(a.level[24], 0);
assert.equal(a.salt[24], 1);
h[24] = 2;
assert.equal(flood(h, 7).depth[24], 0);
assert.equal(
  flood(Array(49).fill(1), 7).depth.reduce((a, b) => a + b),
  0,
);
console.log("OK: bacino, soglia, canale, mare, terreno asciutto");

import { drainage } from "../../src/water/hydro.mjs";
// Two reservoirs in series. A tributary enters between their sills.
const field = new Float32Array(81).fill(8);
field.set([-1, 1, 2, 0, 3, 5, 1, 2, 8], 36);
field[31] = 4;
const springs = [
  [43, 2.5],
  [31, 1.25],
];
const cascade = drainage(field, springs, 9);
assert.equal(cascade.level[42], 5);
assert.equal(cascade.level[39], 2);
assert.equal(cascade.discharge[41], 2.5);
assert.equal(cascade.discharge[40], 3.75);
assert.equal(cascade.outflow, 3.75);
assert.equal(cascade.drop[41], 2);
assert.equal(cascade.slope[41], 5);
assert.equal(cascade.slope[42], 0);
assert.equal(cascade.salt[39], 0);
assert.equal(cascade.downstream[36], -1);
field[41] = 2;
const opened = drainage(field, springs, 9);
assert.equal(opened.level[42], 3);
assert.equal(opened.level[39], 2);
assert.equal(opened.outflow, 3.75);
assert.throws(() => drainage(field, [[-1, 1]], 9), RangeError);
console.log("Due bacini, confluenza, dislivello e apertura della soglia OK");
