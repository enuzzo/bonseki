import assert from "node:assert/strict";
import { mineralPhase } from "../../src/land/mineral-phase.mjs";
import { places } from "../../src/places/places.mjs";

// Pin the entire original catalogue. Additional locations can use the
// full 31-bit seed range and must pass the same millimetre test below.
const legacy = {
  ciliegi: 6,
  borgo: 7,
  vetro: 10,
  corallo: 12,
  forra: 32,
  lume: 78,
};
for (const [id, seed] of Object.entries(legacy)) {
  assert.equal(places.find((p) => p.id === id)?.state.seed, seed);
  assert.equal(mineralPhase(seed), seed);
}
const f = Math.fround;
function coordinate(x, phase) {
  return f(f(1.72 * f(phase)) + f(x));
}
assert.equal(coordinate(0.001, 802917), coordinate(0, 802917));
const seeds = [0, 127, 128, 255, 65536, 802917, 16777217, 2147483647];
for (const seed of new Set([...seeds, ...places.map((p) => p.state.seed)])) {
  const phase = mineralPhase(seed);
  assert(phase >= 0 && phase < 128);
  assert.equal(phase, mineralPhase(seed));
  if (seed > 127) assert.notEqual(phase, mineralPhase(seed - 128));
  for (const x of [-32, -5.7, 0, 1.94, 32]) {
    const delta = coordinate(x + 0.001, phase) - coordinate(x, phase);
    assert(Math.abs(delta - 0.001) < 0.000022);
  }
}
console.log(
  "Origine locale della roccia · sei luoghi invariati, 1 mm risolto per tutto il catalogo e otto semi fino a 2³¹−1.",
);
