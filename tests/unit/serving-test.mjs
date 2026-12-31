import assert from "node:assert/strict";
import { MAT, joinery } from "../../src/buildings/joinery.mjs";
import { kitchen } from "../../src/shops/serving.mjs";
import {
  menuRow,
  menus,
  placesAtBar,
  ticketSpace,
} from "../../src/shops/orders.mjs";
import { letters } from "../../src/shops/mise.mjs";
import { disk } from "../../src/buildings/little-forms.mjs";
const test = [0, 2, 4];
let layouts = 0,
  worktops = 0;
for (const type of test) {
  assert.deepEqual(
    menus[type].slice(0, 4).map((row) => row[0]),
    letters[type][5],
  );
  for (const [, price] of menus[type])
    assert(price > 0 && Number.isInteger(price));
  for (let variant = 0; variant < 128; variant++) {
    const tickets = new Set();
    for (let i = 0; i < 7; i++) {
      const n = menuRow(type, i, variant);
      assert(n >= 0 && n < 24 && n % 8 !== 7 && Math.floor(n / 8) * 2 === type);
      tickets.add(n);
    }
    assert.equal(tickets.size, 7);
    for (let w = 4; w <= 14; w += 0.5) {
      const { pitch, count, centre } = ticketSpace(w);
      const min = -w * 0.209 + 0.773,
        max = 0.1845 * w;
      assert(
        centre - pitch * count * 0.5 > min &&
          centre + pitch * count * 0.5 < max,
      );
      assert(count >= 4 && count <= 7 && pitch >= 0.181);
      const bar = placesAtBar({ w, variant });
      const { n, width, towel } = bar;
      assert(n >= 3 && n <= 7);
      const target = Math.max(1, Math.floor(n / 3)) * bar.pitch - width * 0.5;
      for (const { index, x, stool } of bar.seats) {
        assert(Math.abs(x) < width * 0.5 - 0.33);
        if (index !== 1) assert(stool);
        assert(Math.abs(x - target) > 0.375);
        if (type === 2 || index % 2 === 0) assert(Math.abs(towel - x) > 0.237);
        assert(Math.abs(towel - x - 0.24) > 0.151);
      }
      layouts++;
    }
  }
}

const g = joinery(1, true);
disk(g, 3, 1, 1, 0.143, MAT.broth, 0xd18c27, 17, 1, 0.36);
const v = g.finish().vertices;
for (let j = 0; j < v.length; j += 13) {
  assert(Math.abs(v[j + 9] - 0.5 - (v[j] - 3) / 0.286) < 1e-5);
  assert(Math.abs(v[j + 10] - 0.5 - (v[j + 2] - 1) / 0.286) < 1e-5);
  assert.equal(v[j + 11], MAT.broth);
  assert.equal(v[j + 12], 1);
  assert(v[j + 4] > 0.9999);
}

// In a five-metre shop, even the most detailed service leaves the
// same pseudo-random sequence for the facade, canopy and upper floors.
const next = [0.16370815667323768, 0.6356649661902338, 0.2057055418845266];
const oak = 0x684127,
  pine = 0x436271;
for (const t of test)
  for (const w of [4, 5, 7.5, 14]) {
    const h = { w, d: w === 5 ? 6 : 4, variant: 47, corner: w === 5 ? 1 : -1 };
    const g = joinery(17, true);
    kitchen(g, h, { oak, pine }, t);
    if (w === 5) assert.equal(g.random(), next[t / 2]);
    const { vertices: v, indices, steam } = g.finish();
    assert(v.every(Number.isFinite));
    const types = new Set();
    let cards = 0;
    for (let j = 0; j < v.length; j += 13) {
      const m = v[j + 11];
      types.add(m);
      if (m === MAT.menu) cards++;
      assert(Math.abs(v[j]) <= w * 0.5 + 0.186);
      assert(v[j + 2] > -h.d && v[j + 2] < 0.01);
      const norm = Math.hypot(v[j + 3], v[j + 4], v[j + 5]);
      assert(Math.abs(norm - 1) < 0.0001);
    }
    assert.equal(cards, ticketSpace(w).count * 4);
    assert.equal(types.has(MAT.beans), t === 2);
    assert.equal(types.has(MAT.broth), t === 4);
    assert.equal(types.has(MAT.stock), t === 4);
    assert.equal(types.has(MAT.marinade), t === 0);
    assert.equal(types.has(MAT.mesh), t !== 2);
    assert.equal(
      steam.length,
      t === 4 ? 1 + Math.ceil(placesAtBar(h).n * 0.5) : t === 2 ? 2 : 1,
    );
    assert(indices.every((i) => i < v.length / 13));
    worktops++;
  }
console.log(
  "Tokyo · cucine",
  layouts,
  "disposizioni,",
  worktops,
  "servizi in geometria, testi, UV, stili e successione invariata",
);
