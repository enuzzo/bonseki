// Lying snow: deep in the gardens, pressed on the lane, banked beside it, open
// on the paths; and a street whose things stand where they belong.
import assert from "node:assert/strict";
import { readState } from "../../src/app/project-file.mjs";
import { plate } from "../../src/land/plate.mjs";
import { beside, kotikatu } from "../../src/places/kotikatu.mjs";
import { doorstep } from "../../src/buildings/talo.mjs";
import { frame } from "../../src/streets/lot.mjs";
import { along, curve, layPack, PRESSED } from "../../src/weather/snowpack.mjs";

const bent = curve([
  [0, 0],
  [4, 0],
  [8, 3],
]);
assert.ok(bent.at(-1)[2] > 9 && bent.at(-1)[2] < 9.6, "length of a curve");
assert.ok(along(bent, 2, 1)[0] * along(bent, 2, -1)[0] < 0, "two sides");

const s = readState(kotikatu()),
  p = plate(s);
assert.equal(
  layPack({ ...s, snowpack: undefined }, () => 0),
  null,
);
const began = performance.now(),
  pack = layPack(s, () => 0),
  took = performance.now() - began;
assert.ok(took < 6000, "the snow takes too long: " + Math.round(took) + " ms");
const at = pack.at,
  deep = s.snowpack.deep;

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const row = (out) =>
  Array.from({ length: 30 }, (_, i) => {
    const [x, z] = beside(4 + i, out);
    return at(x, z);
  });
const lane = mean(row(0)),
  banks = mean([...row(-2.75), ...row(2.75)]);
assert.ok(lane > 0.005 && lane < 0.12, "a lane is ploughed: " + lane);
assert.ok(banks > lane + 0.2, "the plough leaves banks: " + banks);
assert.ok(
  Math.max(...row(-2.75), ...row(2.75)) < 1.3,
  "banks of a small plough",
);
const garden = mean(
  [-13, -12, -11].flatMap((x) => [12, 14, 16].map((z) => at(x, z))),
);
assert.ok(Math.abs(garden - deep) < 0.15, "a garden keeps its snow: " + garden);

for (const h of s.houses) {
  const [x, z] = frame(h).world(...doorstep(h));
  assert.ok(at(x, z) < 0.2, "house " + h.id + " cannot be reached");
}
const { position, normal, own, index } = pack.mesh;
const n = position.length / 3;
assert.equal(normal.length, 3 * n);
assert.equal(own.length, n);
assert.ok(position.every(Number.isFinite) && normal.every(Number.isFinite));
assert.ok(index.every((i) => i < n));
for (let i = 0; i < position.length; i += 3)
  assert.ok(
    Math.abs(position[i]) <= p.hx + 0.01 &&
      Math.abs(position[i + 2]) <= p.hz + 0.01,
    "snow beyond the plate",
  );

// Nothing but the plough's own markers may stand on the lane.
const middle = curve(s.snowpack.lanes[0].at);
for (const [name, x, z] of s.things) {
  const out = Math.abs(along(middle, x, z)[0]);
  assert.ok(out > 2.2, name + " stands on the lane: " + out.toFixed(2));
}
assert.ok(PRESSED > 0);
console.log(
  `snow: ${Math.round(took)} ms, lane ${lane.toFixed(2)}, banks ${banks.toFixed(2)}, garden ${garden.toFixed(2)} m`,
);
