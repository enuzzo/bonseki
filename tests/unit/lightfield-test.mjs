import assert from "node:assert/strict";
import { initial } from "../../src/app/setup.mjs";
import { seaState } from "../../src/water/seaState.mjs";

// The fine wind response belongs only to low-energy lakes. It must
// taper away at normal strength, in flat calm and beyond this regime.
for (const type of [0, 1, 2, 3, 4]) {
  for (const tide of [0, 1, 2, 3, 4]) {
    const mild = { ...initial, type, tide, wind: 2, waveHeight: 25 };
    const { shelter } = seaState(mild);
    assert.equal(shelter, Number(type === 3 && tide === 1));
    assert.equal(seaState({ ...mild, wind: 0 }).shelter, 0);
    assert.equal(seaState({ ...mild, wind: 1 }).shelter, shelter / 2);
    let last = shelter;
    for (let height = 25; height <= 170; height++) {
      const current = seaState({ ...mild, waveHeight: height }).shelter;
      assert(current >= 0 && current <= last && last - current < 0.021);
      if (height >= 100) assert.equal(current, 0);
      last = current;
    }
  }
}
import { readState } from "../../src/app/project-file.mjs";
import { projectionGain, floorLight } from "../../src/render/lightfield.mjs";
const { caustics, ...legacy } = initial;
assert.equal(readState(legacy).caustics, 75);
for (const value of [-1, 101, Infinity, null])
  assert.throws(() => readState({ ...initial, caustics: value }));
let n = 0;
for (const type of [0, 1, 2, 3, 4]) {
  for (const amp of [0, 0.15, 0.25, 0.58, 1.08, 1.24]) {
    for (const day of [0, 0.1, 1]) {
      const light = (patch = {}, direct = 1, flags = [false, false]) =>
        floorLight(
          { ...initial, type, cloud: 10, ...patch },
          direct,
          day,
          amp,
          ...flags,
        );
      for (const patch of [{ caustics: 0 }, { cloud: 100 }])
        assert.equal(light(patch), 0);
      assert.equal(light({}, 0), 0);
      assert.equal(light({}, 1, [true, false]), 0);
      assert.equal(light({}, 1, [false, true]), 0);
      if (!amp || !day) assert.equal(light(), 0);
      if (type !== 4) assert.equal(light({ wind: 0 }), 0);
      else assert.equal(light({ wind: 0 }), light({ wind: 10 }));
      assert(light({ caustics: 100 }) >= light() && light() >= 0);
      if (amp && day === 1) assert(light() > 0);
      n++;
    }
  }
}
assert.equal(projectionGain(0, true), 0);
assert(projectionGain(0.18, true) > projectionGain(0.18, false));
assert.equal(projectionGain(1, true), projectionGain(1, false));
console.log(
  "Concentrazione della luce ·",
  n,
  "stati e interruttori verificati",
);
