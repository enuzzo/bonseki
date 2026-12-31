import { strict as assert } from "node:assert";
import {
  appendCurtain,
  appendSpray,
  falling,
} from "../../src/water/overfall.mjs";

const drop = {
  x: 0,
  z: 0,
  y: 5,
  footX: 0,
  footY: 2,
  footZ: -0.8,
  dx: 0,
  dz: -1,
  width: 1.9,
  q: 3.2,
};
const height = new Float32Array(4 * 161 ** 2);
for (let i = 0; i < height.length / 4; i++) {
  const x = (i % 161) - 80,
    z = Math.floor(i / 161) - 80;
  height[4 * i] = Math.max(2, 5 + Math.min(0, z + (x > 0 ? 1 : 0)) * 1.5);
}
assert(falling(drop));
assert(!falling({ ...drop, footY: 4.7 }));
assert(!falling({ ...drop, footZ: -3 }));
assert(!falling({ ...drop, width: 0.04 }));

function make(f, field = height) {
  const result = { vertices: [], uv: [], stream: [], sheet: [], indices: [] };
  result.jets = appendCurtain(result, f, field);
  return result;
}
const a = make(drop);
assert.deepEqual(a, make(drop));
assert.notDeepEqual(
  a.vertices,
  make(drop, new Float32Array(height.length)).vertices,
);
for (const [q, width] of [
  [0.01, 0.08],
  [0.5, 0.9],
  [3.2, 1.9],
  [5, 2.2],
  [160, 4.4],
]) {
  const f = { ...drop, q, width };
  const { vertices, uv, stream, sheet, indices } = make(f);
  const n = vertices.length / 3;
  assert(n > 0 && n < 16000);
  assert.equal(uv.length, 2 * n);
  assert.equal(stream.length, 4 * n);
  assert.equal(sheet.length, 2 * n);
  for (const a of [vertices, uv, stream, sheet])
    assert(a.every(Number.isFinite));
  assert(
    indices.length % 3 === 0 &&
      indices.every((i) => Number.isInteger(i) && i >= 0 && i < n),
  );
  let banks = 0,
    last;
  for (let i = 1; i < n; i++) {
    if (stream[4 * i + 1] < 0 && stream[4 * (i - 1) + 1] > 0) continue;
    assert(stream[4 * i + 1] > stream[4 * (i - 1) + 1]);
    if (uv[2 * i + 1] > 0) {
      const t = stream[4 * i + 1];
      const prev = stream[4 * (i - 1) + 1];
      const dy = vertices[3 * i + 1] - vertices[3 * (i - 1) + 1];
      assert(Math.abs(dy + 4.905 * (t * t - prev * prev)) < 1e-8);
    }
    if (uv[2 * i + 1] === 1) assert(vertices[3 * i + 1] < f.footY);
    // Every shared lip vertex before the split has the same xyz and
    // advection phase on both jets, including if only one bank projects.
    if (
      uv[2 * i + 1] === 0 &&
      sheet[2 * i] === 1 &&
      uv[2 * i] === 0 &&
      banks > 0
    ) {
      const old = vertices.slice(last, last + 3);
      assert(Math.hypot(...old.map((v, k) => v - vertices[3 * i + k])) < 1e-8);
      assert.equal(stream[4 * i + 1], 0);
    }
    if (uv[2 * i + 1] === 0 && sheet[2 * i] === 1 && uv[2 * i] === 1) {
      banks++;
      last = 3 * i;
    }
  }
  assert(banks >= 1);
}
console.log(
  "Ciglio condiviso, accelerazione, immersione, geometria e cinque portate verificati.",
);
// Isolate the receiving pool from the notched lip above. Ground at 2.05
// is dry here, whereas parts of the notched surface rise well above it.
const flat = new Float32Array(height.length);
for (let k = 0; k < flat.length; k += 4) flat[k] = 2;
function spray(f, bed, detail = 1, field = flat) {
  const { jets } = make(f);
  const out = {
    drops: [],
    launch: [],
    sizePhase: [],
    fans: { origins: [], arcs: [], uv: [], crest: [], indices: [] },
  };
  appendSpray(out, f, jets, field, bed, detail);
  return out;
}
const wet = () => 0;
const impact = spray(drop, wet);
assert.deepEqual(impact, spray(drop, wet));
assert.equal(spray(drop, () => 3, 1, height).drops.length, 0);
assert(impact.drops.length > 200);
assert(impact.fans.indices.length > 0);
assert(impact.fans.origins.length < 3 * 16000);
assert(
  spray(drop, wet, 0.25).fans.indices.length < impact.fans.indices.length / 3,
);
assert(spray(drop, wet, 0.25).drops.length < impact.drops.length / 2);
assert(
  spray({ ...drop, q: 0.01 }, wet).drops.length < impact.drops.length * 0.2,
);
const dry = spray(drop, () => 2.05);
assert.equal(dry.drops.length, 0);
assert.equal(dry.fans.indices.length, 0);
const ramp = flat.slice();
for (let i = 0; i < ramp.length; i += 4)
  if (ramp[i] === 2) ramp[i] = 2 + 0.08 * (Math.floor(i / 644) - 78) * 0.4;
const bank = (x, z) => (x < -0.65 || z < -1.65 ? 4 : 0);
for (const field of [flat, ramp]) {
  const { drops, launch, sizePhase, fans } = spray(drop, bank, 1, field);
  assert(drops.length > 60);
  for (const items of [drops, launch, sizePhase, ...Object.values(fans)])
    assert(items.every(Number.isFinite));
  for (let i = 0; i < drops.length / 3; i++) {
    const [x, y, z] = drops.slice(i * 3, i * 3 + 3);
    const [vx, up, vz, t] = launch.slice(i * 4, i * 4 + 4);
    assert(y > bank(x, z));
    assert(t > 0 && up > 0);
    if (sizePhase[2 * i] > 0.08) continue; // suspended mist
    const px = x + vx * t,
      pz = z + vz * t,
      py = y + t * up - 4.905 * t * t;
    assert(py > bank(px, pz));
    const level = field === flat ? 2 : 2 + 0.08 * (pz + 0.8);
    assert(Math.abs(py - level) < 0.044);
  }
  for (const k of new Set(fans.indices)) {
    const [x, y, z] = fans.origins.slice(3 * k, 3 * k + 3);
    const [vx, vy, vz, t] = fans.arcs.slice(4 * k, 4 * k + 4);
    assert(y > bank(x, z));
    assert(Math.abs(t * vy - 4.905 * t * t) < 1e-8);
    assert(y + fans.crest[2 * k + 1] > bank(x + vx * t, z + vz * t));
  }
}
console.log(
  "Spruzzi ripetibili, letto asciutto, portata, riva, pendenza e riduzione per molti salti verificati.",
);
