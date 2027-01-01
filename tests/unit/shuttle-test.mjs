// The small train of Riomaggiore: it leaves, goes under the houses, comes out on
// the other side and returns, and nobody sees it where there should be rock.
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
  stretches,
} from "../../src/streets/railway.mjs";
import {
  carsAt,
  course,
  headAt,
  pace,
  ride,
  stock,
} from "../../src/streets/shuttle.mjs";
import { riomaggiore, wide } from "../../src/places/riomaggiore.mjs";

// The village as it opens, and the wider one with a second cove.
for (const place of [riomaggiore, wide]) {
  const s = readState({ ...initial, ...place() }),
    p = plate(s),
    line = s.railway,
    way = course(line);
  assert.equal(stretches(line).length, 2);
  assert.equal(stretches(null).length, 0);
  assert.deepEqual(readState(structuredClone(s)).railway, line);
  for (const wrong of [
    { size: 0.1 },
    { coat: 9 },
    { bore: undefined },
    { turn: 400 },
    { far: { ...line.far, far: line.far } },
    { far: { ...line.far, from: -300 } },
  ])
    assert.throws(() => readState({ ...s, railway: { ...line, ...wrong } }));

  // A turned line and the plate agree on where a point is.
  for (const part of stretches(line)) {
    const [x, z] = alongLine(part, ...fromLine(part, 7, -3));
    assert(Math.hypot(x - 7, z + 3) < 1e-9);
  }

  // Under the ground between the two mouths, and under every house it passes.
  const ground = (x, z) => elevation(s, x, z),
    floor = (x, z) => Math.max(ground(x, z), deck(s.quays, x, z)),
    houses = s.houses.map((h) => [
      h,
      frame(h),
      foundation(h, floor, s.level).base,
    ]),
    tall = stock.tall * line.size;
  let under = 0;
  for (let u = 0; u < way.length; u += 0.8) {
    const [x, y, z] = way.at(u),
      open = way.open.some(([a, b]) => u >= a - 3 && u <= b + 3);
    assert(Math.abs(x) < p.hx - 1 && Math.abs(z) < p.hz - 0.8, "off the plate");
    if (!open) assert(ground(x, z) > y + tall, "the train shows at " + [x, z]);
    for (const [h, f, base] of houses) {
      const [a, b] = f.local(x, z);
      if (Math.abs(a) > h.w / 2 + 1 || Math.abs(b) > h.d / 2 + 1) continue;
      under++;
      assert(base > y + tall, "the train goes through house " + h.id);
    }
  }
  assert(under > 10);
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

  // To and fro: it waits, never jumps, and arrives where it has to stop.
  const [a, b] = way.stops,
    once = ride(way) + pace.wait;
  assert.deepEqual(headAt(way, 0), [a, false]);
  assert(Math.abs(headAt(way, once)[0] - b) < 1e-6);
  assert(Math.abs(headAt(way, 2 * once)[0] - a) < 1e-6);
  assert(a - way.train >= 0 && b < way.length);
  let last = headAt(way, 0)[0];
  for (let t = 0; t < 2 * once; t += 1 / 60) {
    const [head] = headAt(way, t);
    assert(Math.abs(head - last) <= pace.speed / 60 + 1e-6, "a jump at " + t);
    last = head;
  }
  const cars = carsAt(way, a, line.size);
  assert.equal(cars.length, stock.cars);
  for (let i = 1; i < cars.length; i++) {
    const d = Math.hypot(...[0, 1, 2].map((k) => cars[i][k] - cars[i - 1][k]));
    assert(Math.abs(d - (stock.long + stock.gap) * line.size) < 0.05);
  }

  const cast = castRailway(line, p, ground);
  assert.equal(cast.length, 2);
  assert.notEqual(cast[0].h.id, cast[1].h.id);
  for (const { mesh } of cast) {
    assert(mesh.vertices.every(Number.isFinite));
    // The cars that stand still belong to lines without a second stretch.
    assert(!mesh.objects.some(([name]) => name.startsWith("car_")));
  }
  console.log(
    `Trenino · ${p.width} m wide · ${way.length.toFixed(0)} m, ${ride(way).toFixed(0)} s`,
  );
}
