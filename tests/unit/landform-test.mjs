import { elevation } from "../../src/land/bathymetry.mjs";
import { hashCell } from "../../src/land/landform.mjs";
import { strict as assert } from "node:assert";
let count = 0;
for (const landform of [0, 1, 2, 3, 4]) {
  let dry = 0,
    slopes = 0,
    terraces = 0,
    rows = 0;
  for (const seed of [1, 2, 11, 69]) {
    for (const type of [2, 4]) {
      const s = {
        type,
        bed: type,
        landform,
        seed,
        islands: 2,
        depth: type === 2 ? 12 : 4,
        level: 0,
        relief: 9,
      };
      const grid = new Float32Array(161 ** 2);
      let dryHere = 0;
      for (let j = 0; j <= 160; j++) {
        let deepest = 0;
        for (let i = 0; i <= 160; i++) {
          const k = i + j * 161;
          const y = elevation(s, 0.4 * i - 32, 0.4 * j - 32);
          assert(Number.isFinite(y) && y >= -22 && y <= 14);
          grid[k] = y;
          deepest = Math.min(deepest, y);
          if (y > 0.45) {
            dry++;
            dryHere++;
            if (i && j) {
              const slope =
                Math.hypot(y - grid[k - 1], y - grid[k - 161]) / 0.4;
              if (slope > 0.75) slopes++;
              if (slope < 0.31) terraces++;
            }
          }
          if (hashCell(i, j, 0) % 19 === 0) {
            const back = elevation(
              { ...s, level: 2 },
              0.4 * i - 32,
              0.4 * j - 32,
            );
            assert.equal(y, back);
            if (!landform)
              assert.equal(
                y,
                elevation(
                  { ...s, landform: undefined },
                  0.4 * i - 32,
                  0.4 * j - 32,
                ),
              );
          }
          count++;
        }
        if (type === 4) {
          assert(deepest < -2, "the main river channel must remain open");
          rows++;
        }
      }
      assert(dryHere > 320 && dryHere < 24000);
    }
  }
  console.log(
    "profilo",
    landform,
    "emersi",
    dry,
    "pendii",
    slopes,
    "radure",
    terraces,
    "sezioni fluviali",
    rows,
  );
}
console.log("Terreno", count);

import { outcrops, rockBlock } from "../../src/land/crag.mjs";
import { Object3D, Vector3 } from "three";
const shapes = Array.from({ length: 6 }, (_, i) => rockBlock(i));
const item = new Object3D(),
  point = new Vector3();
for (const g of [
  ...shapes,
  ...[0.2, 0.4, 0.6, 0.8, 1].flatMap((wear) =>
    shapes.map((_, i) => rockBlock(i, wear)),
  ),
]) {
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    assert(Math.abs(point.fromBufferAttribute(n, i).length() - 1) < 1e-4);
  }
  assert(g.index.count <= 3 * 972);
}
let stones = 0,
  edge = 0;
for (const seed of [1, 5, 11, 101]) {
  for (const landform of [0, 1, 2, 3, 4]) {
    const s = {
      type: landform === 4 ? 4 : 2,
      bed: landform === 4 ? 4 : 2,
      seed,
      relief: 9,
      depth: 8,
      landform,
      islands: 2,
      rockiness: 79,
      level: 0,
    };
    const h = (x, z) => elevation(s, x, z);
    const rocks = [];
    const total = outcrops(s, h, (...args) => rocks.push(args));
    assert(total === rocks.length && total > 0 && total < 4000);
    assert.equal(
      outcrops({ ...s, rockiness: 0 }, h, () => assert.fail()),
      0,
    );
    let at = 0;
    outcrops({ ...s, level: 2 }, h, (...args) =>
      assert.deepEqual(args, rocks[at++]),
    );
    assert.equal(at, total);
    for (const entry of rocks) {
      const [id, color, x, y, z, w, H, d, yaw, dip] = entry;
      assert(entry.every(Number.isFinite));
      assert(w > 0 && H > 0 && d > 0 && color > 0);
      if (Math.max(Math.abs(x), Math.abs(z)) > 27) {
        item.position.set(x, y, z);
        item.scale.set(w, H, d);
        item.rotation.set(0, yaw, dip, "YXZ");
        item.updateMatrix();
        const pos = shapes[id - 15].attributes.position;
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i).applyMatrix4(item.matrix);
          assert(Math.max(Math.abs(point.x), Math.abs(point.z)) <= 32);
          edge++;
        }
      }
      stones++;
    }
  }
}
console.log("Affioramenti", { stones, edge });
