// The small train of Riomaggiore: it stops over the cove, goes into the hill on one
// side and on the other, and returns, and nobody sees it where there should be rock.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";
import { elevation } from "../../src/land/bathymetry.mjs";
import { plate } from "../../src/land/plate.mjs";
import { foundation, frame } from "../../src/streets/lot.mjs";
import { deck } from "../../src/streets/quay.mjs";
import {
  alongLine,
  castRailway,
  fromLine,
  onRailway,
} from "../../src/streets/railway.mjs";
import {
  carsAt,
  course,
  headAt,
  pace,
  round,
  stock,
} from "../../src/streets/shuttle.mjs";
import { riomaggiore } from "../../src/places/riomaggiore.mjs";

const s = readState({ ...initial, ...riomaggiore() }),
  p = plate(s),
  line = s.railway,
  way = course(line);
assert.deepEqual(readState(structuredClone(s)).railway, line);
for (const wrong of [
  { size: 0.1 },
  { coat: 9 },
  { bore: undefined },
  { turn: 400 },
  { bend: [1, 9] },
  { tracks: [line.tracks[0], line.tracks[0] - 1] },
])
  assert.throws(() => readState({ ...s, railway: { ...line, ...wrong } }));

// A turned line and the plate agree on where a point is.
const [u, v] = alongLine(line, ...fromLine(line, 7, -3));
assert(Math.hypot(u - 7, v + 3) < 1e-9);

// Under the ground on both sides of the cove, and under every house it passes.
const ground = (x, z) => elevation(s, x, z),
  floor = (x, z) => Math.max(ground(x, z), deck(s.quays, x, z)),
  houses = s.houses.map((h) => [
    h,
    frame(h),
    foundation(h, floor, s.level).base,
  ]),
  tall = stock.tall * line.size;
let under = 0;
for (let d = 0; d < way.length; d += 0.8) {
  const [x, y, z] = way.at(d),
    open = d >= way.open[0] - 3 && d <= way.open[1] + 3;
  assert(Math.abs(x) < p.hx - 1 && Math.abs(z) < p.hz - 0.8, "off the plate");
  if (!open) assert(ground(x, z) > y + tall, "the train shows at " + [x, z]);
  for (const [h, f, base] of houses) {
    const [a, b] = f.local(x, z);
    if (Math.abs(a) > h.w / 2 + 1 || Math.abs(b) > h.d / 2 + 1) continue;
    under++;
    assert(base > y + tall, "the train goes through house " + h.id);
  }
}
assert(under > 4);
for (const [h, f] of houses)
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    assert(
      !onRailway(line)(...f.world((a * h.w) / 2, (b * h.d) / 2)),
      "on the line: " + h.id,
    );

// It opens at the station, goes out of sight on both sides, never jumps.
const [a, b, c] = way.stops,
  once = round(way);
assert.deepEqual(headAt(way, 0), [b, false]);
assert(Math.abs(headAt(way, once)[0] - b) < 1e-6);
assert(a < way.open[0] && c - way.train > way.open[1] && c <= way.length);
assert(b - way.train > way.open[0] - 1 && b < way.open[1] + 1);
let last = b,
  low = b,
  high = b;
for (let t = 0; t < once; t += 1 / 60) {
  const [head] = headAt(way, t);
  assert(Math.abs(head - last) <= pace.speed / 60 + 1e-6, "a jump at " + t);
  last = head;
  low = Math.min(low, head);
  high = Math.max(high, head);
}
assert(Math.abs(low - a) < 1e-6 && Math.abs(high - c) < 1e-6);
const cars = carsAt(way, b, line.size);
assert.equal(cars.length, stock.cars);
for (let i = 1; i < cars.length; i++) {
  const d = Math.hypot(...[0, 1, 2].map((k) => cars[i][k] - cars[i - 1][k]));
  assert(Math.abs(d - (stock.long + stock.gap) * line.size) < 0.05);
}

const cast = castRailway(line, p, ground);
assert.equal(cast.length, 1);
for (const { mesh } of cast) {
  assert(mesh.vertices.every(Number.isFinite));
  // The cars that stand still belong to lines without a moving train.
  assert(!mesh.objects.some(([name]) => name.startsWith("car_")));
}
console.log(
  `Trenino · ${p.width} m wide · ${way.length.toFixed(0)} m, a round in ${once.toFixed(0)} s`,
);
