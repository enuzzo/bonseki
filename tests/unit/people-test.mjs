// Who is out in the street is whole, stands still on the soles, holds the
// umbrella in the fist, has room around, and survives a saved project.
import assert from "node:assert/strict";
import fs from "node:fs";
import { neonQuarter } from "../../src/places/yokocho.mjs";
import { frame, home, regulars } from "../../src/streets/lot.mjs";
import { COOK, cooks, kitchen } from "../../src/shops/serving.mjs";
import { placesAtBar } from "../../src/shops/orders.mjs";
import { joinery } from "../../src/buildings/joinery.mjs";
import {
  carried,
  figures,
  held,
  posed,
  soles,
  unpackFigure,
  woven,
} from "../../src/people/people.mjs";
import { GRIP, kinds, umbrella } from "../../src/people/umbrellas.mjs";
import { decodeProject, encodeProject } from "../../src/app/project-file.mjs";
import { initial } from "../../src/app/setup.mjs";

for (const who of figures) {
  const file = fs.readFileSync(
      new URL(`../../src/people/${who}.bin`, import.meta.url),
    ),
    f = unpackFigure(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    );
  assert.equal(f.index.length % 3, 0);
  assert(f.index.every((i) => i < f.count));
  assert(f.joint.every((j) => j < f.joints - 1));
  for (let i = 0; i < f.count; i++)
    assert.equal(
      f.weight.subarray(4 * i, 4 * i + 4).reduce((a, b) => a + b),
      255,
    );
  assert(f.motion.every(Number.isFinite));
  assert.equal(woven(f).length, 3 * f.count);
  // The clip closes on itself, and the feet never leave their place.
  const shape = (k) => posed(f, k, f.place, f.joint, f.weight),
    first = shape(0),
    step = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
  const usual = Math.max(
    ...[1, 40, 90].map((k) => step(shape(k), shape(k + 1))),
  );
  assert(step(shape(f.frames - 1), first) < 1.5 * usual + 0.004, who);
  for (const k of [30, 75, 120])
    soles(shape(k)).forEach(([x, z], i) => {
      const [a, b] = soles(first)[i];
      assert(Math.hypot(x - a, z - b) < 0.02, `${who} slides`);
    });
  const low = Math.min(...first.filter((_, i) => i % 3 === 1));
  assert(Math.abs(low) < 0.01, `${who} stands at ${low}`);
  // Fingers close around the shaft all the way through.
  for (const k of [0, 50, 100]) {
    const [x, y, z] = posed(f, k, Float32Array.of(0, -GRIP, 0)),
      body = shape(k);
    let near = 0;
    for (let i = 0; i < body.length; i += 3)
      if (Math.hypot(body[i] - x, body[i + 1] - y, body[i + 2] - z) < 0.05)
        near++;
    assert(near > 60, `${who} holds nothing at ${k}`);
  }
}
// Who sits at a bar stays on the stool, keeps the feet off the floor or flat on
// it, and holds something all the time.
for (const who of regulars) {
  const file = fs.readFileSync(
      new URL(`../../src/people/${who}.bin`, import.meta.url),
    ),
    f = unpackFigure(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    );
  assert(f.seated, who);
  assert(f.index.every((i) => i < f.count));
  assert(f.joint.every((j) => j < f.joints));
  assert(f.motion.every(Number.isFinite));
  const shape = (k) => posed(f, k, f.place, f.joint, f.weight),
    first = shape(0),
    lowest = (a) => Math.min(...a.filter((_, i) => i % 3 === 1)),
    // What weighs on the seat, 66 cm high: the same points all along.
    seat = [...Array(f.count).keys()].filter(
      (i) =>
        Math.abs(first[3 * i + 1] - 0.72) < 0.06 &&
        Math.hypot(first[3 * i], first[3 * i + 2]) < 0.2,
    );
  assert(seat.length > 30, `${who} does not touch the stool`);
  for (const k of [60, 130, 240, 330]) {
    const now = shape(k),
      moved = [0, 1, 2].map(
        (c) =>
          seat.reduce((t, i) => t + now[3 * i + c] - first[3 * i + c], 0) /
          seat.length,
      );
    assert(lowest(now) > -0.02 && lowest(now) < 0.05, `${who} ${lowest(now)}`);
    assert(Math.hypot(...moved) < 0.03, `${who} slides off the stool`);
  }
  let jump = 0;
  const last = shape(f.frames - 1);
  for (let i = 0; i < f.count; i++)
    // Noodles are let out of sight: only skin and cloth count here.
    if (f.weight[4 * i] < 255 || f.joint[4 * i] < f.joints - 3)
      for (let c = 0; c < 3; c++)
        jump = Math.max(jump, Math.abs(first[3 * i + c] - last[3 * i + c]));
  assert(jump < 0.03, `${who} starts again with a jump of ${jump}`);
}
// The cook stands still on his board while he works, both tools stay in his
// hands and apart from each other, and his round closes.
{
  const file = fs.readFileSync(
      new URL("../../src/people/cook.bin", import.meta.url),
    ),
    f = unpackFigure(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    ),
    // The last four joints: ladle, noodles, strainer, what is poured.
    [LADLE, , STRAINER] = [4, 3, 2, 1].map((n) => f.joints - n),
    of = (test) =>
      [...Array(f.count).keys()].filter(
        (i) => f.weight[4 * i] === 255 && test(f.joint[4 * i]),
      ),
    ladle = of((j) => j === LADLE),
    strainer = of((j) => j === STRAINER),
    body = [...Array(f.count).keys()].filter(
      (i) => f.weight[4 * i] < 255 || f.joint[4 * i] < LADLE,
    ),
    shape = (k) => posed(f, k, f.place, f.joint, f.weight),
    first = shape(0),
    gap = (s, a, b) =>
      Math.hypot(...[0, 1, 2].map((c) => s[3 * a + c] - s[3 * b + c]));
  assert(!f.seated && f.motion.every(Number.isFinite));
  assert(ladle.length > 300 && strainer.length > 1000);
  // What a fist holds neither turns nor slides in it: from the same points of
  // the hand, the same points of the tool are always as far.
  const grips = [ladle, strainer].map((tool) => {
    const near = body
      .filter((i) => f.weight[4 * i] === 255)
      .map((i) => [i, Math.min(...tool.map((j) => gap(first, i, j)))])
      .sort((a, b) => a[1] - b[1])[0][0];
    return tool
      .filter((_, n) => n % 40 === 0)
      .map((j) => [near, j, gap(first, near, j)]);
  });
  for (let k = 0; k < f.frames; k += 25) {
    const now = shape(k),
      low = Math.min(...body.map((i) => now[3 * i + 1]));
    assert(Math.abs(low) < 0.02, `the cook stands at ${low}`);
    soles(now).forEach(([x, z], i) => {
      const [a, b] = soles(first)[i];
      assert(Math.hypot(x - a, z - b) < 0.03, `the cook slides at ${k}`);
    });
    for (const [i, j, far] of grips.flat())
      assert(Math.abs(gap(now, i, j) - far) < 0.006, `a tool slips at ${k}`);
    for (const tool of [ladle, strainer]) {
      // The handle is a bare tube: points only where it begins and ends.
      const [least, most] = [Math.min, Math.max].map((end) =>
          [0, 1, 2].map((c) => end(...tool.map((j) => now[3 * j + c]))),
        ),
        close = body.filter(
          (i) =>
            [0, 1, 2].every(
              (c) =>
                now[3 * i + c] > least[c] - 0.05 &&
                now[3 * i + c] < most[c] + 0.05,
            ) && tool.some((j) => gap(now, i, j) < 0.05),
        );
      assert(close.length > 80, `a tool flies at ${k}: ${close.length}`);
    }
    for (const a of ladle)
      for (let n = 0; n < strainer.length; n += 5)
        assert(gap(now, a, strainer[n]) > 0.02, `the tools clash at ${k}`);
  }
  const last = shape(f.frames - 1),
    jump = Math.max(
      ...body.map((i) =>
        gap(
          [...first.slice(3 * i, 3 * i + 3), ...last.slice(3 * i, 3 * i + 3)],
          0,
          1,
        ),
      ),
    );
  assert(jump < 0.06, `the cook starts again with a jump of ${jump}`);
}
for (const kind of Object.keys(kinds)) {
  const { cover, parts } = umbrella(kind);
  for (const g of [cover, ...parts]) {
    assert([...g.attributes.position.array].every(Number.isFinite));
    assert(
      [...g.attributes.uv.array].every((v) => v >= 0 && v <= 1),
      kind,
    );
  }
}

