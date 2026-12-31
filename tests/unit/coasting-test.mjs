import { strict as assert } from "node:assert";
import { release } from "../../src/app/coasting.mjs";

const gesture = (rate, count = 8, step = 8, from = 0) =>
  Array.from({ length: count }, (_, i) => ({
    t: i * step,
    theta: from + (rate * i * step) / 1000,
    phi: 1,
  }));
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + " " + b);
near(release(gesture(1), 60)[0], 1);
// Held still before letting go: it does not move.
assert.deepEqual(release(gesture(1), 200), [0, 0]);
// A click, or a hand that hardly trembles.
assert.deepEqual(release([], 0), [0, 0]);
assert.deepEqual(release(gesture(1, 1), 0), [0, 0]);
assert.deepEqual(release(gesture(0.1), 60), [0, 0]);
// Across the seam of the circle the way is still the short one.
const seam = gesture(1, 8, 8, Math.PI - 0.02).map((a) => ({
  ...a,
  theta: a.theta > Math.PI ? a.theta - 2 * Math.PI : a.theta,
}));
near(release(seam, 60)[0], 1);
// A violent flick is held back.
near(Math.hypot(...release(gesture(40), 60)), 2.6);
// A short fast drag runs on for a third of its own length at most.
const [small] = release(gesture(2), 60, 0.06);
near((small * 0.11) / Math.LN2, 0.02);
console.log("coasting ok");
