import { elevation } from "../../src/land/bathymetry.mjs";
import { strict as assert } from "node:assert";

// Compare the same island against the former profile. Do not shift the
// chart datum with the tide, or the user's rocks and strokes will move too.
const select = { seed: 1, depth: 9, bed: 0, type: 0, relief: 4, islands: 2 };
let sum0 = 0,
  sum1 = 0,
  n = 0,
  under = 0;
for (let seed = 1; seed <= 4; seed++) {
  const dry = { ...select, seed, strand: 0 },
    wide = { ...dry, strand: 65 };
  const slope = (s, x, z) =>
    Math.hypot(
      elevation(s, x + 0.2, z) - elevation(s, x - 0.2, z),
      elevation(s, x, z + 0.2) - elevation(s, x, z - 0.2),
    ) / 0.4;
  for (let i = 0; i < 161; i++)
    for (let j = 0; j < 161; j++) {
      const x = i * 0.4 - 32,
        z = j * 0.4 - 32;
      const a = elevation(dry, x, z),
        b = elevation(wide, x, z);
      assert(Number.isFinite(b));
      assert.equal(b, elevation({ ...wide, level: 2 }, x, z));
      if (Math.abs(a) >= 2.1) assert.equal(a, b);
      if (Math.abs(a) < 0.29) {
        sum0 += slope(dry, x, z);
        sum1 += slope(wide, x, z);
        n++;
      }
      if (a < 0 && b < 0) under++;
    }
}
assert(n > 300 && sum1 / sum0 < 0.75 && sum1 / sum0 > 0.32 && under > 70000);
for (let type = 2; type < 5; type++) {
  const s = { ...select, type, bed: type };
  for (let i = 0; i < 401; i++) {
    const x = 16 * Math.sin(i),
      z = 18 * Math.cos(1.7 * i);
    assert.equal(
      elevation({ ...s, strand: 0 }, x, z),
      elevation({ ...s, strand: 100 }, x, z),
    );
  }
}
console.log(
  "Battigia · tratti",
  n,
  "pendenza media",
  (sum0 / n).toFixed(3),
  "→",
  (sum1 / n).toFixed(3),
);
