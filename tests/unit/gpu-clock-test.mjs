import { strict as assert } from "node:assert";
import { gpuClock } from "../../src/render/gpu-clock.mjs";
let n = 0,
  queried = 0,
  disposed = 0,
  ready = false,
  lost = false,
  disjoint = false,
  active = null,
  value = 6725000;
const e = {
  TIME_ELAPSED_EXT: 0x88bf,
  GPU_DISJOINT_EXT: 0x8fbb,
  QUERY_COUNTER_BITS_EXT: 0x8864,
};
const gl = {
  QUERY_RESULT_AVAILABLE: 1,
  QUERY_RESULT: 2,
  CURRENT_QUERY: 3,
  getExtension: (name) =>
    name === "EXT_disjoint_timer_query_webgl2" ? e : null,
  getQuery: (kind, q) => (q === gl.CURRENT_QUERY ? active : 64),
  createQuery: () => ({ id: ++n }),
  beginQuery(k, q) {
    assert.equal(active, null);
    active = q;
  },
  endQuery() {
    assert(active);
    active = null;
  },
  deleteQuery(q) {
    assert(q);
    assert(!q.deleted);
    q.deleted = true;
    disposed++;
  },
  getParameter(k) {
    assert.equal(k, e.GPU_DISJOINT_EXT);
    return disjoint;
  },
  isContextLost: () => lost,
  getQueryParameter(q, k) {
    assert(!q.deleted);
    if (k === gl.QUERY_RESULT_AVAILABLE) return ready;
    assert(ready);
    assert(!disjoint);
    queried++;
    return value;
  },
};
const clock = gpuClock(gl);
const tick = (now, tier = 0) => {
  const ms = clock.begin(now, tier);
  clock.end();
  return ms;
};
assert.equal(tick(0), undefined);
for (let t = 0; t < 720; t += 12) assert.equal(tick(t), undefined);
assert.equal(n, 1);
ready = true;
assert.equal(tick(745), 6.725);
disjoint = true;
assert.equal(tick(777), undefined);
disjoint = false;
tick(1300);
assert.equal(tick(1320, 1), undefined);
assert.equal(queried, 1);
active = { other: true };
tick(1760);
assert.equal(active.other, true);
active = null;
assert.equal(disposed, n);
tick(2250);
clock.reset();
assert.equal(disposed, n);
ready = false;
tick(2780);
tick(4780);
assert.equal(n - disposed, 1);
clock.reset();
assert.equal(n, disposed);
const noExtension = gpuClock({
  ...gl,
  getExtension() {
    return null;
  },
});
for (let i = 0; i < 100; i++) {
  noExtension.begin(i * 100, 0);
  noExtension.end();
}
const noCounter = gpuClock({ ...gl, getQuery: () => 0 });
noCounter.begin(0, 0);
noCounter.end();
assert.equal(n, disposed);
lost = true;
tick(5000);
assert.equal(n, disposed);
lost = false;
tick(5017);
clock.reset();
assert.equal(n, disposed);
console.log(
  "Misura WebGL · una richiesta, nessuna lettura anticipata, perdita del contesto, conflitto e chiusura OK",
);
