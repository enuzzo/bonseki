// A village on a steep coast: terraces made by hand lie free of the rock, doors
// open on them, objects stand on something or float, and a project keeps it all.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { bathing } from "../../src/land/harbour.mjs";
import { castQuays, cellars, deck, onQuays } from "../../src/streets/quay.mjs";
import { foundation, frame } from "../../src/streets/lot.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import { kindOf, STRIDE } from "../../src/props/props.mjs";
import { lids } from "../../src/water/hulls.mjs";
import { hues, loose } from "../../src/props/things.mjs";
import { crevices } from "../../src/plants/crevices.mjs";
import { turnClock } from "../../src/app/daybreak.mjs";
import { blueHour } from "../../src/render/daylight.mjs";
import { riomaggiore } from "../../src/places/riomaggiore.mjs";

const s = readState({ ...initial, ...riomaggiore() }),
  p = plate(s),
  ground = (x, z) => elevation(s, x, z);
assert.deepEqual(readState(structuredClone(s)), s);
assert.deepEqual(readState(initial).quays, []);
assert.deepEqual(readState(initial).things, []);

// No ground comes through a terrace, and nothing is planted on one.
const on = onQuays(s.quays),
  taken = pathObstacles(s);
let met = 0;
for (let x = -p.hx; x <= p.hx; x += 0.7)
  for (let z = -p.hz; z <= p.hz; z += 0.7) {
    assert(Number.isFinite(ground(x, z)));
    if (!on(x, z)) continue;
    met++;
    assert(ground(x, z) < deck(s.quays, x, z), "rock on a quay at " + [x, z]);
    assert(taken(x, z, 0));
  }
assert(met > 300);
assert(taken(10, 15, 0) && bathing(s, 10, 15) && !bathing(s, 0, -10));

// The red house stands on its terrace, not on the rock under it.
const red = s.houses[0],
  floor = (x, z) => Math.max(ground(x, z), deck(s.quays, x, z)),
  base = foundation(red, floor, s.level).base;
assert(red.paint && red.trim === 4);
const [dx, dz] = frame(red).world(0, red.d / 2 + 0.6);
assert(Math.abs(base - deck(s.quays, dx, dz) - 0.16) < 0.02, "sunk " + base);

// Every wall is a real surface inside the plate.
for (const { mesh } of castQuays(s.quays)) {
  assert(mesh.indices.length > 0);
  assert(mesh.vertices.every(Number.isFinite));
}

// Objects: known, standing or afloat, each with a paint that exists.
for (const [name, x, y, z, , , , , luck] of loose(s, ground)) {
  assert(kindOf.has(name));
  assert(y >= s.level - 0.501, name + " under water");
  assert(y > ground(x, z) - 0.01, name + " in the ground");
  assert(hues[Math.floor(luck)]);
}
// What floats is dry inside: every lid lies over the water, within its hull.
const rows = loose(s, ground),
  sealed = lids(
    rows.flatMap(([name, x, y, z, turn, scale, ...rest]) => [
      kindOf.get(name),
      ...[x, y, z, turn, scale, ...rest, ...Array(STRIDE).fill(1)].slice(
        0,
        STRIDE - 1,
      ),
    ]),
    s.level,
  );
assert(sealed.length > 9 * 28 * 5, "boats with the sea in them");
for (let i = 0; i < sealed.length; i += 3) {
  const [x, y, z] = sealed.slice(i, i + 3);
  assert(y > s.level + 0.15 && y < s.level + 0.6);
  assert(
    rows.some(
      (r) =>
        /^(boat|tender)/.test(r[0]) && Math.hypot(r[1] - x, r[3] - z) < 2.5,
    ),
  );
}

// Bushes root in the walls: clear of the terraces, never on one, always the same.
const bushes = crevices(s);
assert(bushes.length > 4 && bushes.length < 60);
assert.deepEqual(crevices(s), bushes);
assert.deepEqual(crevices({ ...s, growth: 0 }), []);
for (const [name, x, y, z, turn, scale, , , luck] of bushes) {
  assert(kindOf.has(name) && hues[Math.floor(luck)]);
  assert([x, y, z, turn, scale].every(Number.isFinite));
  assert(y > s.level + 1, "a bush in the sea");
}

// The evening: the sea falls calm, every lamp is on, the sky is still blue.
const evening = { ...s, ...turnClock(s, { hour: 21 }) };
assert(evening.wind < s.wind && evening.litRooms === 100);
assert(blueHour(evening) > 0.9, "the night button finds the blue hour");
assert.equal(blueHour(s), 0);
assert.equal(blueHour({ hour: 21 }), 0, "only where a place asks for it");
assert(blueHour({ ...evening, hour: 23.9 }) < 0.01);
assert.equal(cellars(s.quays).length, 3, "no bulb in an arch over the water");

for (const wrong of [
  { twilight: 101 },
  { things: [["nothing", 0, 0, 0]] },
  { things: [["tender_a", 900, 0, 0]] },
  { things: [["tender_a", 0, 0, 0, 0, 1, hues.length]] },
  { quays: [{ at: [[0, 1, 0]], walls: [] }] },
])
  assert.throws(() => readState({ ...s, ...wrong }));

// The stones of an old lane lie flat, side by side, and none leaves its bed.
const bed = {
  at: [
    [0, 2, 8],
    [5, 2, 8],
    [5, 3, 0],
    [0, 3, 0],
  ],
  tile: 0.46,
  rough: 2,
  walls: [null, null, null, null],
};
const [{ mesh: stones }] = castQuays([bed]),
  spots = [];
let covered = 0;
for (let i = 0; i < stones.indices.length; i += 3) {
  const [q, r, t] = [0, 1, 2].map((k) =>
    stones.vertices.slice(
      13 * stones.indices[i + k],
      13 * stones.indices[i + k] + 3,
    ),
  );
  for (const [x, y, z] of [q, r, t]) {
    assert(x > -0.01 && x < 5.01 && z > -0.01 && z < 8.01, "a stone outside");
    const high = deck([bed], Math.min(4.99, Math.max(0.01, x)), z);
    if (Number.isFinite(high)) assert(Math.abs(y - high) < 0.06, "a step");
  }
  const area = (r[0] - q[0]) * (t[2] - q[2]) - (r[2] - q[2]) * (t[0] - q[0]);
  assert(area <= 1e-6, "a stone upside down");
  covered -= area / 2;
  spots.push(q);
}
assert(
  spots.length > 300 && covered > 40 * 1.75,
  "gaps in the lane " + covered,
);
