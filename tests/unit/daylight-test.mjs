import assert from "node:assert/strict";
import { initial } from "../../src/app/setup.mjs";
import { daylight, tiltDaylight } from "../../src/render/daylight.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { seaState } from "../../src/water/seaState.mjs";

const { sunTurn, sunLift, amber, direct, ...old } = initial;
assert.deepEqual(readState(old), initial);
assert.deepEqual([direct, amber, sunTurn], [50, 0, 0]);
for (const [k, v] of [
  ["sunTurn", -181],
  ["sunTurn", 180.1],
  ["sunLift", -25.1],
  ["sunLift", 40.1],
  ["roots", -1],
  ["roots", 101],
  ["direct", -1],
  ["amber", 100.1],
  ["direct", NaN],
]) {
  assert.throws(() => readState({ ...initial, [k]: v }));
}
assert.equal(sunLift, 0);
for (let hour = 0; hour < 24; hour += 0.125) {
  for (const angle of [0, 0.38, -2.31, Math.PI]) {
    const ref = { x: Math.cos(angle) * 0.8, y: 0.6, z: Math.sin(angle) * 0.8 };
    let prev = 0;
    for (const lift of [-25, -8, 0, 13, 28, 40]) {
      const b = tiltDaylight({ ...ref }, lift, hour);
      assert(Math.abs(Math.hypot(b.x, b.y, b.z) - 1) < 1e-8);
      assert(Math.abs(b.x * ref.z - b.z * ref.x) < 1e-8);
      assert(b.y >= prev - 1e-8 && b.y > 0 && b.y < 1);
      if (!lift || hour <= 6 || hour >= 18) assert.deepEqual(b, ref);
      prev = b.y;
    }
  }
}
let n = 0;
for (let type = 0; type <= 4; type++) {
  for (const turn of [-180, -89, 0, 180]) {
    const s = readState({ ...initial, type, sunTurn: turn, amber: 77 });
    assert.deepEqual(seaState(s), seaState({ ...initial, type }));
    for (const day of [0, 0.5, 1]) {
      for (const golden of [0, 0.33, 1]) {
        for (const cloud of [0, 30, 100]) {
          const rig = (direct) =>
            daylight({ ...s, direct, cloud }, day, golden);
          const base = rig(50),
            low = rig(0),
            high = rig(100);
          assert.equal(base.angle, (turn * Math.PI) / 180);
          assert.equal(base.amber, type >= 3 ? 0.77 : 0);
          assert.equal(base.beam, 1);
          assert(
            Math.abs(
              base.sun -
                ((0.29 + day * 2.35) * (1 - 0.83 * (cloud / 100)) +
                  2.1 * golden),
            ) < 1e-10,
          );
          assert.equal(base.sky, 0.51 + day * 1.13 + 0.36 * golden);
          assert(high.sun >= base.sun && base.sun >= low.sun && low.sun >= 0);
          assert(high.sky <= base.sky && base.sky <= low.sky && high.sky > 0);
          if (day === 0) assert.deepEqual(high, low);
          if (day === 1 && !golden) assert.equal(low.sun, 0);
          n++;
        }
      }
    }
  }
}
console.log(
  "Luce ·",
  n,
  "assetti, tre esposizioni, salvataggi e indipendenza dal vento",
);