const place = neonQuarter();
assert.equal(place.people.length, 2);
for (const row of place.people) {
  const [who, x, z] = row;
  assert(figures.includes(who));
  assert(
    carried.includes(held(row, true)) && carried.includes(held(row, false)),
  );
  for (const h of place.houses)
    assert(!frame(h).covers(x, z, 0.3), `${who} stands in house ${h.id}`);
}
// Guests of the houses: each on a stool of its own, turned to the counter, and
// whoever eats noodles has a bowl.
const bars = place.houses.filter((h) => h.guests);
assert(bars.length >= 2);
for (const h of bars) {
  const g = joinery(1, true);
  kitchen(g, h, { oak: 0x553311, pine: 0x775533 }, h.shop === 5 ? 4 : 0);
  const everybody = g.finish().guests,
    guests = everybody.filter(([, , , , who]) => who !== "cook"),
    { seats } = placesAtBar(h);
  // Noodles have a cook, on his board between the fire and the bar.
  const [cook] = everybody.filter(([, , , , who]) => who === "cook");
  assert.equal(!!cook, h.shop === 5);
  if (cook) {
    assert.equal(cook[1], COOK.y);
    assert(cook[2] < -1.6 && cook[2] > -h.d / 2, `the cook is at ${cook[2]}`);
  }
  assert.equal(guests.length, h.guests.length);
  for (const [x, y, z, turn, who] of guests) {
    const [n] = h.guests.find(([, w]) => w === who);
    assert(Math.abs(x - seats[n].x) < 1e-6 && seats[n].stool && y === 0);
    assert(Math.cos(turn) < -0.999 && z < 0);
  }
}
const noodles = joinery(1, true),
  ramen = bars.find((h) => h.shop === 5);
