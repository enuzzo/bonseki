import { riverSurface } from "../../src/water/river.mjs";
import { current } from "../../src/water/current.mjs";
import assert from "node:assert/strict";
const n = 161;
for (const depth of [1, 4, 12]) {
  const bed = Float32Array.from({ length: n * n }, (_, i) => {
    const x = (i % n) * 0.4 - 32,
      z = Math.floor(i / n) * 0.4 - 32;
    return Math.max(
      depth * (((x + 4 * Math.sin(z * 0.16)) / 17) ** 2 - 1),
      1.3 - 0.16 * ((x - 6) ** 2 + (z + 8) ** 2),
    );
  });
  const { result, minQ, maxQ, steps, residual } = current(bed);
  console.log({ depth, minQ, maxQ, steps, residual });
  assert.ok(minQ > 0 && maxQ / minQ < 1.01);
  const surface = riverSurface(result);
  for (const t of [0, 0.5, 1.8, 4.7, 8.2, 12.5]) {
    const { weights, data } = surface.advance(t);
    let volume = 0,
      low = 1;
    for (let i = 0; i < n * n; i++) {
      if (bed[i] >= 0) continue;
      const j = 4 * i;
      const dh = 0.28 * weights.reduce((sum, w, k) => sum + w * data[j + k], 0);
      low = Math.min(low, 1 - dh / bed[i]);
      volume +=
        dh *
        0.16 *
        (i % n === 0 || i % n === n - 1 ? 0.5 : 1) *
        (i < n || i >= n * n - n ? 0.5 : 1);
    }
    assert.ok(
      low > 0.77 && Math.abs(volume) < 0.001,
      JSON.stringify({ volume, low }),
    );
  }
}
console.log("OK");
