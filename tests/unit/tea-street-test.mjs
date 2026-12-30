import assert from "node:assert/strict";
import { connections } from "../../src/streets/crossing.mjs";
import { littleTokyo } from "../../src/places/towns.mjs";
import {
  decodeProject,
  encodeProject,
  readFrame,
  readState,
} from "../../src/app/project-file.mjs";
import { gardenGates, thresholdPlan, varyGates } from "../../src/streets/stone-street.mjs";
import { whichSett, hiddenSetts } from "../../src/land/hidden-stones.mjs";
import { porchSteps } from "../../src/buildings/tea-door.mjs";
import { foundation, frame, collide } from "../../src/streets/lot.mjs";
import { pathAt, trackField, roadArea, roadDefaults } from "../../src/streets/ways.mjs";
import { streetViews } from "../../src/places/street-views.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { gridSampler } from "../../src/land/populate.mjs";
import { MathUtils } from "three";
import { places } from "../../src/places/places.mjs";

const s = readState(littleTokyo());
const { state, pose } = places.find((p) => p.id === "tokyo");
assert.deepEqual(state, s);
assert.equal(s.houses.length, 18);
assert.equal(s.paths.length, 6);
assert(s.houses.every((h) => !h.shop));
assert(s.paths.every((p) => p.paving === 4));
assert.deepEqual(decodeProject(encodeProject("Il giardino", s, pose)).state, s);
assert.throws(() =>
  readState({ ...s, wayStyle: { ...roadDefaults, paving: 5 } }),
);
assert.equal(
  readState({ ...s, wayStyle: { ...roadDefaults, paving: 4 } }).wayStyle.paving,
  4,
);
const grid = Float32Array.from({ length: 161 * 161 }, (_, i) =>
  elevation(s, (i % 161) * 0.4 - 32, Math.floor(i / 161) * 0.4 - 32),
);
for (let [x, z, r, dy, t, p, u, y] of s.marks)
  if (t === 4)
    for (let k = 0; k < grid.length; k++) {
      let d =
        Math.hypot(
          (k % 161) * 0.4 - 32 - x,
          Math.floor(k / 161) * 0.4 - 32 - z,
        ) / r;
      if (d < 1)
        grid[k] += p * (y - grid[k]) * (1 - MathUtils.smoothstep(d, 1 - u, 1));
    }
