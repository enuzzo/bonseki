import { strict as assert } from "node:assert";
import { Matrix4, Vector3 } from "three";
import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { populate, gridSampler } from "../../src/land/populate.mjs";
import { ribbonRosette } from "../../src/reef/eelgrass.mjs";
const g = ribbonRosette();
assert(g.attributes.normal.array.every(Number.isFinite));
const box = g.boundingBox;
const extents = Array.from({ length: treeStart + treeForms }, () => [
  -0.5, -0.5, -0.5, 0.5, 0.5, 0.5,
]);
extents[2] = [...box.min.toArray(), ...box.max.toArray()];
const t = new Vector3(),
  m = new Matrix4();
let max = 0,
  total = 0;
for (const seed of [1, 6, 9, 47]) {
  const s = {
    type: 3,
    bed: 3,
    seed,
    depth: 3.5,
    relief: 5.5,
    density: 61,
    round: 74,
    level: seed === 47 ? -0.47 : 0,
    islands: 2,
  };
  const grid = Float32Array.from({ length: 161 ** 2 }, (_, i) =>
    elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
  );
  const h = gridSampler(grid);
  const at = (reeds) => populate({ s: { ...s, reeds }, grid, extents });
  const none = at(0),
    part = at(33),
    full = at(100);
  assert(!none.packets[2]);
  for (let i = 0; i < extents.length; i++)
    if (i !== 2)
      assert.deepEqual(
        none.packets[i],
        full.packets[i],
        "La densità delle erbe sposta anche gli altri oggetti",
      );
  const stand = full.packets[2],
    a = stand.matrices,
    covered = new Set();
  assert(stand.dry === 0);
  for (let i = 0; i < a.length; i += 16) {
    m.fromArray(a, i);
    const x = a[i + 12],
      y = a[i + 13],
      z = a[i + 14];
    assert(Math.abs(y - h(x, z) + 0.022) < 0.00001);
    covered.add(x + "/" + z);
    for (let j = 0; j < g.attributes.position.count; j++) {
      t.fromBufferAttribute(g.attributes.position, j).applyMatrix4(m);
      assert(t.y < s.level);
      total++;
    }
  }
  const b = part.packets[2].matrices;
  for (let i = 0; i < b.length; i += 16)
    assert(covered.has(b[i + 12] + "/" + b[i + 14]));
  assert(b.length < a.length && b.length > 0);
  console.log("Lago", seed, "33%", b.length / 16, "100%", a.length / 16);
  max = Math.max(max, a.length / 16);
}
console.log("Rosette", max, "vertici controllati", total);
