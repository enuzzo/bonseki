import assert from "node:assert/strict";
import { byDay, turnClock } from "../../src/app/daybreak.mjs";
import { neonQuarter } from "../../src/places/yokocho.mjs";
import { readState } from "../../src/app/project-file.mjs";

assert.equal(byDay(5.4), false);
assert.equal(byDay(5.5), true);
assert.equal(byDay(18.75), false);

const night = neonQuarter();
const half = Object.keys(night.other);
const pick = (s) => Object.fromEntries(half.map((k) => [k, s[k]]));
assert.equal(byDay(night.hour), false, "the alley opens at night");

// Within the same half nothing but the hour moves.
assert.deepEqual(turnClock(night, { hour: 23 }), { hour: 23 });
assert.deepEqual(turnClock(night, { cloud: 10 }), { cloud: 10 });

// Across dawn the halves change places, and back again nothing is lost.
const day = { ...night, ...turnClock(night, { hour: 16.5 }) };
assert.deepEqual(pick(day), night.other);
assert.deepEqual(day.other, pick(night));
const set = { ...day, ...turnClock(day, { cloud: 5 }) };
const back = { ...set, ...turnClock(set, { hour: night.hour }) };
assert.deepEqual(pick(back), pick(night), "the night returns as it was");
assert.equal(back.other.cloud, 5, "and the day keeps what was set by hand");

// A place without two halves is left alone.
const { other: _, ...plain } = night;
assert.deepEqual(turnClock(plain, { hour: 12 }), { hour: 12 });

// Saved projects carry it; anything unexpected in it is refused.
assert.deepEqual(readState(night).other, night.other);
assert.equal(readState(plain).other, undefined);
assert.throws(() => readState({ ...night, other: { houses: [] } }));
assert.throws(() => readState({ ...night, other: { cloud: 900 } }));
console.log("daybreak: day and night change places");
