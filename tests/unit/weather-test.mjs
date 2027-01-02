import assert from "node:assert/strict";
import { plate } from "../../src/land/plate.mjs";
import { airOver, skyline } from "../../src/render/weather.mjs";

const p = plate();
const clear = { cloud: 10, weather: 0, rainfall: 64, haze: 40 };
const on = (s, golden = 0, at = p) => airOver(at, s, { golden, level: 0 });
// Rain that is set but not falling is not in the air.
assert.equal(on(clear)[0], on({ ...clear, rainfall: 0 })[0]);
assert(on({ ...clear, weather: 2 })[0] > on(clear)[0]);
assert(on({ ...clear, weather: 4 })[0] > 3 * on(clear)[0]);
assert(on(clear, 1)[0] > on(clear)[0]);
assert.equal(on({ ...clear, haze: 0 })[0], 0);
// Projects made before the slider breathe ordinary air.
assert.equal(on({ ...clear, haze: undefined })[0], on(clear)[0]);
// Light lost across the plate is the same for a garden and for an avenue.
const garden = plate({ width: 10, length: 10 }),
  avenue = plate({ width: 70, length: 250 });
const lost = (q) => on(clear, 0, q)[0] * Math.hypot(q.width, q.length);
assert(Math.abs(lost(garden) - lost(avenue)) < 1e-9);

for (const day of [0, 0.2, 0.4, 0.7, 1])
  for (const golden of [0, 0.3, 1]) {
    const s = skyline({ day, golden, cloud: 0 });
    assert(Math.abs(s.day + s.gold + s.night - 1) < 1e-12);
    assert(Math.min(s.day, s.gold, s.night) >= 0);
  }
assert.equal(skyline({ day: 1, golden: 0, cloud: 0 }).day, 1);
assert.equal(skyline({ day: 0, golden: 0, cloud: 0 }).night, 1);
assert.equal(skyline({ day: 0, golden: 0, cloud: 0, blue: 1 }).dusk, 1);