kitchen(
  noodles,
  { ...ramen, guests: [[1, "salaryman"]] },
  { oak: 1, pine: 1 },
  4,
);
assert(
  noodles.finish().guests.every(([, , , , who]) => who === "cook"),
  "noodles without a bowl",
);
assert(!cooks({ ...ramen, guests: undefined }, 4), "nobody to cook for");
assert.equal(
  home({ ...ramen, guests: [[9, "elder"], [1, "cat"], "x"] }).guests,
  undefined,
);
const saved = (guests) =>
  decodeProject(
    encodeProject(
      "vicoli",
      {
        ...initial,
        ...place,
        houses: place.houses.map((h) => (h === ramen ? { ...h, guests } : h)),
      },
      null,
    ),
  ).state.houses.find((h) => h.id === ramen.id).guests;
assert.deepEqual(saved(ramen.guests), ramen.guests);
assert.throws(() => saved([[2, "cat"]]), /clienti/);
const again = (people) =>
  decodeProject(encodeProject("vicoli", { ...initial, ...place, people }, null))
    .state.people;
assert.deepEqual(again(place.people), place.people);
for (const bad of [
  [["cat", 0, 0, 0, "clear", "paper"]],
  [["man", 0, 0, 0, "sword", "none"]],
  [["man", 0, null, 0, "cloth", "none"]],
  [["man", 900, 0, 0, "cloth", "none"]],
])
  assert.throws(() => again(bad), /persona/);
console.log("people:", place.people.map(([w]) => w).join(", "));
