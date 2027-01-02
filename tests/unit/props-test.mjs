// The objects modelled one by one: their files are whole, they stand where they
// should, and the lamps that come with them fit in the shader.
import { houseLight } from "../../src/props/houselight.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { connections } from "../../src/streets/crossing.mjs";
import { neonQuarter } from "../../src/places/yokocho.mjs";
import { model } from "../../src/visit/tratti.mjs";
import { frame } from "../../src/streets/lot.mjs";
import { sakuraStreet } from "../../src/places/sakura.mjs";
import { cliffHouse } from "../../src/places/scogliera.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { roadArea } from "../../src/streets/ways.mjs";
import { onStairs } from "../../src/streets/stairs.mjs";
import {
  setOut,
  sets,
  thing,
  unpackSet,
  STRIDE,
} from "../../src/props/props.mjs";
import { LAMP } from "../../src/props/lamplight.mjs";

// Half the length of the largest thing in a set, in metres.
// A climber counts from its foot, up to the second floor.
const reach = {
  blooms: 5.6,
  poles: 9.1,
  bridges: 5.2,
  ship: 17.7,
  pirates: 4.3,
  careen: 5.3,
  jungle: 6.1,
  railway: 13.1,
  train: 7.4,
  stonepines: 10.6,
  trattoria: 3.3,
  trees: 11.9,
  winterlane: 7.6,
  wintertrees: 11.2,
};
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
      position.every((v) => Math.abs(v) < (reach[name] ?? 3.2)),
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

// The two red bridges: every bay of the lacquered one starts where the last
// ended, and the steel one spans from wall to wall in one piece.
{
  const city = readState(sakuraStreet()),
    bed = (x, z) => elevation(city, x, z),
    built = (bridge) =>
      connections(
        {
          ...city,
          paths: city.paths.map((v) => (v.id === 3 ? { ...v, bridge } : v)),
        },
        bed,
        () => {},
      ).standing,
    decks = built(2)
      .filter(([name]) => name === "red_deck")
      .map(([, x, y, z, turn, , slope, , , long]) => {
        const half = 0.85 * -long,
          [u, w] = [Math.cos(turn) * half, -Math.sin(turn) * half];
        assert.ok(long < 0, "a bay leans, it is not turned");
        return [
          [x - u, y - slope * half, z - w],
          [x + u, y + slope * half, z + w],
        ].sort((a, b) => a[0] - b[0]);
      })
      .sort((a, b) => a[0][0] - b[0][0]);
  assert.ok(decks.length >= 5, `${decks.length} bays`);
  for (let i = 1; i < decks.length; i++)
    decks[i][0].forEach((v, k) =>
      assert.ok(Math.abs(v - decks[i - 1][1][k]) < 0.004, `a gap at bay ${i}`),
    );
  const names = built(3).map(([name]) => name);
  assert.equal(names.filter((n) => n === "meguro_bridge").length, 1);
  assert.equal(names.filter((n) => n === "meguro_barrier").length, 2);
  assert.ok(!names.includes("red_deck"));
}

// Along the canal the railings run without a gap, and nothing the city has
// fixed to its walls stands in a street.
{
  const city = readState(sakuraStreet()),
    bed = (x, z) => elevation(city, x, z),
    { standing } = connections(city, bed, () => {}),
    of = (test) => standing.filter(([name]) => test.test(name)),
    ends = of(/^rail_(blue|brown)(_b)?$/).flatMap(
      ([, x, , z, turn, , , , , long]) => {
        assert.ok(long < 0 && long > -1.45, `a bay ${-2 * long} m long`);
        const [u, w] = [Math.cos(turn) * long, -Math.sin(turn) * long];
        return [
          [x - u, z - w],
          [x + u, z + w],
        ];
      },
    );
  const loose = ends.filter(
    ([x, z], i) =>
      !ends.some(([u, v], j) => i !== j && Math.hypot(u - x, v - z) < 0.03),
  );
  assert.ok(ends.length > 200, `${ends.length / 2} bays`);
  // Two loose ends to a run: a dozen of runs on the quays, two rails a bridge.
  assert.ok(loose.length < 60, `${loose.length} loose ends`);
  const street = roadArea(city.paths, plate(city));
  for (const [name, x, , z] of of(/^(ladder|culvert|rail_end|lifebuoy)/))
    assert.ok(!street(x, z, 0), `${name} stands in a street`);
  for (const name of ["ladder", "culvert", "rail_end", "rail_end_stone"])
    assert.ok(of(new RegExp(`^${name}$`)).length > 1, name);
}

