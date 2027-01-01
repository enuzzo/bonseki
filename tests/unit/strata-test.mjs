// A coast of upright beds: it covers what is steep, never sinks under it, stays
// inside the plate, leaves the level ground alone, and shows ribs on every side.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bookOf, charts, learnBook } from "../../src/land/strata.mjs";
import { macigno, rocks } from "../../src/land/lithology.mjs";
import { clad } from "../../src/land/cladding.mjs";
import { plate } from "../../src/land/plate.mjs";

const p = plate({ width: 40, length: 40 });
const s = {
  width: 40,
  length: 40,
  level: 0,
  seed: 3,
  rock: rocks.indexOf(macigno),
  houses: [],
  faces: [],
};
// A block with a level top and four steep sides, in the sea.
const ground = Object.assign(
  (x, z) =>
    Math.max(-3, Math.min(9, 9 - 3 * (Math.max(Math.abs(x), Math.abs(z)) - 9))),
  { plate: p },
);
assert.equal(clad(s, ground).mesh, null, "bare ground without its photograph");

const file = readFileSync(
  new URL("../../src/land/scans/macigno.bin", import.meta.url),
);
const book = learnBook(
  "macigno",
  file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
);
assert.equal(bookOf("macigno"), book);
assert.equal(book.count, 2);
for (let i = 0; i < 400; i++) {
  const r = book.relief(i * 0.137 - 20, i * 0.071 - 9);
  assert(r >= 0 && r <= 1);
}
// Mirrored upwards: no step where one square ends and the next begins.
for (let u = 0; u < 2; u += 0.03)
  for (const v of [-1, 0, 1, 2])
    assert(
      Math.abs(book.relief(u, v - 1e-4) - book.relief(u, v + 1e-4)) < 0.02,
    );

const rock = clad(s, ground),
  { position: P, normal: N, uv, tone, wear, index } = rock.mesh,
  n = P.length / 3;
for (const a of [P, N, uv, tone, wear]) assert(a.every(Number.isFinite));
assert(index.every((i) => i < n));
assert(index.length / 3 < 150000, "too many triangles: " + index.length / 3);
const sides = new Set();
let sunk = 0;
for (let i = 0; i < n; i++) {
  const [x, y, z] = P.subarray(3 * i, 3 * i + 3);
  assert(Math.abs(x) <= p.hx && Math.abs(z) <= p.hz);
  const r = Math.max(Math.abs(x), Math.abs(z));
  assert(r > 7, "rock on the level top");
  if (r > 9.6 && r < 11.5) {
    if (y < ground(x, z) - 0.05) sunk++;
    sides.add(
      Math.abs(x) > Math.abs(z) ? Math.sign(x) + "x" : Math.sign(z) + "z",
    );
  }
}
assert.equal(sides.size, 4);
assert(sunk < 0.01 * n, `${sunk} of ${n} points lie under the ground`);
assert.deepEqual(clad(s, ground).mesh.position, P);

// Whatever way a face looks, one of the two readings crosses it well.
const [a, b] = charts(macigno);
for (let t = 0; t < 6.3; t += 0.1) {
  const across = ([x, , z]) => Math.abs(x * Math.sin(t) - z * Math.cos(t));
  assert(Math.max(across(a), across(b)) > 0.7);
}
console.log("Strati in piedi · " + index.length / 3 + " triangoli");
