// The objects modelled one by one: their files are whole, they stand where they
// should, and the lamps that come with them fit in the shader.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { connections } from "../../src/streets/crossing.mjs";
import { sakuraStreet } from "../../src/places/sakura.mjs";
import { cliffHouse } from "../../src/places/scogliera.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { onStairs } from "../../src/streets/stairs.mjs";
import {
  setOut,
  sets,
  thing,
  unpackSet,
  STRIDE,
} from "../../src/props/props.mjs";
import { LAMP } from "../../src/props/lamplight.mjs";

const read = (path) => {
  const b = readFileSync(new URL(path, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
};
for (const [name, wanted] of Object.entries(sets)) {
  const shapes = unpackSet(read(`../../src/props/${name}.bin`));
  assert.deepEqual(Object.keys(shapes).sort(), [...wanted].sort(), name);
  for (const [k, { position, index, uv, normal }] of Object.entries(shapes)) {
    const n = position.length / 3;
    assert.equal(uv.length, 2 * n, k);
    assert.equal(normal.length, 4 * n, k);
    assert.ok(index.length % 3 === 0 && index.every((i) => i < n), k);
    assert.ok(
      position.every((v) => Math.abs(v) < (name === "poles" ? 9.1 : 3.2)),
      k + " is larger than it should be",
    );
  }
}

const s = readState(cliffHouse()),
  p = plate(s),
  grid = Float32Array.from({ length: p.size }, (_, k) =>
    elevation(s, p.x(k % p.nx), p.z(Math.floor(k / p.nx))),
  ),
  ground = gridSampler(grid, p),
  floor = 15.02,
  district = s.houses.map((h) => ({ h, y: floor }));
const set = setOut(s, district, ground);
assert.deepEqual(setOut(s, district, ground), set, "the same every time");

const steps = onStairs(s.stairs),
  count = {};
for (let i = 0; i < set.props.length; i += STRIDE) {
  const [k, x, y, z, , scale] = set.props.subarray(i, i + STRIDE),
    { set: kit, name } = thing(k);
  count[name] = (count[name] ?? 0) + 1;
  assert.ok([x, y, z, scale].every(Number.isFinite) && scale > 0.2, name);
  assert.ok(p.margin(x, z) > 0.3, name + " hangs off the plate");
  if (kit === "garden" && y < floor - 0.5) {
    assert.ok(!steps(x, z), name + " grows on the steps");
    assert.ok(y > s.level + 1.5, name + " stands in the waves");
    assert.ok(Math.abs(y - ground(x, z)) < 0.9, name + " floats");
  }
}
assert.equal(count.dining_chair, 8);
assert.equal(count.fire_table, 1);
assert.ok(count.rosemary + count.aloe + count.echium > 8, "a planted stair");
assert.ok(
  set.props.length / STRIDE < 700,
  "more plants than a frame can carry",
);
const carpet = Object.keys(count)
  .filter((k) => /mat_|daisies|shrub|ceanothus/.test(k))
  .reduce((n, k) => n + count[k], 0);
assert.ok(carpet > 80, `${carpet} plants in drifts around the stair`);

const lamps = set.lamps.length / LAMP;
assert.ok(Number.isInteger(lamps) && lamps > 12, `${lamps} lamps`);
const { most } = await import("../../src/render/lamps.js").catch(() => ({}));
assert.ok(lamps <= (most ?? 40), `${lamps} lamps do not fit in the shader`);

const unlit = setOut(
  { ...s, stairs: s.stairs.map((v) => ({ ...v, lit: 0 })) },
  district,
  ground,
);
assert.ok(unlit.lamps.length < set.lamps.length, "a stair can stay dark");

// The streets of the cherry blossom ask for poles, cables and lanterns by name.
{
  const city = readState(sakuraStreet()),
    bed = (x, z) => elevation(city, x, z),
    ways = connections(city, bed, () => {}),
    again = connections(city, bed, () => {}, 0, ways);
  assert.ok(again.cached);
  assert.deepEqual(
    again.standing,
    ways.standing,
    "they stay when nothing moves",
  );
  const { props } = setOut(city, [], bed, () => {}, ways.standing),
    seen = {};
  for (let i = 0; i < props.length; i += STRIDE) {
    const row = props.subarray(i, i + STRIDE);
    assert.ok(row.every(Number.isFinite), "row " + i / STRIDE);
    const { name } = thing(row[0]),
      kind = name.split("_")[0];
    seen[kind] = (seen[kind] ?? 0) + 1;
    if (kind === "cable") assert.ok(row[9] > 0.2 && row[9] < 2.5, "a cable");
  }
  assert.ok(seen.pole >= 8 && seen.cable >= 3, JSON.stringify(seen));
  assert.ok(seen.bonbori > 40, JSON.stringify(seen));
}

const bare = setOut({ ...s, stairs: [], growth: 0 }, [], ground);
assert.equal(bare.props, null);
assert.equal(bare.lamps, null);
console.log(`Oggetti: ${set.props.length / STRIDE} posati, ${lamps} luci`);
