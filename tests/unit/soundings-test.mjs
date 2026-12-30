import { cascadeField } from "../../src/water/cascades.mjs";
import assert from "node:assert/strict";
import { Matrix4, Object3D, Vector3 } from "three";
import { shoalTops, depthChart } from "../../src/water/soundings.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
import { fitsHull, readPassage, surveyPassage } from "../../src/boat/pilot.mjs";
import { helm } from "../../src/boat/helm.mjs";
import { initial } from "../../src/app/setup.mjs";

const cell = (x, z) =>
  Math.round(80 + z * 2.5) * 161 + Math.round(80 + x * 2.5);
const transform = (
  x,
  y,
  z,
  angle = 0,
  width = 1,
  height = 1,
  depth = 1,
  tilt = 0,
) => {
  const t = new Object3D();
  t.rotation.set(0, angle, tilt, "YXZ");
  t.scale.set(width, height, depth);
  t.position.set(x, y, z);
  t.updateMatrix();
  return t.matrix.toArray();
};
const packets = (...poses) => [{ matrices: new Float32Array(poses.flat()) }];
// An inclined triangular rock, y=0.25*x-1, crosses many complete cells.
// Its box mistakenly closes the passage at the low end.
const plane = [
  { points: new Float32Array([-8, -3, -5, 8, 1, -5, -8, -3, 11]) },
];
const obstacle = packets(transform(0, 0, 0));
const field = shoalTops(obstacle, plane);
for (let z = -4; z <= 3; z++) {
  for (let x = -7; x <= 7; x++) {
    const c = cell(x, z),
      center = ((c % 161) - 80) * 0.4,
      expected = (center + 0.2) * 0.25 - 1;
    if (x + z < 2) assert(Math.abs(field[c] - expected) < 0.00001, "scarpa");
    else if (x + z > 4) assert.equal(field[c], -60);
  }
}
const wall = [{ points: new Float32Array([0, 2, -3, 0, -1, -3, 0, 0, 3]) }];
const edge = shoalTops(obstacle, wall);
assert(Math.abs(edge[cell(0, 0)] - 1.066667) < 1e-5);
assert.equal(edge[cell(0.4, 0)], -60);
const post = shoalTops([], [], [[1.7, -8.8, 0.29, 1.3]]);
assert.equal(post[cell(1.7, -8.8)], 64);

// Independently interpolate many points on the actual mesh surfaces.
// A reported summit can never lie below any of these samples.
const { solids } = surveyForms({ bed: 3, round: 66 });
const vertex = new Vector3(),
  u = new Vector3(),
  v = new Vector3(),
  w = new Vector3();
let samples = 0;
for (const shape of solids.filter(Boolean)) {
  for (let n = 0; n < 3; n++) {
    const m = packets(
      transform(
        0.153,
        -1.7,
        -0.64,
        1.144 * n,
        1.231 + n,
        2.77,
        0.67,
        0.42 * n - 0.08,
      ),
    );
    const matrix = new Matrix4().fromArray(m[0].matrices);
    const tops = shoalTops(m, [shape]);
    const pos = (i, v) =>
      v
        .fromArray(shape.points, (shape.indices ? shape.indices[i] : i) * 3)
        .applyMatrix4(matrix);
    for (
      let i = 0;
      i < (shape.indices?.length ?? shape.points.length / 3);
      i += 3
    ) {
      pos(i, u);
      pos(i + 1, v);
      pos(i + 2, w);
      for (let j = 0; j <= 5; j++)
        for (let k = 0; k <= 5 - j; k++) {
          vertex
            .copy(u)
            .multiplyScalar(j / 5)
            .addScaledVector(v, k / 5)
            .addScaledVector(w, 1 - (j + k) / 5);
          assert(tops[cell(vertex.x, vertex.z)] >= vertex.y - 0.00001);
          samples++;
        }
    }
  }
}

const cache = new WeakMap();
const rock = solids[0],
  forms = [rock];
const poses = [
  transform(-6, -0.9, 1, 1.4, 2.5, 0.9, 1.13),
  transform(-6, -1.45, 12),
  transform(7, -1.18, 7),
  transform(4, -1.5, 2, 0.77, 11, 2, 4),
];
for (const set of [
  poses,
  [...poses].reverse(),
  poses.slice(1),
  [poses[3], poses[0]],
  [],
  poses,
]) {
  const batch = packets(...set);
  const a = shoalTops(batch, forms, [], cache);
  const b = shoalTops(batch, forms);
  assert.deepEqual(a, b);
  structuredClone(batch, { transfer: [batch[0].matrices.buffer, a.buffer] });
}

const water = new Float32Array(161 * 161 * 4).fill(-7),
  original = water.slice();
const corrected = depthChart();
const reef = shoalTops(packets(transform(0, -1.2, 0, 0, 2, 2, 2)), forms);
const clear = () => false;
assert(fitsHull(water, clear, 0, 0, 0));
assert(!fitsHull(corrected(water, 0, reef, 0), clear, 0, 0, 0));
assert(fitsHull(corrected(water, 1, reef, 1.6), clear, 0, 0, 0));
assert.deepEqual(water, original);
water[cell(0, 0) * 4] = -0.45;
assert(!fitsHull(corrected(water, 2, reef, 1.6), clear, 0, 0, 0));
water.set(original);

