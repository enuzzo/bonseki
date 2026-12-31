// Scanned rock laid on the ground: true lengths, no holes in the numbers, a
// level shelf in front of a house, and nothing at all for the other places.
import assert from "node:assert/strict";
import { faceLimit } from "../../src/land/lithology.mjs";
import { readFileSync } from "node:fs";
import { learnFaces, facesOf } from "../../src/land/scans.mjs";
import { clad, shelf } from "../../src/land/cladding.mjs";
import { cliffHouse } from "../../src/places/scogliera.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { frame } from "../../src/streets/lot.mjs";

const s = readState(cliffHouse()),
  p = plate(s);
const grid = Float32Array.from({ length: p.size }, (_, k) =>
  elevation(s, p.x(k % p.nx), p.z(Math.floor(k / p.nx))),
);
const ground = gridSampler(grid, p);

// Without the scan the place still opens, on bare ground.
assert.equal(clad(s, ground).mesh, null);

const file = readFileSync(
  new URL("../../src/land/scans/granite.bin", import.meta.url),
);
const faces = learnFaces(
  "granite",
  file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
);
assert.equal(faces, facesOf("granite"));
assert.equal(faces.length, 2);
for (const f of faces) {
  assert.equal(f.position.length, 3 * f.rim.length);
  assert.equal(f.uv.length, 2 * f.rim.length);
  assert(f.index.every((i) => i < f.rim.length));
}

const rock = clad(s, ground);
const { position: P, normal: N, uv, tone, wear, index } = rock.mesh,
  n = P.length / 3;
for (const a of [P, N, uv, tone, wear]) assert(a.every(Number.isFinite));
assert.deepEqual(
  [N, uv, tone, wear].map((a) => a.length / n),
  [3, 2, 2, 4],
);
assert(index.every((i) => i < n));
assert(index.length / 3 < 300000, "too many triangles: " + index.length / 3);
for (let i = 0; i < n; i++)
  assert(Math.abs(P[3 * i]) <= p.hx && Math.abs(P[3 * i + 2]) <= p.hz);

// The same place twice is the same rock.
assert.deepEqual(clad(s, ground).mesh.position, P);

// Level where people walk around the house, natural boulders on the brink.
const [h] = s.houses,
  { local } = frame(h),
  floor = ground(h.x, h.z);
let near = 0,
  tallest = 0;
for (let i = 0; i < n; i++) {
  const [a, b] = local(P[3 * i], P[3 * i + 2]);
  const away = Math.hypot(
    Math.max(0, Math.abs(a) - h.w / 2),
    Math.max(0, Math.abs(b) - h.d / 2),
  );
  if (away > shelf.free || P[3 * i] < h.x) continue;
  near++;
  const over = P[3 * i + 1] - Math.max(floor, ground(P[3 * i], P[3 * i + 2]));
  tallest = Math.max(tallest, over);
  if (away > shelf.level) {
    assert(over < shelf.brink + 0.35, `boulder ${over.toFixed(2)} m tall`);
    continue;
  }
  assert(
    P[3 * i + 1] < Math.max(floor, ground(P[3 * i], P[3 * i + 2])) + 0.35,
    `rock ${(P[3 * i + 1] - floor).toFixed(2)} m above the floor`,
  );
}
assert(near > 500, "the house stands on rock");
assert(tallest > 0.4, "the brink was swept clean");

// On flat ground a face keeps its size: a slope must not stretch it either.
const one = { ...s, houses: [], faces: [[1, 0, 0, 0, 1, 0]] };
const span = (fn) => {
  const { mesh } = clad(one, Object.assign(fn, { plate: p }));
  let area = 0;
  const M = mesh.position;
  for (let i = 0; i < mesh.index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => 3 * mesh.index[i + k]);
    const u = [0, 1, 2].map((k) => M[b + k] - M[a + k]),
      v = [0, 1, 2].map((k) => M[c + k] - M[a + k]);
    area +=
      Math.hypot(
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ) / 2;
  }
  return area;
};
const flat = span(() => 5),
  slope = span((x) => 5 + x);
assert(Math.abs(slope / flat - 1) < 0.08, `area ${slope / flat}`);

// A saved project keeps its faces, and refuses what is not one.
assert.deepEqual(readState({ ...s }).faces, s.faces);
assert.throws(() => readState({ ...s, faces: [[7, 0, 0, 0, 1, 0]] }));
assert.throws(() =>
  readState({ ...s, faces: Array(faceLimit + 1).fill([1, 0, 0, 0, 1, 0]) }),
);
const { faces: laid, ...older } = s;
assert(laid.length > 0);
assert.deepEqual(readState(older).faces, []);
console.log("Roccia scansionata · " + index.length / 3 + " triangoli");
