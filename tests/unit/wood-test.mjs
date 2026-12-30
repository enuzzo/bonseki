import { boardPixels } from "../../src/buildings/woodgrain.mjs";
import assert from "node:assert/strict";
const width = 512,
  height = 314;
const slice = (kind, seed, cut) =>
  boardPixels({ kind, seed, cut, width, height, swatch: true });
let repeats = 0,
  anisotropy = Infinity;
for (const kind of [6, 7])
  for (const cut of [0, 1]) {
    const p = slice(kind, 1, cut);
    assert.deepEqual(p, slice(kind, 1, cut));
    assert.notDeepEqual(p, slice(kind, 2, cut));
    assert.notDeepEqual(p, slice(kind, 1, 1 - cut));
    assert.notDeepEqual(p, slice(kind === 6 ? 7 : 6, 1, cut));
    let sum = 0,
      q = 0,
      dx = 0,
      dy = 0;
    for (let i = 1; i < p.length; i += 4) {
      sum += p[i];
      q += p[i] * p[i];
      assert.equal(p[i + 2], 255);
      if ((i >> 2) % width) dx += Math.abs(p[i] - p[i - 4]);
      if (i > width * 4) dy += Math.abs(p[i] - p[i - width * 4]);
    }
    anisotropy = Math.min(anisotropy, dy / dx);
    const mean = (sum * 4) / p.length,
      rms = Math.sqrt((q * 4) / p.length - mean * mean);
    assert(mean > 99 && mean < 150 && rms > 8 && rms < 34);
    // A tiled board has an almost exact match at some integer offset.
    for (let lag = 4; lag < 124; lag++) {
      let distances = 0,
        n = 0;
      for (let i = 1 + width * lag * 4; i < p.length; i += 4 * 31) {
        distances += Math.abs(p[i] - p[i - lag * width * 4]);
        n++;
      }
      if (distances / n < rms * 0.61) repeats++;
    }
  }
assert(anisotropy > 1.3);
assert.equal(repeats, 0);
console.log(
  "Tavolo · 4 tagli, 480 distanze verticali senza doppioni, variazione trasversale minima",
  anisotropy.toFixed(2) + "×",
);
