import { strict as assert } from "node:assert";
import { meadow } from "../../src/plants/meadow.mjs";
import { growMeadow } from "../../src/plants/undergrowth.mjs";
import { wildTrees } from "../../src/plants/arboretum.mjs";
import { gridSampler, populate } from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";

for (const kind of ["aster", "sedge", "fern"]) {
  const a = meadow(kind),
    b = meadow(kind);
  const { position, normal, color } = a.attributes;
  assert.equal(position.count, normal.count);
  assert.equal(position.count, color.count);
  assert.deepEqual(position.array, b.attributes.position.array);
  for (const attr of [position, normal, color])
    assert(attr.array.every(Number.isFinite));
  assert(a.index.array.every((i) => i < position.count));
  a.computeBoundingBox();
  assert(a.boundingBox.min.y < 0 && a.boundingBox.max.y > 0);
  console.log(kind, "triangoli", a.index.count / 3);
  if (kind === "sedge") {
    const distant = meadow(kind, true);
    assert(a.index.count <= 500 * 3 && distant.index.count <= 160 * 3);
    for (const attr of Object.values(distant.attributes))
      assert(attr.array.every(Number.isFinite));
    assert(
      distant.index.array.every((i) => i < distant.attributes.position.count),
    );
    console.log("In lontananza", distant.index.count / 3);
  }
}
const extents = Array.from({ length: 33 }, () => [-1, -1, -1, 1, 1, 1]);
const grid = new Float32Array(161 ** 2);
const at = gridSampler(grid);
for (const [type, landform, depth, relief] of [
  [4, 4, 4, 6],
  [4, 0, 4, 4],
  [3, 2, 12, 11.5],
  [2, 1, 13, 9],
]) {
  const total = [0, 0, 0, 0, 0];
  let peak = 0;
  for (const seed of [1, 5, 7, 9]) {
    const s = {
      type,
      bed: type,
      level: 0,
      depth,
      relief,
      growth: 74,
      seed,
      landform,
      islands: 2,
      rockiness: 64,
      density: 61,
      round: 75,
    };
    for (let i = 0; i < grid.length; i++)
      grid[i] = elevation(
        s,
        0.4 * (i % 161) - 32,
        0.4 * Math.floor(i / 161) - 32,
      );
    const trees = wildTrees(s, at);
    const scatter = (extras = {}, block) => {
      const groups = [];
      growMeadow(
        { ...s, ...extras },
        at,
        trees,
        (...data) => groups.push(data),
        block,
      );
      return groups;
    };
    const group = scatter();
    const keys = [1, 9, 11, 13, 14];
    for (const [form, c, x, y, z, w, h, d] of group) {
      assert(Math.abs(at(x, z) - (y + h * 0.008)) < 0.00001);
      assert(
        y + h * 0.008 >= 0.0219 && Math.max(Math.abs(x), Math.abs(z)) < 32,
      );
      assert(w > 0 && h > 0 && d > 0 && c > 0 && keys.includes(form));
      total[keys.indexOf(form)]++;
    }
    assert.equal(scatter({ growth: 0 }).length, 0);
    assert.equal(scatter({}, () => true).length, 0);
    assert.equal(scatter({ bloom: 0 }).filter((x) => x[0] === 1).length, 0);
    const high = scatter({ bloom: 100 })
      .filter((x) => x[0] === 1)
      .map((x) => x[2]);
    assert(group.filter((x) => x[0] === 1).every((x) => high.includes(x[2])));
    const a = populate({ s: { ...s, bloom: 0 }, grid, extents });
    const b = populate({ s: { ...s, bloom: 100 }, grid, extents });
    assert.deepEqual(a.boulders, b.boulders);
    assert.deepEqual(a.obstacles, b.obstacles);
    for (let i = 0; i < 33; i++)
      if (!keys.includes(i)) assert.deepEqual(a.packets[i], b.packets[i]);
    peak = Math.max(peak, group.length);
  }
  console.log(
    "profilo",
    landform,
    "fiori, carici, felci, erbe basse e graminacee",
    total,
    "picco",
    peak,
  );
}
