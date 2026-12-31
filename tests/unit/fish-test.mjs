import assert from "node:assert/strict";
import { elevation } from "../../src/land/bathymetry.mjs";
import { current } from "../../src/water/current.mjs";
import {
  fishKinds,
  shoal,
  tall,
  fishChoices,
  speciesFor,
} from "../../src/life/fish.mjs";
import { gridSampler, populate } from "../../src/land/populate.mjs";
import { surveyForms } from "../support/sondaglio.mjs";
import { shoalTops } from "../../src/water/soundings.mjs";
let total = 0,
  bad = 0;
const long = +(process.env.FISH_TIME ?? 8);
for (const [type, fish, seed] of [
  [3, 2, 1],
  [3, 2, 9],
  [3, 1, 1],
  [4, 1, 6],
  [1, 1, 1],
  [0, 1, 4],
  [2, 1, 6],
]) {
  const s = {
    type,
    bed: type,
    seed,
    depth: type === 2 ? 14 : 4,
    level: 0,
    tide: type === 2 ? 4 : 1,
    landform: type === 4 ? 4 : 0,
    relief: 6,
    rockiness: 71,
    growth: 74,
    islands: 2,
    density: 61,
    round: 75,
    fish,
    fishCount: 20,
    current: 1.55,
  };
  const bed = Float32Array.from({ length: 161 ** 2 }, (_, i) =>
    elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
  );
  const { extents, solids } = surveyForms(s);
  const { packets } = populate({ grid: bed, s, extents });
  const field = shoalTops(packets, solids);
  const height = gridSampler(bed);
  const flow = type === 4 ? current(bed).result : null;
  const fishTank = shoal(
    height,
    (x, z, r) => Math.abs(x - 1) < 0.7 + r && Math.abs(z + 2) < 1 + r,
  );
  fishTank.populate(s, field);
  const kind = fishTank.kind;
  assert.equal(fishKinds[kind], fishChoices(type)[fish]);
  assert.equal(kind, speciesFor(s));
  assert.equal(fishTank.fish.length, s.fishCount);

  let visits = 0,
    against = 0,
    walk = 0,
    station = 0,
    maxTravel = 0,
    nudge = 0,
    slow = Infinity,
    fast = 0,
    near = Infinity,
    atBed = 0;
  for (let j = 0; j < long * 60; j++) {
    const dt = j % 13 === 0 ? 0.033 : 1 / 60;
    fishTank.advance(dt, s, flow);
    for (const f of fishTank.fish) {
      assert(
        Number.isFinite(
          f.x +
            f.y +
            f.z +
            f.dir +
            f.vx +
            f.vz +
            f.phase +
            f.turn +
            f.bend +
            f.pitch,
        ),
      );
      assert(f.y + tall[kind] * f.length < s.level);
      assert(f.y - f.skin >= f.floor - 1e-6);
      assert(Math.max(Math.abs(f.x), Math.abs(f.z)) < 31.8);
      const dist = Math.hypot(f.vx, f.vz),
        toHome = Math.hypot(f.x - fishTank.anchor[0], f.z - fishTank.anchor[1]);
      fast = Math.max(fast, f.bend);
      slow = Math.min(slow, f.bend);
      maxTravel = Math.max(maxTravel, toHome);
      walk += dist * dt;
      nudge = Math.max(nudge, dist);
      if (dist < 0.005) station++;
      if (j % 9 === 0) {
        for (const g of fishTank.fish)
          if (f !== g) {
            const d =
              Math.hypot(f.x - g.x, f.y - g.y, f.z - g.z) /
              (0.5 * (f.length + g.length));
            near = Math.min(near, d);
          }
        for (const d of [-0.56, -0.39, -0.21, 0, 0.18, 0.37]) {
          const u = f.x + Math.cos(f.dir) * f.length * d,
            v = f.z + Math.sin(f.dir) * f.length * d;
          const low = f.y - tall[kind] * f.length;
          if (low < height(u, v)) atBed++;
        }
      }
      if (j > 110 && type === 4) {
        const u = Math.cos(f.dir) * f.flowX + Math.sin(f.dir) * f.flowZ;
        if (u < 0) against++;
        visits++;
      }
      total++;
    }
  }
  const upstream = against / Math.max(1, visits);
  console.log(
    fishKinds[kind],
    type,
    seed,
    JSON.stringify({
      move: +(walk / 20).toFixed(2),
      radius: +maxTravel.toFixed(2),
      max: +nudge.toFixed(3),
      near: +near.toFixed(3),
      ground: atBed,
      still: +((station * 100) / (long * 60 * 20)).toFixed(3),
      up: +upstream.toFixed(2),
    }),
  );
  bad += atBed;
  assert(near > 0.2 && walk > 2);
  assert(
    nudge < (kind === 0 ? 1.6 : 2.1),
    "Velocità di punta troppo alta per la taglia",
  );
  if (kind === 0) assert(fast - slow > 0.54);
  if (type === 4 && long >= 8) assert(upstream > 0.68);
  const save = structuredClone(fishTank.fish.slice(0, 7));
  fishTank.populate({ ...s, fishCount: 7 }, field);
  assert.deepEqual(fishTank.fish, save);
  bed.fill(20);
  fishTank.populate(s, null);
  assert(!fishTank.fish.length);
}
assert.equal(bad, 0);
const p = shoal(() => -1.6);
const s = {
  seed: 2,
  level: 0,
  fishCount: 9,
  type: 3,
  fish: 2,
  school: [0.8, 1.3],
  tide: 1,
};
p.populate(s, null);
assert.deepEqual(p.anchor, s.school);
assert(!p.clear(31.99, 0, s));
assert(!p.clear(NaN, 1, s));
const q = shoal(() => -1.6);
q.populate(s, null);
for (let i = 0; i < 75; i++) {
  q.advance(1 / 60, s);
  p.advance(1 / 60, s);
}
assert.deepEqual(p.fish, q.fish);
console.log(
  "Nuoto e ostacoli",
  total,
  "campioni. Stato ripetibile, prosciugamento e cambio di numero verificati.",
);
