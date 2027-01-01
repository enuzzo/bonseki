// A railway between two tunnels: the ground makes room for it, the vault stays
// under the hill, the mouths are open, and nothing sticks out of the plate.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import {
  bedded,
  castRailway,
  crown,
  gauge,
  inMouth,
  middle,
  mouths,
  rake,
  vault,
} from "../../src/streets/railway.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { kindOf } from "../../src/props/props.mjs";

const railway = {
  y: 9,
  from: -13,
  to: 28,
  front: 5,
  back: -16,
  foot: -3,
  tracks: [-3.4, -7.4],
  arches: [
    [-4.5, 5.6, 1.6],
    [10, 5.6, 1.6],
  ],
  train: [0, 24, 0],
};
const s = readState({
  ...initial,
  width: 90,
  length: 84,
  pitch: 0.4,
  railway,
});
assert.deepEqual(s.railway, railway);
assert.deepEqual(readState({ ...s }).railway, railway);
assert.equal(readState(initial).railway, null);
for (const wrong of [
  { y: 400 },
  { from: -60 },
  { to: -12 },
  { tracks: [] },
  { tracks: [30] },
  { arches: [[10, 9, 5]] },
  { train: [4, 0, 0] },
])
  assert.throws(() => readState({ ...s, railway: { ...railway, ...wrong } }));

// Open to the sky between the portals, covered beyond them.
const line = s.railway,
  c = middle(line);
for (let x = line.from; x <= line.to; x += 1.7)
  for (let z = line.back + 0.1; z < line.front; z += 1.3)
    assert(elevation(s, x, z) < line.y);
for (const x of [-40, line.from - 2, line.to + 2, 40])
  for (let u = -vault(line); u <= vault(line); u++)
    assert(elevation(s, x, c + u) >= crown(line) - 1e-9);
assert(crown(line) > line.y + gauge.spring + gauge.rise + 1);
assert.equal(bedded(null, 0, 0, 3), 3);

const p = plate(s),
  height = (n) => elevation(s, p.x(n % p.nx), p.z(Math.floor(n / p.nx)));
const whole = [];
for (let j = 0; j < p.nz - 1; j++)
  for (let i = 0; i < p.nx - 1; i++) {
    const a = j * p.nx + i;
    whole.push(a, a + p.nx, a + 1, a + p.nx, a + p.nx + 1, a + 1);
  }
assert.equal(mouths(null, p, height, whole), null);
const open = mouths(line, p, height, whole);
assert(open.length < whole.length && open.length > 0.98 * whole.length);
// No ground is left standing in the way of the train.
for (let i = 0; i < open.length; i += 3) {
  const tri = [...open.subarray(i, i + 3)];
  if (
    !tri.every((n) => inMouth(line, p.x(n % p.nx), p.z(Math.floor(n / p.nx))))
  )
    continue;
  const y = tri.map(height);
  assert(Math.max(...y) - Math.min(...y) < 1.2);
}

const ground = (x, z) => elevation(s, x, z);
const [{ h, key, mesh }] = castRailway(line, p, ground),
  V = mesh.vertices;
assert(V.every(Number.isFinite));
const stride = 13;
assert.equal(V.length % stride, 0);
for (let i = 0; i < V.length; i += stride)
  assert(Math.abs(V[i]) <= p.hx && Math.abs(V[i + 2]) <= p.hz);
assert(mesh.indices.length / 3 < 20000);
for (const [name, x, , z] of mesh.objects) {
  assert(kindOf.has(name), name);
  assert(Math.abs(x) <= p.hx && Math.abs(z) <= p.hz);
}
// Whole cars, one behind the other.
const train = rake(line, [-p.hx, p.hx]);
assert.equal(train[0][0], "car_end");
assert(train.length >= 2);
for (const [, x] of train) assert(Math.abs(x) + 12.7 <= p.hx + 1e-9);
// Built once: the page remembers it.
assert.equal(castRailway(line, p, ground, { [h.id]: key })[0].mesh, null);
assert.deepEqual(castRailway(null, p, ground), []);
console.log(
  `Ferrovia · ${mesh.indices.length / 3} triangoli, ${mesh.objects.length} oggetti`,
);
