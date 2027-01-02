// The tower houses of the Ligurian coast: sound meshes, feet on the rock, and
// no window where a neighbour leans.
import assert from "node:assert/strict";
import { buildDistrict } from "../../src/buildings/architecture.mjs";
import { dimensionsOf, home } from "../../src/streets/lot.mjs";
import { kindOf } from "../../src/props/props.mjs";

// The lane passes in front, the rock falls away behind.
const slope = (x, z) => 9 + 0.6 * z;
const build = (houses) => buildDistrict(houses, 0, slope, () => {});
const house = (id, x, z, more) =>
  home({ id, x, z, style: 7, angle: 0, w: 5.4, d: 8, floors: 4, ...more });

// Half the width of what the front carries.
const hangs = {
  awning_a: 1.3,
  awning_b: 1.3,
  balcony_long_a: 2.3,
  balcony_long_b: 2.1,
  balcony_mid_a: 1.2,
  balcony_mid_b: 1.1,
  balcony_small_a: 0.75,
  balcony_stone_a: 1.6,
};
for (let variant = 1; variant <= 12; variant++)
  for (const [w, d] of [
    [4.5, 7],
    [8, 8],
    [9, 5],
  ]) {
    const h = house(1, 0, 0, { w, d, variant, finish: variant % 5 });
    const [{ mesh }] = build([h]);
    const count = mesh.vertices.length / 13;
    let low = 1e9,
      high = -1e9;
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 3; k++)
        assert.ok(Number.isFinite(mesh.vertices[13 * i + k]));
      low = Math.min(low, mesh.vertices[13 * i + 1]);
      high = Math.max(high, mesh.vertices[13 * i + 1]);
    }
    assert.ok(low < -2 * 0.6, "its foot follows the hill down: " + low);
    assert.ok(high <= dimensionsOf(h).peak + 0.6, "height " + high);
    assert.ok(mesh.indices.length / 3 < 9000, "light enough");
    assert.ok(mesh.objects.length > 20);
    for (const [name] of mesh.objects)
      assert.ok(kindOf.has(name), "unknown object " + name);
    // What hangs on the front ends where the front ends: next door is another house.
    for (const [name, x, , z] of mesh.objects) {
      const half = hangs[name];
      if (!half || z < d / 2 - 0.1) continue;
      assert.ok(Math.abs(x) + half < w / 2 + 0.16, `${name} at ${x} of ${w}`);
    }
  }

// Side by side, the wall between two houses stays shut.
const openings = (mesh, side) =>
  mesh.objects.filter(
    ([name, x]) => /^(persiana|small_window)/.test(name) && x * side > 2.6,
  ).length;
const alone = build([house(1, 0, 0)])[0].mesh,
  pair = build([house(1, 0, 0), house(2, 5.45, 0)])[0].mesh;
assert.ok(openings(alone, 1) > 3);
assert.equal(openings(pair, 1), 0);
assert.ok(openings(pair, -1) > 3);
console.log("Riviera: dodici varianti, tre misure, muri in comune chiusi");
