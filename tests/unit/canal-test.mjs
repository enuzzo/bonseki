import assert from "node:assert/strict";
import {
  across,
  beside,
  canal,
  canalCourse,
  canalGround,
} from "../../src/land/canal.mjs";
import { plate } from "../../src/land/plate.mjs";
import { ferry } from "../../src/boat/ferry.mjs";
import { findPlace, places } from "../../src/places/places.mjs";
import { eave, frame, home, tallest } from "../../src/streets/lot.mjs";
const { abs, cos, sin, max } = Math;

const place = findPlace("sakura");
for (const id of place.formerly) assert.equal(findPlace(id), place);
assert.equal(new Set(places.map((p) => p.id)).size, places.length);

// The hull never touches the walls, over the whole timetable, however long
// the plate is. A longer canal keeps the bends of the shorter one.
let widest = 0;
for (const length of [20, 46, 64, 100, 240]) {
  const board = plate({ width: 48, length }),
    course = canalCourse(board);
  assert(course[0][1] < -board.hz && course.at(-1)[1] > board.hz);
  for (const z of [-15, 0, 15])
    if (abs(z) < board.hz)
      assert(abs(across(2, z, course) - across(2, z)) < 1e-9);
  const guide = ferry(board);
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
      widest = max(widest, abs(across(x, z, course)));
    }
  }
}
assert(widest < canal.half - 0.3, "barca contro il muro " + widest);

// The ground is drawn on a square mesh that cuts across the bends: seen through
// that mesh, it stays under water all along the face of the wall.
{
  const step = 0.4,
    street = 3.2,
    on = (x, z) => {
      const i = Math.floor(x / step),
        j = Math.floor(z / step),
        u = x / step - i,
        v = z / step - j,
        at = (a, b) => canalGround(street, (i + a) * step, (j + b) * step);
      return u + v < 1
        ? at(0, 0) * (1 - u - v) + at(1, 0) * u + at(0, 1) * v
        : at(1, 1) * (u + v - 1) + at(0, 1) * (1 - u) + at(1, 0) * (1 - v);
    };
  for (const side of [-1, 1]) {
    const face = beside(side * canal.half);
    for (let i = 1; i < face.length; i++)
      for (let t = 0; t < 1; t += 0.1) {
        const [x, z] = face[i].map((c, k) => face[i - 1][k] * (1 - t) + c * t);
        assert(on(x, z) < -0.1, "terra fuori dal muro " + [x, z, on(x, z)]);
      }
  }
}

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
