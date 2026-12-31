import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import { strict as assert } from "node:assert";
import {
  gridSampler,
  populate,
  populationBuffers,
} from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
const grid = new Float32Array(161 ** 2);
const sample = gridSampler(grid);
grid.set([1, 4]);
grid[161] = 3;
grid[162] = 9;
assert(Math.abs(sample(-31.9, -31.9) - 2.25) < 1e-6);
assert(Math.abs(sample(-31.7, -31.7) - 6.25) < 1e-6);
assert(sample(-36, -42) === 1);
for (const type of [0, 2, 3, 4]) {
  const s = {
    type,
    bed: type,
    seed: 1,
    depth: 9,
    level: 0,
    landform: type === 2 ? 1 : 0,
    relief: 6,
    rockiness: 71,
    growth: 74,
    islands: 2,
    density: 61,
    round: 75,
  };
  for (let j = 0; j <= 160; j++)
    for (let i = 0; i <= 160; i++)
      grid[i + j * 161] = elevation(s, 0.4 * i - 32, 0.4 * j - 32);
  const extents = Array.from({ length: treeStart + treeForms }, () => [
    -0.5, -0.5, -0.5, 0.5, 0.5, 0.5,
  ]);
  const make = () => populate({ s, grid, extents });
  const packet = make(),
    list = populationBuffers(packet);
  const delivered = structuredClone(packet, { transfer: list });
  assert(list.every((b) => b.byteLength === 0));
  const replay = make();
  assert.deepEqual(delivered, replay);
  assert(delivered.obstacles.length === grid.length);
  assert(delivered.footprints.length === 1024 ** 2);
  assert(delivered.footprints.some((x) => x > 160));
  let objects = 0;
  for (const p of delivered.packets) {
    if (!p) continue;
    const count = p.colors.length / 3;
    assert.equal(p.matrices.length, 16 * count);
    assert(p.dry <= count && p.dry >= 0);
    for (let i = 0; i < count; i++) {
      const m = p.matrices.slice(i * 16, i * 16 + 16);
      assert(m.every(Number.isFinite));
      const top =
        m[13] + 0.5 * (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9]));
      if (Math.abs(top + 0.001) > 1e-4) assert.equal(top >= -0.001, i < p.dry);
    }
    objects += count;
  }
  console.log(
    "popolamento",
    type,
    objects,
    "istanze",
    replay.packets.filter(Boolean).length,
    "gruppi",
  );
}
