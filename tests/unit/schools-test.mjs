import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { schools, schoolLimit } from "../../src/life/schools.mjs";
import { riomaggiore } from "../../src/places/riomaggiore.mjs";

const s = readState({ ...initial, ...riomaggiore() }),
  p = plate(s),
  bed = (x, z) => elevation(s, x, z);
const at = (t) =>
  schools(s.schools, s.seed, bed, s.level, t).map((f) => ({ ...f }));
const many = s.schools.reduce((n, f) => n + f[1], 0);
assert(many > 100 && many <= schoolLimit);
assert.deepEqual(at(7), at(7));

// In the water and on the plate, wherever the round takes them.
for (let t = 0; t < 300; t += 11)
  for (const f of at(t)) {
    const where = [t, f.kind, f.x, f.z].join(" ");
    assert(Object.values(f).every(Number.isFinite), where);
    assert(p.margin(f.x, f.z) > 0.4, "off the plate " + where);
    assert(f.y < s.level - 0.5, "out of the water " + where);
    assert(f.y > f.floor + 0.3 * f.length, "in the ground " + where);
  }

// Nobody jumps, and everybody swims the way it looks.
const a = at(40),
  b = at(40 + 1 / 30);
a.forEach((f, i) => {
  const d = Math.hypot(b[i].x - f.x, b[i].z - f.z) * 30;
  assert(d < 3.5 * f.length, "too fast " + d);
  if (d > 0.4 * f.length)
    assert(Math.cos(Math.atan2(b[i].z - f.z, b[i].x - f.x) - f.dir) > 0.8);
});
// A school keeps together without marching: they do not all look one way.
const first = a.slice(0, s.schools[0][1]),
  one =
    Math.hypot(
      first.reduce((n, f) => n + Math.cos(f.dir), 0),
      first.reduce((n, f) => n + Math.sin(f.dir), 0),
    ) / first.length;
assert(one > 0.3 && one < 0.999, "polarisation " + one);
for (const wrong of [
  [["whale", 3, 0, 0, 5, 5, -3]],
  [["sardine", 999, 0, 0, 5, 5, -3]],
])
  assert.throws(() => readState({ ...initial, schools: wrong }));
console.log("schools: " + many + " fish stay in the water");
