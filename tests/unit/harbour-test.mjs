// A village on a steep coast: terraces made by hand lie free of the rock, doors
// open on them, objects stand on something or float, and a project keeps it all.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { bathing } from "../../src/land/harbour.mjs";
import { castQuays, deck, onQuays } from "../../src/streets/quay.mjs";
import { foundation, frame } from "../../src/streets/lot.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import { kindOf } from "../../src/props/props.mjs";
import { hues, loose } from "../../src/props/things.mjs";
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
  assert(y >= s.level - 0.5, name + " under water");
  assert(y > ground(x, z) - 0.01, name + " in the ground");
  assert(hues[Math.floor(luck)]);
}
for (const wrong of [
  { things: [["nothing", 0, 0, 0]] },
  { things: [["dinghy", 900, 0, 0]] },
  { things: [["dinghy", 0, 0, 0, 0, 1, hues.length]] },
  { quays: [{ at: [[0, 1, 0]], walls: [] }] },
])
  assert.throws(() => readState({ ...s, ...wrong }));
