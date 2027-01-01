// The games of the arcade play on for an hour without stopping, and a tired sign
// stutters seldom and for a moment.
import assert from "node:assert/strict";
import {
  arcade,
  GAMES,
  RATE,
  TALL,
  WIDE,
} from "../../src/shops/arcade-games.mjs";
import { tube } from "../../src/props/flicker.mjs";
import { places } from "../../src/places/places.mjs";
import { model } from "../../src/visit/tratti.mjs";

const size = WIDE * TALL * 4,
  layer = (bytes, i) => bytes.slice(i * size, (i + 1) * size),
  differs = (a, b) => a.reduce((n, v, k) => n + (v !== b[k]), 0);

const one = arcade(5),
  two = arcade(5);
assert.equal(one.bytes.length, size * GAMES);
assert.equal(differs(one.bytes, two.bytes), 0, "same seed, same games");
for (let i = 0; i < GAMES; i++)
  for (let k = 3; k < size; k += 4)
    assert.equal(one.bytes[i * size + k], 255, `game ${i} leaves a hole`);

// Sixty looks over an hour: no game may freeze between one and the next.
for (let look = 0; look < 60; look++) {
  const before = one.bytes.slice();
  one.step(2 * RATE);
  for (let i = 0; i < GAMES; i++)
    assert(
      differs(layer(before, i), layer(one.bytes, i)) > 20,
      `game ${i} stands still at look ${look}`,
    );
  one.step(58 * RATE);
}

for (let seed = 1; seed < 9; seed++) {
  let dark = 0,
    spells = 0,
    last = -9;
  const all = 1800 * 60;
  for (let k = 0; k < all; k++) {
    const t = k / 60,
      v = tube(t, seed);
    assert(v > 0 && v <= 1);
    if (v === 1) continue;
    dark++;
    if (t - last > 1.2) spells++;
    last = t;
  }
  assert(dark / all < 0.04, `sign ${seed} is dark too often`);
  assert(spells > 40 && spells < 150, `sign ${seed} stutters ${spells} times`);
}

// Every cabinet of the alleys has its own game, no two alike in one room.
const { district } = model(places.find((p) => p.id === "neon").state);
const rooms = district.filter(({ mesh }) => mesh?.games);
assert(rooms.length >= 2, "the arcades have lost their games");
for (const { mesh } of rooms) {
  const kinds = mesh.games.map((g) => g[5]);
  assert.equal(new Set(kinds).size, kinds.length, "two cabinets play the same");
  for (const [, , , rx, rz] of mesh.games)
    assert(Math.abs(Math.hypot(rx, rz) - 1) < 1e-6);
}
console.log(
  "arcade:",
  rooms.map(({ mesh }) => mesh.games.length).join(" + "),
  "cabinets",
);
