import { strict as assert } from "node:assert";
import {
  hedgerow,
  gardenLayout,
  plantMark,
  fitsPlant,
  paintPlot,
} from "../../src/plants/garden.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { gridSampler, populate } from "../../src/land/populate.mjs";
import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import { Object3D, Vector3 } from "three";
import { palmCentre } from "../../src/plants/botany.mjs";
const at = () => 1.68;
const s = {
  type: 4,
  bed: 4,
  landform: 4,
  depth: 4,
  relief: 6,
  seed: 1,
  level: 0,
  growth: 74,
  density: 61,
  round: 75,
  islands: 2,
  plantSize: 93,
  spacing: 3.75,
  plot: 1.75,
  clearing: 2.1,
  specimen: 4,
  garden: [],
};
const point = (x, z) => ({ x, z });
const draw = (k, n) => {
  const row = [];
  const add = hedgerow({ ...s, specimen: k }, at, (m) => row.push(m));
  for (let i = 0; i <= n; i++) add(point((12 * i) / n - 5, (16 * i) / n - 4));
  return row;
};
for (let k = 0; k <= 8; k++) {
  const quick = draw(k, 1);
  assert.deepEqual(quick, draw(k, 160));
  assert.deepEqual(quick, draw(k, 7));
  assert.equal(fitsPlant(quick[0], 3, at), k === 0);
  const shapes = [];
  paintPlot(quick[0], at, 0, (...data) => shapes.push(data));
  assert.equal(shapes.length > 0, !!k);
  for (const args of shapes) assert(args.every(Number.isFinite));
  if (k === 5) {
    const t = new Object3D();
    const [, , x, y, z, w, h, d, a, tilt] = shapes[0];
    t.position.set(x, y, z);
    t.scale.set(w, h, d);
    t.rotation.set(0, a, tilt, "YXZ");
    t.updateMatrix();
    const joint = new Vector3(...palmCentre()).applyMatrix4(t.matrix);
    assert.equal(shapes.length, 16);
    shapes
      .slice(1)
      .forEach(([, , x, y, z], j) =>
        assert(
          joint.distanceTo(new Vector3(x, y + 0.14 - (0.28 * j) / 14, z)) <
            1e-6,
        ),
      );
  }
}
const seed = plantMark(s, point(-2, 4)),
  r = plantMark({ ...s, specimen: 0 }, point(-2, 4));
const living = (garden, level = 0) =>
  gardenLayout({ ...s, garden, level }, at).emit(
    () => {},
    () => {},
  );
assert.equal(living([seed, seed]), 1);
assert.equal(living([seed, r]), 0);
assert.equal(living([r, seed]), 1);
assert.equal(living([r, seed], 4), 0);
assert.equal(living([r, seed], -1), 1);
const grid = new Float32Array(161 ** 2);
const extents = Array.from({ length: treeStart + treeForms }, () => [
  -1, -1, -1, 1, 1, 1,
]);
for (const type of [0, 2, 3, 4]) {
  const state = { ...s, type, bed: type, landform: type === 4 ? 4 : 0 };
  for (let i = 0; i < grid.length; i++)
    grid[i] = elevation(
      state,
      0.4 * (i % 161) - 32,
      0.4 * Math.floor(i / 161) - 32,
    );
  const height = gridSampler(grid);
  const place = (garden) =>
    populate({ s: { ...state, garden }, grid, extents });
  const source = place([]);
  const original =
    source.packets.slice(treeStart).find(Boolean) ?? source.packets[12];
  assert(original);
  const x = original.matrices[12],
    z = original.matrices[14];
  const erased = place([
    plantMark({ ...state, specimen: 0, clearing: 0.61 }, point(x, z)),
  ]);
  assert.equal(erased.treeCount, source.treeCount - 1);
  assert.deepEqual(source.obstacles, erased.obstacles);
  assert.deepEqual(source.boulders, erased.boulders);
  assert.deepEqual(source, place([]));
  assert.deepEqual(source.packets.slice(0, 1), erased.packets.slice(0, 1));
  const single = plantMark(state, point(x, z));
  if (fitsPlant(single, 0, height)) assert.equal(place([single]).planted, 1);
}
console.log(
  "Giardino · 9 pennelli, frequenza del gesto, quota, palma e radura in 4 ambienti",
);
// A footpath can pass under a leaning coconut palm. Never cull leaves at
// their elevated attachment independently of the foot on the ground.
grid.fill(1.63);
const palmState = {
  ...s,
  type: 0,
  bed: 0,
  landform: 0,
  islands: 0,
  treeKind: 0,
  growth: 0,
  specimen: 5,
  plantSize: 130,
};
const palm = plantMark(palmState, point(0, 0));
const stem = [];
paintPlot(palm, at, 0, (...data) => stem.push(data));
const [, , cx, , cz] = stem[1],
  len = Math.hypot(cx, cz);
const [ux, uz] = [cx / len, cz / len];
for (const offset of [1.32, 1.05, 0.51, 0.02, 0]) {
  const points = [-3, 3].map((d) => [
    offset * ux - d * uz,
    offset * uz + d * ux,
  ]);
  const paths = [
    { id: 1, width: 0.85, rail: 0, rise: 0, paving: 0, bridge: 0, points },
  ];
  const model = populate({
    s: { ...palmState, garden: [palm], paths },
    grid,
    extents,
  });
  const count = (kind) => (model.packets[kind]?.matrices.length ?? 0) / 16;
  assert.equal(
    count(10),
    15 * count(12),
    "Passaggio a " + offset + " m. Fronde e fusto devono restare insieme.",
  );
  if (offset > 1) assert.equal(count(12), 1);
  if (offset === 0) assert.equal(count(12), 0);
}
