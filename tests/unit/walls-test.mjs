import assert from "node:assert/strict";
import { MAT, joinery } from "../../src/buildings/joinery.mjs";
import { dress } from "../../src/shops/dress.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { neonQuarter, varyShops } from "../../src/places/yokocho.mjs";
import { home } from "../../src/streets/lot.mjs";

// A wall knows how far each point stands above its foot and how tall it is.
const near = (a, b) => assert(Math.abs(a - b) < 1e-4, `${a} is not ${b}`);
for (const street of [true, false]) {
  const g = joinery(1);
  g.wall(2, 1.5, 3, 4, 3, 0.2, MAT.stucco, 0xffffff, { street });
  const v = g.finish().vertices;
  assert(v.length > 0);
  for (let i = 0; i < v.length; i += 13) {
    near(v[i + 10], v[i + 1]);
    assert.equal(v[i + 11], MAT.stucco);
    near(v[i + 12], street ? 3 : 103);
  }
}

// Every shop of every shape has finishes the shader knows. Street kitchens are
// lined with wood, and no room wears the glazed tiles of a front.
const finishes = [MAT.stucco, MAT.charred, MAT.corrugated, MAT.tiled];
for (let shop = 1; shop <= 8; shop++)
  for (const style of [1, 2])
    for (let variant = 0; variant < 4; variant++) {
      const coat = dress({ shop, style, variant });
      assert(finishes.includes(coat.finish));
      if (style === 1) assert.equal(coat.finish, MAT.charred);
      assert.notEqual(coat.lining, MAT.tiled);
      if ([1, 3, 5].includes(shop)) assert.equal(coat.lining, MAT.cedar);
    }

// The dairy hangs its three signs in the alleys, they survive a saved project
// and a change of trades, and a house without a shop has none.
const alleys = neonQuarter(),
  signs = (houses) =>
    houses
      .map((h) => h.dairy)
      .filter(Boolean)
      .sort();
assert.deepEqual(signs(alleys.houses), [1, 2, 3]);
assert.deepEqual(signs(readState(alleys).houses), [1, 2, 3]);
assert.deepEqual(signs(varyShops(alleys.houses, 5)), [1, 2, 3]);
const shop = alleys.houses.find((h) => h.dairy);
assert.equal(home({ ...shop, shop: 0 }).dairy, undefined);
assert.equal(home({ ...shop, dairy: 9 }).dairy, undefined);
