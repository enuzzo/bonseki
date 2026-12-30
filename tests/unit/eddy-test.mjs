import { wakeMap } from "../../src/water/eddy.mjs";
import { strict as assert } from "node:assert";
// Independent fields. Bulk velocity is preserved while surface flow
// decelerates at the lee and accelerates along the shoulders.
for (const [ax, az] of [
  [0, -1],
  [0, 1],
  [1, 0],
  [-1, 0],
]) {
  const n = 161,
    flow = new Float32Array(4 * n * n),
    bed = new Float32Array(flow.length);
  for (let i = 0; i < flow.length; i += 4) {
    flow.set([ax, az, 8, 2], i);
    bed.set([-2, 0.7, 0, 0], i);
  }
  const bulk = flow.slice(),
    raw = bed.slice();
  function at(i, j) {
    const k = 4 * (80 + i * ax - j * az + (80 + i * az + j * ax) * n);
    return [
      1 + bed[k + 2] * ax + bed[k + 3] * az,
      bed[k + 3] * ax - bed[k + 2] * az,
    ];
  }
  const rock = [0, 0, 1.6, 0.1];
  const { active, altered } = wakeMap(bed, flow, [rock]);
  assert.equal(active, 1);
  assert(altered > 50);
  assert.deepEqual(bulk, flow);
  assert(at(3, 0)[0] < 0.15);
  assert(at(3, 4)[0] > 1.28);
  assert(at(-2, 2)[1] > 0.12 && at(-2, -2)[1] < -0.12);
  assert(at(4, 2)[1] < -0.12 && at(4, -2)[1] > 0.12);
  assert(at(12, 0)[0] > 0.95);
  for (let i = 0; i < bed.length; i += 4) {
    assert.equal(bed[i], raw[i]);
    assert.equal(bed[i + 1], raw[i + 1]);
  }
  console.log(
    ax,
    az,
    altered,
    [at(-2, 2), at(3, 0), at(3, 4), at(12, 0)].map((p) =>
      p.map((x) => +x.toFixed(3)),
    ),
  );
  wakeMap(bed, flow, [[0, 0, 1.6, -0.65]]);
  assert(at(3, 0)[0] > 0.6 && at(3, 0)[0] < 1);
  wakeMap(bed, flow, [[0, 0, 1.6, -1.7]]);
  assert.deepEqual(bed, raw);
  flow.set([0, 0, 0, 0], 4 * (80 + 80 * n));
  wakeMap(bed, flow, [
    [0, 0.44, 1, 0.2],
    [-31.95, 31.9, 1, 0.4],
    [31.9, -31.97, 1, 0.3],
  ]);
  assert(bed.every(Number.isFinite));
  assert(at(0, 0)[0] === 1 && at(0, 0)[1] === 0);
  wakeMap(bed, null, []);
  assert.deepEqual(bed, raw);
}
