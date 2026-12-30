import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "three";
import { palmCentre, palmRadius } from "../../src/plants/botany.mjs";
import { palmFoot, duneFloor } from "../../src/land/dune.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { plantMark } from "../../src/plants/garden.mjs";
import { initial } from "../../src/app/setup.mjs";
import { gridSampler, populate } from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { stride } from "../../src/plants/riparian.mjs";
const { abs, sin, cos, hypot, max, floor } = Math;
const free = () => false;
const noop = () => {};
const { roots, sunLift, ...legacy } = initial;
assert.deepEqual(readState(legacy), initial);
const grid = new Float32Array(161 ** 2);
const at = gridSampler(grid);
const sample = (fn) => {
  for (let i = 0; i < grid.length; i++)
    grid[i] = fn((i % 161) * 0.4 - 32, floor(i / 161) * 0.4 - 32);
};
function world(s) {
  return populate({ s, grid, extents: surveyForms(s).extents });
}
const c = findPlace("corallo").state;
sample((x, z) => elevation(c, x, z));
const base = world(c);
const bare = world({ ...c, roots: 0 });
assert.deepEqual(bare.packets, base.packets);
assert.deepEqual(bare.bank.shoots, base.bank.shoots);
assert.deepEqual(bare.bank.gravel, base.bank.gravel);
assert(base.bank.wood.sites.length > bare.bank.wood.sites.length);
const clear = world({ ...c, roots: 0, turf: 0 });
assert.equal(clear.bank.shoots.sites.length, 0);
assert.equal(clear.bank.wood.sites.length, 0);
assert.deepEqual(clear.bank.gravel, base.bank.gravel);
let total = 0,
  trees = 0;
function check(s, w) {
  const stems = w.packets[12].matrices;
  assert.equal(w.packets[10].matrices.length, stems.length * 15);
  for (let i = 0; i < stems.length; i += 16) {
    const tree = new Matrix4().fromArray(stems, i);
    const inverse = tree.clone().invert();
    const [x0, y0, z0] = stems.subarray(i + 12, i + 15);
    assert(abs(at(x0, z0) - y0 - 0.16) < 4e-6);
    trees++;
    const samples = [];
    function put(x, y, z, phi, span, dy, radius, rgb) {
      const X = x + cos(phi) * span,
        Z = z + sin(phi) * span;
      assert(
        max(abs(X), abs(Z)) <= 31.88 &&
          span > 0 &&
          dy < 0 &&
          radius > 0 &&
          rgb >= 0,
      );
      assert(
        Math.abs(at(X, Z) - (y + dy) - 1.15 * radius) < 1e-6,
        "radice sospesa",
      );
      const p = new Vector3(x, y, z).applyMatrix4(inverse);
      const [u, , v] = palmCentre(p.y);
      assert(p.y >= -1e-6 && p.y <= 0.28001);
      assert(
        abs(hypot(p.x - u, p.z - v) / palmRadius(p.y) - 0.91) < 2e-5,
        "fibra staccata dal tronco",
      );
      samples.push([x, y, z, phi, span, dy, radius, rgb]);
    }
    const emit = (blocked) => palmFoot(s, [[tree]], at, blocked, { put }, noop);
    emit(free);
    assert(samples.length > 0, "colletto vuoto");
    total += samples.length;
    const before = samples.splice(0);
    emit(() => true);
    assert(!samples.length);
    emit((x, z) => x > x0 + 0.025);
    assert(
      samples.every(([x, y, z, a, r]) => max(x, x + r * cos(a)) <= x0 + 0.025),
    );
    samples.length = 0;
    emit(free);
    assert.deepEqual(samples, before);
  }
}
check(c, base);
// A hand-planted palm must work with spontaneous growth disabled, including
// above clear fresh water, on either half of a cell, and after the ground moves.
for (const type of [0, 3, 4]) {
  for (const scale of [45, 100, 155]) {
    const s = {
      ...initial,
      type,
      bed: [0, 1, 1, 3, 4][type],
      growth: 0,
      density: 0,
      seed: 10 + type,
      garden: [
        plantMark(
          { ...initial, specimen: 5, plantSize: scale },
          { x: 1.04, z: -3.07 },
        ),
      ],
    };
    for (const k of [-0.51, 0, 0.49]) {
      sample(
        (x, z) =>
          1.4 +
          k * 0.86 * sin(1.43 * (x - 1.04)) +
          0.072 * sin(4 * z) +
          0.045 * cos(3 * x - 4 * z),
      );
      const w = world(s);
      assert.equal(w.packets[12]?.matrices.length, 16);
      check(s, w);
      assert.equal(w.bank.wood.sites.length % stride, 0);
      assert(w.bank.wood.sites.length > 0);
    }
    sample(() => -0.5);
    const w = world(s);
    assert.equal(w.packets[12], null);
    assert(!w.bank?.wood.sites.length);
  }
}
const built = [];
built[12] = [[new Matrix4().makeTranslation(3, 0.8, 0)]];
for (const wall of [true, false]) {
  const sink = {
    n: 0,
    put() {
      this.n++;
    },
  };
  const blocked = () => wall;
  duneFloor(
    c,
    built,
    (x, z) => (wall ? 1 : 2.1 * x),
    blocked,
    { put: noop },
    sink,
    sink,
    sink,
    noop,
  );
  assert.equal(sink.n, 0, "residuo in una radura o sulla parete");
}
console.log(
  "Cocco ·",
  trees,
  "fusti,",
  total,
  "innesti verificati · spiaggia",
  ...["gravel", "shoots", "wood"].map(
    (k) => base.bank[k].sites.length / stride,
  ),
  "· legno a terra",
  bare.bank.wood.sites.length / stride,
);
