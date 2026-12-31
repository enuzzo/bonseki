import assert from "node:assert/strict";
import { across, canal } from "../../src/land/canal.mjs";
import { ferry } from "../../src/boat/ferry.mjs";
import { findPlace, places } from "../../src/places/places.mjs";
import { eave, frame, home, tallest } from "../../src/streets/lot.mjs";
const { abs, cos, sin, max } = Math;

const place = findPlace("sakura");
for (const id of place.formerly) assert.equal(findPlace(id), place);
assert.equal(new Set(places.map((p) => p.id)).size, places.length);

// The hull never touches the walls, over the whole timetable.
const guide = ferry(canal.course);
let widest = 0;
for (let d = 0; d < guide.lap; d += 0.1) {
  const p = guide(d);
  for (const [u, v] of [
    [3.55, 0],
    [-3.4, 0.7],
    [-3.4, -0.7],
    [2, 0.9],
    [2, -0.9],
  ]) {
    const x = p.x + u * cos(p.a) - v * sin(p.a),
      z = p.z + u * sin(p.a) + v * cos(p.a);
    widest = max(widest, abs(across(x, z)));
  }
}
assert(widest < canal.half - 0.3, "barca contro il muro " + widest);

// Every lot, eaves included, stands clear of the water and its walkway.
for (const h of place.state.houses) {
  const f = frame(h, eave(h));
  for (const a of [-1, 0, 1])
    for (const b of [-1, 0, 1]) {
      const [x, z] = f.world(a * f.a, b * f.b);
      assert(abs(across(x, z)) > canal.half + 1.2, "casa in acqua " + h.id);
    }
  assert.deepEqual(home(h), h);
  assert(h.floors <= tallest(h.style));
}
assert(place.state.houses.filter((h) => h.style === 4).length >= 4);
console.log(
  place.state.houses.length,
  "edifici, scafo entro",
  widest.toFixed(2),
);
