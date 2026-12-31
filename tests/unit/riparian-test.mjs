import { strict as assert } from "node:assert";
import { elevation } from "../../src/land/bathymetry.mjs";
import {
  bankPopulation,
  bankBuffers,
  stride,
  plotStride,
  fadeStart,
} from "../../src/plants/riparian.mjs";
import { bankShape } from "../../src/land/bank-shapes.mjs";
import { hashCell } from "../../src/land/landform.mjs";
import { gridSampler, populate } from "../../src/land/populate.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { oldPlace } from "../support/old-places.mjs";
import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import { gardenLayout } from "../../src/plants/garden.mjs";
const { abs, min, max } = Math;
const empty = () => false;
const shapeKeys = ["gravel", "shoots", "wood"];
for (const kind of shapeKeys) {
  const g = bankShape(kind);
  for (const a of Object.values(g.attributes))
    assert(a.array.every(Number.isFinite));
  assert(g.index.array.every((i) => i < g.attributes.position.count));
  assert(g.index.count <= 95 * 3);
  if (kind === "gravel")
    assert(g.attributes.normal.getY(g.attributes.position.count - 1) > 0.91);
}
const extents = Array.from({ length: treeStart + treeForms }, () => [
  -1, -1, -1, 1, 1, 1,
]);
const grid = new Float32Array(161 ** 2);
const at = gridSampler(grid);
function sample(s) {
  for (let i = 0; i < grid.length; i++)
    grid[i] = elevation(
      s,
      (i % 161) * 0.4 - 32,
      Math.floor(i / 161) * 0.4 - 32,
    );
}
function surface(base, alt) {
  const peaks = [];
  for (let i = 0; i < grid.length; i += 9) {
    const x = (i % 161) * 0.4 - 32,
      z = Math.floor(i / 161) * 0.4 - 32;
    const h = elevation(base, x, z),
      d = h - elevation(alt, x, z);
    assert(abs(d) < 0.296);
    if (h > 3.5 || h < -2.0) assert.equal(d, 0);
    if (abs(d) > 0.035) peaks.push(d);
  }
  assert(peaks.length > 15, "margine privo di rilievo");
  return peaks.length;
}
let samples = 0;
for (const name of ["ciliegi", "borgo", "vetro"]) {
  // The bank alone, on the ground it was compared on. With a rock of its own a
  // place lays its bank on the blocks: cliff-test.mjs.
  const s = { ...(oldPlace(name) ?? findPlace(name)).state, rock: 0 };
  const { bankRelief, turf } = s;
  assert(bankRelief > 0 && turf > 0);
  const count = surface(s, { ...s, bankRelief: 0 });
  sample(s);
  const lots = pathObstacles(s);
  // Compare the conservative cell reject against an exact test on every
  // individual stone and shoot. A clearing remains empty even in free cells.
  const garden = gardenLayout(
    {
      ...s,
      garden: [
        [0, 5, -11, 1, 3],
        [0, -4, 4, 1, 4],
      ],
    },
    at,
    lots,
  );
  const fresh = (bare, blocked) =>
    bankPopulation(s, grid, at, bare, [], () => {}, blocked);
  const all = fresh(
    (x, z) => garden.bare(x, z),
    (x, z, r = 0) => r > 0 || lots(x, z),
  );
  assert.deepEqual(
    fresh(garden.bare, lots),
    all,
    "margine attorno ai sentieri",
  );
  for (let k = 0; k < all.shoots.sites.length; k += stride) {
    const x = all.shoots.sites[k],
      z = all.shoots.sites[k + 2];
    assert(!garden.bare(x, z), "piccolo stelo nella radura");
  }
  const start = performance.now();
  const { bank } = populate({ s, grid, extents });
  const ms = performance.now() - start;
  const length = shapeKeys.map((k) => bank[k].sites.length / stride);
  assert(length[0] > 100 && length[1] > 80 && length[2] > 0);
  const light = bankPopulation(
    { ...s, level: s.level + 0.87, turf: 0 },
    grid,
    at,
    empty,
    [],
    () => {},
    lots,
  );
  assert.deepEqual(
    bank.gravel,
    light.gravel,
    "le pietre non devono spostarsi con l’acqua",
  );
  assert.equal(light.shoots.sites.length, 0);
  const open = bankPopulation(
    { ...s, bankRelief: 0 },
    grid,
    at,
    () => true,
    [],
    () => {},
    lots,
  );
  assert.equal(open.shoots.sites.length, 0);
  assert.equal(open.gravel.sites.length, 0);
  assert(!open.mass.some(Boolean));
  assert.equal(
    bankPopulation(
      { ...s, turf: 0, bankRelief: 0 },
      grid,
      at,
      empty,
      [],
      () => {},
      lots,
    ),
    null,
  );
  assert(bank.mass.some((x) => x > 84));
  const data = structuredClone(bank, { transfer: bankBuffers(bank) });
  assert.equal(bank.mass.length, 0);
  for (const key of shapeKeys) {
    const { sites, bounds } = data[key];
    assert(sites.every(Number.isFinite));
    assert(bounds.every(Number.isFinite));
    assert.equal(bounds.at(-2), sites.length);
    for (let j = 0; j < bounds.length; j += plotStride) {
      const x = bounds[j],
        y = bounds[j + 1],
        z = bounds[j + 2],
        r = bounds[j + 3];
      assert.equal(bounds[j + 4], j ? bounds[j - 2] : 0);
      assert(bounds[j + 6] > 0);
      for (let i = bounds[j + 4]; i < bounds[j + 5]; i += stride) {
        const u = sites[i],
          v = sites[i + 2],
          h = sites[i + 1],
          d = at(u, v);
        assert(max(abs(u), abs(v)) < 32 && Math.hypot(u - x, v - z, h - y) < r);
        assert(sites[i + 4] > 0 && sites[i + 6] > 0);
        const span = sites[i + (key === "shoots" ? 5 : key === "wood" ? 6 : 4)];
        assert(span / fadeStart[key] <= bounds[j + 6] + 0.000001);
        if (key === "shoots") {
          assert(abs(d - h - 0.005) < 0.00001 && d > s.level + 0.0139);
          assert(!lots(u, v));
        } else if (key === "gravel")
          assert(abs(h - d) < sites[i + 5] * 0.202 + 0.00001);
        else {
          const az = sites[i + 3],
            span = sites[i + 4];
          const end = at(u + Math.cos(az) * span, v + Math.sin(az) * span);
          assert(abs(end - d - sites[i + 5]) < 0.00002);
        }
        samples++;
      }
    }
  }
  console.log(
    name,
    "siti sotto la lente",
    length.join("/"),
    "punti mossi",
    count,
    "ms popolamento",
    ms.toFixed(2),
  );
}
for (const type of [0, 1, 2, 5])
  assert.equal(
    bankPopulation({ bed: type, bankRelief: 100, turf: 100 }, grid, at),
    null,
  );
for (let i = 0; i < grid.length; i++)
  grid[i] = 0.11 + 0.024 * (hashCell(i, 2, 375) / 2147483648 - 1);
const flat = {
  ...oldPlace("ciliegi").state,
  bankRelief: 100,
  turf: 100,
  growth: 100,
  density: 100,
};
const stress = bankPopulation(flat, grid, at, empty, [], () => {}, empty);
const bytes = bankBuffers(stress).reduce((n, b) => n + b.byteLength, 0);
assert(bytes < 10500000);
console.log(
  "Alveo piatto esteso",
  bytes,
  "byte",
  stress.gravel.sites.length / stride,
  "sassi.",
  samples,
  "contatti verificati",
);
