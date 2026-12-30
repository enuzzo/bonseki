import assert from "node:assert/strict";
import { sediment, sedimentSize as n } from "../../src/land/sediment.mjs";

assert.equal(n & (n - 1), 0);
const data = sediment();
assert.equal(data.length, n * n * 4);
assert.deepEqual(data, sediment());

let clear = 0,
  lights = 0,
  pores = 0,
  summits = 0;
for (let k = 0; k < data.length; k += 4) {
  // Dense fines, no missing pixels. Sparse chips sit in another layer.
  assert(data[k] && data[k + 1] && data[k + 2]);
  if (data[k + 3] === 0) clear++;
  if (data[k] > 215) lights++;
  if (data[k + 2] < 48) pores++;
  if (data[k + 2] > 180) summits++;
}
const area = n * n;
assert(clear > 0.78 * area && clear < 0.94 * area);
assert(lights > 0.045 * area && lights < 0.2 * area);
assert(pores > 0.015 * area && summits > 0.06 * area);

// The same broken fragments and grains straddle opposite edges. A cut
// must look like any interior line, with no empty or duplicated border.
for (let c = 0; c < 4; c++) {
  for (const stride of [1, n]) {
    const across = n / stride;
    const jump = (i) => {
      let total = 0;
      for (let j = 0; j < n; j++) {
        const a = i * stride + j * across;
        const b = ((i + 1) % n) * stride + j * across;
        total += Math.abs(data[4 * a + c] - data[4 * b + c]);
      }
      return total;
    };
    let interior = 0;
    for (let i = 0; i < n - 1; i++) interior += jump(i);
    const ratio = jump(n - 1) / (interior / (n - 1));
    assert(
      ratio > 0.51 && ratio < 1.57,
      `cut ${stride} channel ${c} = ${ratio}`,
    );
  }
}
console.log(
  "Sedimento · due letti ripetibili, bordi continui sui quattro canali",
);
