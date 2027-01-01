import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../../src/buildings/rooms.mjs";

const { ROOMS, USES } = R;
// The sheets are pictures: past 16383 rows WebP cannot hold them.
assert.equal(ROOMS.length, 24);
assert(ROOMS.length * 672 < 16384);
assert.equal(new Set(ROOMS).size, 24);
for (const [use, list] of Object.entries(USES))
  for (const i of list) assert(ROOMS[i], use + " names a room that exists");

// The cards the shader walks through: sorted, apart, inside the room.
const cards = JSON.parse(
  readFileSync(
    new URL("../../src/buildings/rooms/cards.json", import.meta.url),
  ),
);
assert.equal(cards.length, ROOMS.length);
cards.forEach((list, i) => {
  assert(list.length > 0 && list.length <= 8, ROOMS[i]);
  list.forEach((z, k) => {
    assert(z > 0 && z < 5, ROOMS[i]);
    if (k) assert(z - list[k - 1] > 0.05, ROOMS[i] + " cards too close");
  });
});
console.log("rooms: sixteen, with their cards in order");

// What a pane says survives the four numbers it has to spare.
for (const [wide, tall, layer, width, seed] of [
  [1.4, 1.9, 0, 4.2, 0],
  [3.1, 2.6, 15, 9.3, 0.5],
  [0.6, 0.8, 11, 6, 0.999],
]) {
  for (const open of [false, true]) {
    const { size, kind } = R.packed(
      { layer, width, seed, open },
      wide,
      tall,
      0.3,
    );
    const back = R.unpacked(size, Math.fround(kind));
    assert.equal(back.open, open);
    assert.equal(back.layer, layer);
    assert(Math.abs(back.wide - wide) < 0.011);
    assert(Math.abs(back.tall - tall) < 0.011);
    assert(Math.abs(back.width - width) < 0.051);
    assert(Math.abs(back.seed - seed) < 0.002);
  }
}

// Rooms fill the whole front, and two neighbours never look alike.
for (const use of Object.keys(USES))
  for (let n = 1; n < 40; n++) {
    let next = 0,
      before = -1;
    const dice = (...k) => R.scatter(n, ...k);
    R.rooms(n, 1.5, use, dice, (first, span, room) => {
      assert.equal(first, next);
      assert(span > 0);
      assert.notEqual(room.layer, before, use);
      next = first + span;
      before = room.layer;
    });
    assert.equal(next, n);
  }