const bed = gridSampler(grid);
const w = connections(s, bed, () => {});
const walls = gardenGates(s.houses, s.paths);
assert.equal(walls.length, s.houses.length);
assert.equal(gardenGates(s.houses, s.paths, true).length, 6);
const layout = thresholdPlan(s, bed);
assert.deepEqual(
  w.stops,
  layout.map(({ h, type, x, z }) => ({ id: h.id, type, x, z })),
);
const inside = roadArea(s.paths);
const lots = s.houses.map((h) => frame(h));
for (const [i, p] of layout.entries()) {
  const { u, y, w: z, rect } = p;
  assert.equal(bed(u, z), y);
  assert(y > s.level + 0.135);
  assert(!inside(u, z, 0.11), p.type);
  for (const q of lots) assert(!collide(q, rect), p.type);
  for (const q of layout.slice(i + 1))
    assert(!collide(q.rect, rect), [p.type, q.type].join(" / "));
}
for (const { h } of walls) {
  if (h.style !== 1) continue;
  const site = foundation(h, bed, s.level);
  porchSteps(site);
  const [a, b] = site.treads;
  assert.equal(site.treads.length, 2);
  for (const rise of [0.2995 - a[4], a[4] - b[4], b[4] - site.entry - 0.048])
    assert(rise > 0.133 && rise < 0.2);
}
assert.equal(thresholdPlan(s, () => s.level).length, 0);
assert.equal(thresholdPlan(s, bed, () => 4).length, 0);
assert.equal(thresholdPlan({ ...s, paths: [] }, bed).length, 0);
assert.equal(w.stones.length, 3);
assert.equal(new Set(w.stones.map((i) => i.way)).size, 3);
for (const { key, x, z, way } of w.stones) {
  assert.equal(whichSett(x, z).key, key);
  const road = pathAt(s.paths, [x, z]);
  assert.equal(road.way.id, way);
  assert(road.distance < road.way.width * 0.5 - 0.26);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    assert.equal(
      whichSett(x + 0.048 * Math.cos(a), z + 0.048 * Math.sin(a)).key,
      key,
    );
  }
}
assert(!w.hasAsphalt && w.hasGranite);
assert.equal(w.mask.length, 4 * 1024 * 1024);
assert(w.mesh.vertices.every(Number.isFinite));
assert(w.mesh.indices.every((j) => j * 13 < w.mesh.vertices.length));
const { key, contacts, piers } = w;
const cached = connections(s, bed, () => {}, 0, { key, contacts, piers });
assert(cached.cached && !cached.mask && !cached.mesh);
const [a, b] = s.paths;
for (const [paving, alpha] of [
  [3, Math.round(a.width * 42)],
  [4, 255],
]) {
  const mask = trackField([{ ...a, paving }, b], 128);
  assert.equal(mask[4 * (64 * 128 + 48) + 3], alpha);
  assert.equal(mask[4 * (91 * 128 + 64) + 3], 255);
}
assert.equal(trackField([{ ...a, paving: 0 }], 128).length, 128 * 128);
assert.equal(hiddenSetts([{ ...a, paving: 3 }], s.houses).length, 0);
const edit = { ...s, paths: s.paths.slice(1) };
assert(!hiddenSetts(edit.paths, edit.houses).some((m) => m.way === a.id));
assert(gardenGates(edit.houses, edit.paths).length < walls.length);
// The close-up must be computed from the actual bank, including edits.
{
  const arch = w.canal;
  assert(arch && arch.span > 6);
  const channel = streetViews(s, w.stops, null, [], arch).at(-1);
  assert.equal(channel.name, "Il riflesso del ponte");
  assert(readFrame(channel));
  assert(Math.hypot(channel.eye[0] - 16, channel.eye[2] + 21.5) < 0.1);
  const survey = (bank, x = 0) => {
    const road = {
      ...s.paths[1],
      points: [
        [x, -24],
        [x, 24],
      ],
    };
    return connections({ ...s, paths: [road], houses: [] }, bank, () => {})
      .canal;
  };
  const river = (x, z) => (Math.abs(z - 4.5) < 3.5 ? -1 : 1);
  const clear = survey(river, 2.4);
  assert(clear && Math.abs(clear.eye[0] - 18.4) < 0.01);
  const rightBank = survey((x, z) => (x > 10 ? 1 : river(x, z)), 2.4);
  assert(rightBank && Math.abs(rightBank.eye[0] + 13.6) < 0.01);
  assert(!survey((x, z) => (Math.abs(x) > 8 ? 1 : river(x, z))));
  assert(!survey(() => 1));
  assert(!streetViews(s, w.stops).some((v) => v.name === channel.name));
}
const views = streetViews(s, w.stops);
assert.equal(views.length, 10);
assert.equal(new Set(views.map((v) => v.name)).size, views.length);
assert(!views.some((v) => /cuore|rombo|stella/i.test(v.name)));
assert(!streetViews(s, []).some((v) => v.name === "Felce"));
let previous = s;
for (let i = 0; i < 45; i++) {
  const houses = varyGates(previous);
  assert.deepEqual(varyGates(previous), houses);
  for (const [j, h] of houses.entries()) {
    assert.notEqual(h.variant, previous.houses[j].variant);
    assert.deepEqual({ ...h, variant: s.houses[j].variant }, s.houses[j]);
  }
  previous = readState({ ...s, houses });
  for (const v of streetViews(previous)) {
    const shot = readFrame(v);
    assert(
      !lots.some((f) => f.covers(shot.eye[0], shot.eye[2]) && shot.eye[1] < 10),
    );
  }
}
const diagonal = {
  id: 1,
  points: [
    [-9, -9],
    [9, 9],
  ],
  width: 1.75,
  paving: 4,
};
const parcel = { ...s.houses[2], x: -3.715, z: 3.715, angle: 135 };
const novel = { ...s, paths: [diagonal], houses: [parcel] };
assert.equal(gardenGates(novel.houses, novel.paths).length, 1);
assert(thresholdPlan(novel).length > 0);
assert(streetViews(novel).every((v) => !!readFrame(v)));
assert(!gardenGates([{ ...parcel, angle: 315 }], novel.paths).length);
assert(
  streetViews({
    ...novel,
    paths: [
      {
        ...diagonal,
        points: [
          [3, 3],
          [14.5, 3],
        ],
      },
    ],
  }).every((v) => !!readFrame(v)),
);
console.log(
  "Tokyo · 18 soglie, 45 variazioni, sei retrovie, tre pietre, scalinata, diagonale, acqua alta, 10 viste,",
  layout.length,
  "appoggi,",
  w.mesh.indices.length / 3,
  "triangoli delle vie",
);
