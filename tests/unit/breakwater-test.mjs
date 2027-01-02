// Blocks heaped in the sea: they lie on their ridge, reach out of the water, leave
// the quays free and stay inside the plate; a project keeps the line they follow.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { boulders } from "../../src/land/breakwater.mjs";
import { plate } from "../../src/land/plate.mjs";
import { kindOf } from "../../src/props/props.mjs";
import { hues } from "../../src/props/things.mjs";
import { onQuays } from "../../src/streets/quay.mjs";
import { riomaggiore } from "../../src/places/riomaggiore.mjs";

const s = readState({ ...initial, ...riomaggiore() }),
  p = plate(s),
  ground = (x, z) => elevation(s, x, z),
  heap = boulders(s, p, ground),
  quay = onQuays(s.quays);
assert(heap.length > 300 && heap.length < 1200, heap.length);
assert(heap.filter((b) => b[2] > s.level).length > 100);
for (const [name, x, y, z, , scale, , , luck] of heap) {
  assert(kindOf.has(name) && hues[Math.floor(luck)], name);
  assert(p.margin(x, z) > 1 && !quay(x, z));
  // Neither hanging in the air nor swallowed by the ridge.
  assert(y - ground(x, z) < 2.9 && y + scale > ground(x, z), name);
}
assert.deepEqual(heap, boulders(s, p, ground));
// The ridge only ever raises the bed, and only where the heap is.
// No block hangs in the air: below each that stands clear of the water there is
// another one, or the ground.
const hanging = heap.filter(([, x, y, z, , scale]) => {
  const foot = y - 0.45 * scale;
  return (
    foot > s.level + 0.15 &&
    ground(x, z) < foot - 0.6 &&
    !heap.some(
      ([, a, b, c, , big]) =>
        b < y - 0.2 &&
        b + 0.75 * big > foot - 0.3 &&
        Math.hypot(a - x, c - z) < 0.75 * (big + scale),
    )
  );
});
assert.equal(hanging.length, 0, hanging.length + " blocks hang in the air");

const bare = { ...s, breakwater: null };
for (let x = -p.hx; x < p.hx; x += 3)
  for (let z = -p.hz; z < p.hz; z += 3) {
    const was = elevation(bare, x, z);
    assert(ground(x, z) >= was - 1e-9);
    if (z < 10) assert.equal(ground(x, z), was);
  }
assert.deepEqual(boulders(bare, p, ground), []);
for (const wrong of [
  { at: [[0, 0]], top: 1, half: 1 },
  {
    at: [
      [0, 0],
      [900, 0],
    ],
    top: 1,
    half: 1,
  },
  {
    at: [
      [0, 0],
      [9, 0],
    ],
    top: 40,
    half: 1,
  },
])
  assert.throws(() => readState({ ...s, breakwater: wrong }));
console.log("breakwater: " + heap.length + " blocks");
