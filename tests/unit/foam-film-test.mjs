import assert from "node:assert/strict";
import { LinearMipmapLinearFilter, RepeatWrapping } from "three";
import { foamTile } from "../../src/water/foam-tile.mjs";
import { swellPatterns } from "../../src/water/foam-film.mjs";

const size = 256,
  n = size * size;
const original = Uint8Array.from(
  { length: 4 * n },
  (_, i) => (i * 31 + 57) & 255,
);
const bytes = original.slice();
const test = foamTile();
const map = swellPatterns(bytes, true),
  dry = swellPatterns(bytes, false);
try {
  assert.equal(map.image.depth, 3);
  assert.equal(dry.image.depth, 1);
  assert.equal(map.image.width, size);
  assert.equal(map.image.height, size);
  assert.equal(map.image.data.length, 12 * n);
  assert.equal(map.minFilter, LinearMipmapLinearFilter);
  assert.equal(map.wrapS, RepeatWrapping);
  assert.equal(map.wrapT, RepeatWrapping);
  assert(map.generateMipmaps);
  assert.deepEqual(map.image.data.subarray(0, n * 4), original);
  assert.deepEqual(dry.image.data, original);
  assert.deepEqual(map.image.data.subarray(n * 4), test);
} finally {
  map.dispose();
  dry.dispose();
}

// Discontinuities across either join should be comparable to a cut in
// the interior. Coverage, separately, needs voids and solid ridges.
for (const layer of [0, 1]) {
  const at = (x, y) => test[4 * (layer * n + (x & 255) + size * (y & 255))];
  let dense = 0,
    clear = 0;
  const seams = [0, 0],
    sum = [0, 0];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const p = at(x, y);
      if (p > 220) dense++;
      if (p < 30) clear++;
      const dx = Math.abs(p - at(x - 1, y)),
        dy = Math.abs(p - at(x, y - 1));
      if (!x) seams[0] += dx;
      if (!y) seams[1] += dy;
      sum[0] += dx;
      sum[1] += dy;
    }
  for (let axis = 0; axis < 2; axis++) {
    assert(seams[axis] > sum[axis] / (size * 3));
    assert(seams[axis] < (sum[axis] * 2.2) / size);
  }
  assert(clear > n * 0.19);
  assert(dense > n * (layer ? 0.008 : 0.3));
  console.log(
    "Pellicola",
    layer,
    "zone chiare e aperture",
    dense,
    clear,
    "salto ai bordi rispetto al centro",
    seams.map((s, i) => ((s * size) / sum[i]).toFixed(2)),
  );
}
