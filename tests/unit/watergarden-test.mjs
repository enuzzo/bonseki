import assert from "node:assert/strict";
import {
  floatingSites,
  lilyLeaf,
  waterFlower,
  patch,
  canFloat,
} from "../../src/plants/watergarden.mjs";
import { gardenLayout } from "../../src/plants/garden.mjs";
const field = new Uint8Array(1024 * 1024);
const basin = (x, z) => Math.min(0.9, 0.003 * (x * x + z * z) - 1.9);
const s = { type: 3, level: 0, lilies: 63, seed: 1, garden: [] };
function grow(at = basin) {
  return floatingSites(s, at, field, gardenLayout(s, at));
}
let count = 0;
for (const type of [3, 4]) {
  s.type = type;
  for (const seed of [1, 3, 7, 9, 47]) {
    s.seed = seed;
    const scene = grow();
    assert.deepEqual(scene, grow());
    assert(scene.pads.length > 200);
    for (const a of [scene.pads, scene.flowers]) {
      assert(a.length <= (a === scene.pads ? 1024 : 100) * 11);
      for (let i = 0; i < a.length; i += 11) {
        const [x, z, r, az, R, G, B, floor, rx, rz, y] = a.subarray(i, i + 11);
        assert(canFloat(x, z, s.level - floor));
        assert(
          Math.abs(floor - basin(x, z)) < 0.000003 &&
            Math.abs(y - basin(rx, rz)) < 0.000003,
        );
        assert(y < s.level - 0.145 && r > 0 && r < 0.28);
        assert(Math.hypot(x - rx, z - rz) < 0.7 * (s.level - floor));
        count++;
      }
    }
  }
}
s.lilies = 0;
s.type = 3;
assert.equal(grow().pads.length, 0);
s.garden = [[9, 0.1, 1, 1, 1.3, 1723]];
const manual = grow();
assert(manual.pads.length && manual.flowers.length);
for (const type of [0, 1, 2]) {
  s.type = type;
  assert.equal(grow().pads.length + grow().flowers.length, 0);
}
s.type = 3;
for (const dry of [0.4, -0.17, -3.04]) assert(!grow(() => dry).pads.length);
s.garden.push([0, 0, 1, 1, 3, 34592]);
assert(!grow().pads.length && !grow().flowers.length);
s.garden.reverse();
assert.deepEqual(grow(), manual);
s.garden = [];
s.lilies = 98;
field.fill(225);
assert(!grow().pads.length);
for (const g of [lilyLeaf(), waterFlower()]) {
  assert(g.index.count > 250);
  for (const a of Object.values(g.attributes))
    assert(a.array.every(Number.isFinite));
  assert(Math.max(...g.index.array) < g.attributes.position.count);
}
console.log(
  "Ninfee ·",
  count,
  "attacchi al rizoma, 10 bacini, acqua dolce, radure, fondali e geometrie OK",
);
