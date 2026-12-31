import assert from "node:assert/strict";
import {
  sunAim,
  distances,
  layPlate,
  plate,
  plateUniforms,
  pitches,
  sunReach,
} from "../../src/land/plate.mjs";

// A project saved before plates had a size opens on the one it was made on,
// with exactly the numbers that used to be written out in every file.
const old = plate({});
assert.equal(old, plate());
assert.equal(old, plate({ width: 64, length: 64 }));
assert.deepEqual(
  [old.nx, old.nz, old.size, old.pitch, old.density, old.hx, old.hz],
  [161, 161, 25921, 0.4, 2.5, 32, 32],
);
assert.deepEqual(old.map(1024), [1024, 1024]);
const uniforms = plateUniforms(old);
const { plateSpan, plateGrid } = uniforms;
assert.deepEqual(plateSpan.value, [32, 32, 1 / 64, 1 / 64]);
assert.deepEqual(plateGrid.value, [2.5 / 161, 2.5 / 161, 161, 161]);
assert.equal(sunReach(old), 45);
assert.equal(distances(old), 1);
// Materials hold on to the uniform, so another plate changes it in place.
layPlate(uniforms, plate({ width: 240, length: 48 }));
assert.equal(uniforms.plateSpan, plateSpan);
assert.deepEqual(plateSpan.value, [120, 24, 1 / 240, 1 / 48]);
for (let k = 0; k < old.size; k += 97) {
  const i = k % 161,
    j = Math.floor(k / 161);
  assert.equal(old.x(i), i * 0.4 - 32);
  assert.equal(old.u(old.x(i)), (i * 0.4 - 32 + 32) * 2.5);
  assert.equal(old.node(old.x(i), old.z(j)), k);
}

// From a small garden to an avenue of towers, along either axis.
for (const [width, length] of [
  [10, 10],
  [20, 20],
  [46, 64],
  [120, 120],
  [240, 60],
  [60, 250],
]) {
  const p = plate({ width, length });
  assert(Math.abs(p.width - width) <= p.pitch, "larghezza " + p.width);
  assert(Math.abs(p.length - length) <= p.pitch, "lunghezza " + p.length);
  assert(p.nx % 2 && p.nz % 2);
  assert(p.size <= 41000 && pitches.includes(p.pitch));
  assert.equal(p.node(0, 0), (p.size - 1) / 2);
  assert.equal(p.node(-p.hx, -p.hz), 0);
  assert.equal(p.node(p.hx, p.hz), p.size - 1);
  assert.equal(p.node(1e4, 1e4), p.size - 1);
  assert(Math.abs(p.margin(p.hx, 0)) < 1e-9 && p.margin(p.hx + 1, 0) < 0);
  const [w, h] = p.map(1024, 2048);
  assert(w <= 2048 && h <= 2048 && Math.abs(w / h - p.width / p.length) < 0.05);
  console.log(width + "x" + length, "passo", p.pitch, "nodi", p.nx, p.nz);
}
assert(plate({ width: 10, length: 10 }).pitch < old.pitch);
assert.equal(plate({ width: 120, length: 120, pitch: 0.4 }).nx, 301);
for (const bad of [
  { width: 0 },
  { width: NaN },
  { length: 1000 },
  { pitch: 0.3 },
  { width: 400, length: 400, pitch: 0.05 },
])
  assert.throws(() => plate(bad), RangeError);

// The air follows the tallest building, in steps, and never moves the light of
// a place without towers.
{
  const house = (style, floors) => [{ style, floors, w: 9, d: 8 }];
  const usual = plate({});
  assert.equal(plate({ houses: house(4, 10) }), usual);
  assert.equal(sunAim(usual), 0);
  assert.deepEqual(plateUniforms(usual).plateSky.value, [56, 96]);
  const tall = plate({ houses: house(5, 60) });
  assert(tall.air >= 210 && sunAim(tall) > 0);
  assert(sunReach(tall) > sunReach(usual) && distances(tall) > 3);
  assert(plateUniforms(tall).plateSky.value[0] > 230);
}
