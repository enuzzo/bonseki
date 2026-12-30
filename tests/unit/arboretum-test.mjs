import { strict as assert } from "node:assert";
import { elevation } from "../../src/land/bathymetry.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { treeGeometry } from "../../src/plants/tree.mjs";
import {
  wildTrees,
  treeForms,
  treeStart,
  formsPerSpecies,
} from "../../src/plants/arboretum.mjs";

let vertices = 0,
  trees = 0;
for (let i = 0; i < treeForms; i++) {
  const shape = treeGeometry(i);
  const { position, normal, color, uv, bud } = shape.attributes;
  assert(shape.index.array.every((j) => j < position.count));
  for (const attr of [normal, color, uv, bud, position]) {
    assert.equal(attr.count, position.count);
    assert(attr.array.every(Number.isFinite));
  }
  assert(uv.array.every((v) => v > 0 && v < 1));
  for (let k = 0; k < position.count; k++) {
    const n = Math.hypot(normal.getX(k), normal.getY(k), normal.getZ(k));
    assert(Math.abs(n - 1) < 1e-5);
  }
  const bounds = shape.boundingBox;
  assert(bounds.min.y < -0.01 && bounds.max.y > 0.83 && bounds.max.y < 1.38);
  const again = treeGeometry(i);
  assert.deepEqual(again.getAttribute("position").array, position.array);
  vertices += position.count;
}
for (const type of [2, 3, 4]) {
  for (const seed of [1, 5, 19, 40]) {
    const s = {
      type,
      bed: type,
      seed,
      level: 0,
      depth: 7,
      relief: 9,
      islands: 2,
      landform: type === 4 ? 4 : type - 1,
      marks: [],
    };
    const grid = Float32Array.from({ length: 161 * 161 }, (_, i) =>
      elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
    );
    const read = gridSampler(grid);
    for (const treeKind of [0, 1, 2, 3, 4, 5]) {
      const at = (growth) => wildTrees({ ...s, treeKind, growth }, read);
      assert.equal(at(0).length, 0);
      const full = at(100);
      for (const g of [1, 28, 51, 74]) {
        const rank = at(g);
        assert.deepEqual(rank, full.slice(0, rank.length));
      }
      for (const p of full) {
        const { x, y, z, form, kind } = p;
        assert.equal(read(x, z), y);
        assert.equal(
          kind,
          1 + Math.floor((form - treeStart) / formsPerSpecies),
        );
        assert(!treeKind || kind === treeKind);
        assert(Math.max(Math.abs(x), Math.abs(z)) < 32 && y > s.level + 0.4);
        for (const q of full)
          if (q !== p)
            assert(
              Math.hypot(q.x - x, q.z - z) >
                0.82 + (p.size + q.size) * 0.59 - 1e-5,
            );
        trees++;
      }
    }
  }
}
assert(trees > 750);
console.log("Chiome", { treeForms, vertices, trees });
