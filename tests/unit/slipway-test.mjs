// A slipway goes from the quay into the water, the ground stays under it, and it
// survives being saved.
import assert from "node:assert/strict";
import { initial } from "../../src/app/setup.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import {
  castSlipway,
  onSlipway,
  rampHeight,
} from "../../src/streets/slipway.mjs";

const slipway = { top: [-4, 3, -6], toe: [5, -1.5, 9], width: 6 },
  s = readState({ ...initial, slipway });
assert.deepEqual(s.slipway, slipway);
assert.equal(readState(initial).slipway, null);
for (const wrong of [
  { width: 0 },
  { toe: [5, 4, 9] },
  { top: [5, 3, 9] },
  { top: [400, 3, 9] },
])
  assert.throws(() => readState({ ...s, slipway: { ...slipway, ...wrong } }));

const long = Math.hypot(9, 15),
  on = onSlipway(slipway);
for (let t = 0; t <= 1; t += 0.05)
  for (const v of [-2.9, 0, 2.9]) {
    const x = -4 + 9 * t - (15 / long) * v,
      z = -6 + 15 * t + (9 / long) * v;
    assert(elevation(s, x, z) < rampHeight(slipway, t * long) - 0.3);
    assert(on(x, z, 0.1));
  }
assert(!on(12, -6));

const ground = (x, z) => elevation(s, x, z),
  [{ h, key, mesh }] = castSlipway(slipway, ground, 0);
assert(mesh.vertices.every(Number.isFinite));
let high = -Infinity;
for (let i = 1; i < mesh.vertices.length; i += 13)
  high = Math.max(high, mesh.vertices[i]);
assert(high > 3 && high < 3.4);
assert.equal(castSlipway(slipway, ground, 0, { [h.id]: key })[0].mesh, null);
console.log(`Scivolo · ${mesh.indices.length / 3} triangoli`);
