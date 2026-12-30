import assert from "node:assert/strict";
import { forra } from "../../src/places/forra.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { cascadeField } from "../../src/water/cascades.mjs";
import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import { populate, populationBuffers } from "../../src/land/populate.mjs";
const gorge = forra.state;
function sculpt(seed) {
  const base = { ...gorge, seed };
  return Float32Array.from({ length: 161 ** 2 }, (_, i) => {
    const x = (i % 161) * 0.4 - 32,
      z = Math.floor(i / 161) * 0.4 - 32;
    let h = Math.fround(elevation(base, Math.fround(x), Math.fround(z)));
    for (const [a, b, r, , tool, power, soft, alt] of gorge.marks) {
      if (tool !== 4) continue;
      const t = Math.max(
        0,
        Math.min(1, (1 - Math.hypot(x - a, z - b) / r) / soft),
      );
      h = Math.fround(h + (alt - h) * power * t * t * (3 - 2 * t));
    }
    return h;
  });
}
const extents = Array.from({ length: treeStart + treeForms }, () => [
  -0.5, -0.5, -0.5, 0.5, 0.5, 0.5,
]);
function bank(heights, flow, seed, swap = false, growth = gorge.growth) {
  const springs = gorge.springs.map(([x, z, q], i) => [x, z, i ? q : flow]);
  if (swap) springs.reverse();
  const s = { ...gorge, springs, seed, growth };
  const banks = new Float32Array(4 * heights.length);
  const basin = cascadeField(
    heights.map((y) => y - s.level),
    springs,
    banks,
  );
  const packet = populate({
    s,
    grid: heights,
    extents,
    cascade: basin.map,
    banks,
  });
  const buffers = populationBuffers(packet);
  assert(!buffers.includes(banks.buffer));
  assert(buffers.includes(packet.exposure.buffer));
  for (const p of packet.packets)
    if (p?.moss) assert(buffers.includes(p.moss.buffer));
  const { exposure, packets, footprints, treeCount } = structuredClone(packet, {
    transfer: buffers,
  });
  assert.equal(exposure.length, 161 * 161);
  assert(exposure.includes(0) && exposure.includes(255));
  assert(exposure.some((x) => x > 0 && x < 255));
  assert.equal(exposure[0], 0);
  assert.equal(exposure.at(-1), 0);
  return { packets, exposure, footprints, treeCount, basin };
}
for (const seed of [gorge.seed, 802917]) {
  const heights = sculpt(seed);
  const hi = bank(heights, 5000, seed);
  const marked = [];
  hi.packets.forEach((p, i) => {
    if (!p?.moss) return;
    marked.push(i);
    assert.equal(p.moss.length, p.colors.length / 3);
    assert.equal(p.matrices.length, 16 * p.moss.length);
    assert(p.moss.includes(1));
    assert(p.moss.includes(0));
    for (let j = 0; j < p.moss.length; j++) {
      if (!p.moss[j]) continue;
      assert.equal(p.moss[j], 1);
      // At its final dry-first index the instance must be a short,
      // green cushion. A shifted bit would colour the gravel too.
      const m = p.matrices;
      assert(
        Math.hypot(m[16 * j + 4], m[16 * j + 5], m[16 * j + 6]) <= 0.210001,
      );
      assert(p.colors[3 * j + 1] > p.colors[3 * j + 2]);
    }
  });
  assert.deepEqual(marked, [3, 4, 5]);
  const bare = bank(heights, 5000, seed, false, 0);
  assert(!bare.packets.some((p) => p?.moss));
  let count = 0;
  for (const p of hi.packets.slice(15, 21)) {
    if (!p) continue;
    assert(p.matrices.every(Number.isFinite));
    count += p.matrices.length / 16;
  }
  assert(count > 0);
  for (const flow of [10, 500, 3200]) {
    const low = bank(heights, flow, seed, flow === 500);
    assert.deepEqual(hi.packets, low.packets);
    assert.deepEqual(hi.exposure, low.exposure);
    assert.deepEqual(hi.footprints, low.footprints);
    assert.equal(hi.treeCount, low.treeCount);
    assert.notDeepEqual(hi.basin.map, low.basin.map);
    assert(hi.basin.outflow > low.basin.outflow);
  }
  console.log(
    "Seme",
    seed,
    "·",
    count,
    "istanze di pietra. Matrici, colori, ombre di contatto e alberi identici da 10 a 5000 L/s.",
  );
}

const dry = populate({
  s: { ...gorge, springs: [] },
  grid: sculpt(gorge.seed),
  extents,
});
assert.equal(dry.exposure, undefined);
assert(!dry.packets.some((p) => p?.moss));
assert.notDeepEqual(sculpt(gorge.seed), sculpt(802917));
console.log(
  "Due rilievi distinti, trasferimento della fascia incisa, nessuna fascia senza sorgenti.",
);