// The bed at the foot of the cherries: hedges that join, closed by a rounded
// end on each side, never in a street nor on the lane beyond the kerb.
{
  const city = readState(sakuraStreet()),
    bed = (x, z) => elevation(city, x, z),
    { standing } = connections(city, bed, () => {}),
    of = (test) => standing.filter(([name]) => test.test(name)),
    hedges = of(/^hedge_[abc]$/),
    tips = of(/^hedge_end$/),
    street = roadArea(city.paths, plate(city));
  assert.ok(hedges.length > 60, `${hedges.length} metres of hedge`);
  assert.equal(tips.length % 2, 0);
  assert.ok(tips.length >= 4);
  const joints = hedges.flatMap(([, x, , z, turn, , , , , long]) => {
    const [u, w] = [(Math.cos(turn) * long) / 2, (-Math.sin(turn) * long) / 2];
    return [
      [x - u, z - w],
      [x + u, z + w],
    ];
  });
  const loose = joints.filter(
    ([x, z], i) =>
      !joints.some(([u, v], j) => i !== j && Math.hypot(u - x, v - z) < 0.03),
  );
  assert.equal(loose.length, tips.length, "every loose end is closed");
  // The rounded side of an end looks away from the hedge it closes.
  for (const [, x, , z, turn] of tips) {
    const near = loose.reduce((a, b) =>
      Math.hypot(a[0] - x, a[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? a : b,
    );
    assert.ok(Math.hypot(near[0] - x, near[1] - z) < 0.45, "an end stands off");
    assert.ok(
      Math.cos(turn) * (x - near[0]) - Math.sin(turn) * (z - near[1]) > 0.2,
      "an end is the wrong way round",
    );
  }
  for (const [name, x, , z] of of(/^(hedge|soil|fatsia|aspidistra|nandina)/))
    assert.ok(!street(x, z, 0), `${name} stands in a street`);
}

// The alleys of Tokyo: machines on both walls of every passage, and what stands
// there leaves room to walk and stays out of the houses.
{
  const s = readState(neonQuarter()),
    { props, district } = model(s),
    walls = 2 * s.houses.length;
  const found = {},
    homes = district.filter(({ h }) => h.shop).map(({ h }) => [h, frame(h)]);
  for (let i = 0; i < props.length; i += STRIDE) {
    const [k, x, y, z] = props.subarray(i, i + STRIDE),
      { name } = thing(k);
    (found[name] ??= []).push([x, z]);
    if (y < 1.2 && /condenser|crate|fire_box|globes|pole_/.test(name))
      for (const [h, { local }] of homes) {
        const [u, v] = local(x, z);
        assert.ok(
          Math.abs(u) > h.w / 2 - 0.1 || Math.abs(v) > h.d / 2 - 0.1,
          name + " stands inside house " + h.id,
        );
      }
  }
  // What lies on a roof turns with its house, and its slope with it.
  let lying = 0;
  for (const { h, mesh } of district) {
    const { local, world } = frame(h);
    for (const [name, u, , v, , , a, b] of mesh?.objects ?? []) {
      if (!/^(rooflight|tarp)/.test(name) || !(a || b)) continue;
      const [x, z] = world(u, v);
      for (let i = 0; i < props.length; i += STRIDE) {
        const row = props.subarray(i, i + STRIDE);
        if (Math.hypot(row[1] - x, row[3] - z) > 1e-3) continue;
        if (thing(row[0]).name !== name) continue;
        const [p, q] = local(x + row[6], z + row[7]);
        assert.ok(Math.hypot(p - u - a, q - v - b) < 1e-3, name + " leans off");
        lying++;
      }
    }
  }
  assert.ok(lying > 3, "things on roofs " + lying);
  const of = (name) => found[name]?.length ?? 0;
  // A corner house has its board on the street, the others one on the left.
  assert.ok(
    of("electric_meters") > walls / 2,
    "meters " + of("electric_meters"),
  );
  assert.ok(of("condenser_wall") > walls / 2);
  assert.ok(of("fire_box") > 5 && of("fire_box") < of("pole_lamp"));
  assert.ok(of("street_lamp_globes") >= 6);
  for (const name of ["milk_lamp", "milk_plate", "milk_round"])
    assert.equal(of(name), 1, name);
}

// A lamp lights the things of its own room: not the floor above, not the gap
// behind the wall, but yes the goods on the other side of an open front.
{
  const h = { w: 6, d: 8, style: 2, floors: 2 },
    lamp = [[0, 2, 3.2, 3, 2, 1, 1 / 16]],
    sum = (at) =>
      houseLight(h, at, lamp)
        .slice(0, 3)
        .reduce((a, b) => a + b);
  assert.ok(sum([0.5, 1, 2.5]) > 0.5);
  assert.ok(sum([0.5, 1, 4.2]) > 0.3, "the front of the shop is dark");
  assert.equal(sum([0, 3.6, 3.2]), 0, "light comes through the floor");
  assert.equal(sum([3.1, 1, 2]), 0, "light comes through the wall");
  const [r, g, b, , up] = houseLight(h, [0, 1, 3.2], lamp);
  assert.ok(r > g && g > b && Math.abs(up - 1) < 1e-6);
}