// Add a solid right on the route while steering, without moving the bed.
// A late stale reply is covered in navigation-test.mjs.
const s = { ...initial, boatMode: 2, knots: 5, mooring: [0, 0, 0] };
let tops = shoalTops([], []),
  stage = 0;
const sound = () => corrected(water, 0, tops, 0);
const run = helm((job) => run.receive(surveyPassage(job)), sound, clear);
const trace = surveyPassage({
  world: s,
  water,
  from: { x: 0, z: 0, a: 0 },
}).plan;
const target = readPassage(trace)(15);
let stop = false;
for (let i = 0; i < 1000; i++) {
  if (i === 90) {
    tops = shoalTops(
      packets(transform(target.x, -1.1, target.z, 1.38, 1.8, 1.5, 2)),
      forms,
    );
    stage++;
    assert(
      !surveyPassage({ world: s, water: sound(), existing: trace }).retain,
    );
  }
  const motion = run.tick(0.025, s, stage);
  assert(motion.active);
  stop ||= motion.status === "braking";
  assert(fitsHull(sound(), clear, motion.x, motion.z, motion.a));
}
assert(stop && run.travel() > 29);
assert.deepEqual(water, original);
console.log(
  "Chiglia e ostacoli ·",
  samples,
  "punti, quote, piloni, matrici riordinate, marea, rotta ricalcolata. Metri percorsi",
  run.travel().toFixed(2),
);

// A lake cut into land above sea level. The low notch spills over the
// north dam, the other banks keep the vessel inside the reservoir.
{
  const side = 161;
  const bed = new Float32Array(side * side).fill(-5);
  const sea = 1.25;
  const terrain = new Float32Array(4 * bed.length);
  for (let i = 0; i < bed.length; i++) {
    const x = (i % side) - 80,
      z = Math.floor(i / side) - 80;
    const ring = Math.max(Math.abs(x), Math.abs(z));
    if (ring < 49) bed[i] = 0.5;
    else if (ring === 49) bed[i] = z === -49 && Math.abs(x) < 4 ? 3.8 : 5.4;
    terrain[4 * i] = bed[i];
  }
  const { map, falls } = cascadeField(bed, [[6.4, 8.8, 2950]]);
  const high = map[4 * cell(0, 0)];
  assert(high > 3.8 && high < 4.6 && falls.length > 0);
  const survey = depthChart();
  let rocks = shoalTops([], []);
  const chart = () => survey(terrain, 0, rocks, sea, map);
  assert(!fitsHull(survey(terrain, 0, rocks, sea), clear, 0, 0, 0));
  assert(fitsHull(survey(terrain, 0, null, sea, map), clear, 0, 0, 0));
  assert(fitsHull(chart(), clear, 0, 0, 0));
  assert(!fitsHull(chart(), clear, 0, -19.6, Math.PI / 2));
  assert.equal(chart()[4 * cell(0, 0)], 0.5 - high);
  assert.equal(chart()[4 * cell(0, -29)], -5);
  const source = { ...s, mooring: [-5.2, -4.8, 0.73], knots: 5.5 };
  const pilot = helm((job) => pilot.receive(surveyPassage(job)), chart, clear);
  let previous,
    distance = 0,
    braking = false,
    resumed = false;
  for (let i = 0; i < 1800; i++) {
    if (i === 210) {
      const { plan, distance } = pilot.passage();
      const p = readPassage(plan)(distance + 12);
      rocks = shoalTops(
        packets(transform(p.x, sea + high - 0.35, p.z, 0.47, 1.8, 1.2, 1.6)),
        forms,
      );
      assert(!fitsHull(chart(), clear, p.x, p.z, p.a));
      assert(
        !surveyPassage({
          world: source,
          water: chart(),
          existing: plan,
          distance,
        }).retain,
      );
    }
    const now = pilot.tick(1 / 60, source, Number(i >= 210));
    assert(now.active && fitsHull(chart(), clear, now.x, now.z, now.a));
    assert.equal(map[4 * cell(now.x, now.z)], high);
    if (previous) {
      const chord = Math.hypot(now.x - previous.x, now.z - previous.z);
      assert(chord < 0.05);
      distance += chord;
    }
    braking ||= now.status === "braking";
    resumed ||= braking && now.status === "cruise" && now.speed > 1;
    previous = now;
  }
  assert(braking && resumed);
  assert(distance > 40 && Math.abs(distance - pilot.travel()) < 0.01);
  console.log(
    "Lago pensile · quota sul mare",
    high.toFixed(2),
    "m · frenata e ripresa in 30 s",
    distance.toFixed(2),
    "m",
  );

  // A step between two otherwise deep cells blocks either approach, even
  // if one stage is sea. Edges must not wrap into the next or last row.
  const deep = new Float32Array(terrain.length).fill(-5);
  for (const axis of [0, 1]) {
    const split = new Float32Array(deep.length);
    for (let i = 0; i < bed.length; i++) {
      const column = axis ? Math.floor(i / side) : i % side;
      split[i * 4] = column < 80 ? 3 : 0;
    }
    const result = survey(deep, 1, rocks, sea, split);
    for (const n of [79, 80]) assert(result[4 * (axis ? n * side : n)] >= 0);
    for (const i of [0, side - 1, side * (side - 1), side * side - 1])
      assert.equal(result[i * 4], -5 - split[i * 4]);
  }
}
