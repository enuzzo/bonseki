import assert from "node:assert/strict";
import {
  previewClock,
  quality,
  publishCadence,
  cadenceWindow,
} from "../../src/app/governor.mjs";
{
  const canvas = { dataset: {} };
  let reading = "",
    writes = 0;
  const meter = {
    get textContent() {
      return reading;
    },
    set textContent(value) {
      reading = value;
      writes++;
    },
  };
  for (const [limit, n, elapsed, expected, count] of [
    [0, 61, 1016.7, 60, 1],
    [0, 60, 1002, 60, 1],
    [30, 30, 1001, 30, 2],
    [15, 15, 1005, 15, 3],
    [0, 15, 1001, 15, 3],
    [0, 6, 1000, 6, 4],
    [0, 60, 1001, 60, 5],
  ]) {
    publishCadence(canvas, meter, limit, n, elapsed);
    assert.equal(reading, expected + " fps");
    assert.equal(canvas.dataset.cadence, String(limit));
    assert.equal(writes, count);
  }
}
{
  const log = [];
  const meter = cadenceWindow((n, elapsed) => log.push([n, elapsed]));
  meter.drawn(1860);
  for (let i = 1; i < 60; i++) meter.drawn(1860 + (i * 1000) / 60);
  assert.deepEqual(log, []);
  meter.drawn(2860);
  assert.deepEqual(log, [[60, 1000]]);
  // An actual stall must count, including at the sampling boundary.
  meter.drawn(4260);
  assert.deepEqual(log.at(-1), [1, 1400]);
  for (let i = 1; i <= 6; i++) meter.drawn(4260 + (i * 1000) / 6);
  assert.deepEqual(log.at(-1), [6, 1000]);
  meter.drawn(5290);
  meter.reset();
  for (let i = 0; i <= 15; i++) meter.drawn(160000 + (i * 1000) / 15);
  assert.deepEqual(log.at(-1), [15, 1000]);
  assert.equal(log.length, 4);
  console.log(
    "Contatore · avvio separato, 60 intervalli, arresto di 1400 ms, 6 fps reali e ritorno a 15.",
  );
}
const clock = previewClock();
let t = 0;
function play(hz, seconds, active = true) {
  let n = 0;
  for (let i = 0; i < Math.round(hz * seconds); i++) {
    t += 1000 / hz;
    if (active) clock.input(t);
    if (clock.due(t)) n++;
  }
  return n;
}
assert.equal(play(60, 4), 240);
assert.equal(clock.tier, 0);
t += 300;
clock.due(t);
play(60, 2);
assert.equal(clock.tier, 0);
play(48, 2);
assert.equal(clock.tier, 0); // 48Hz screen without dropped frames
play(6, 1);
assert.equal(clock.tier, 4);
play(60, 8);
assert.equal(clock.tier, 4);
play(60, 4);
assert.equal(clock.tier, 3);
play(60, 36);
assert.equal(clock.tier, 0);
play(60, 41, false);
assert.equal(clock.limit, 30);
assert.equal(play(60, 2, false), 60);
play(60, 80, false);
assert.equal(play(60, 2, false), 30);
clock.input(t);
assert.equal(play(60, 2), 120);
assert.equal(clock.tier, 0);
clock.set(2, t);
assert.equal(play(60, 2), 60);
assert.equal(clock.tier, 3);
assert.equal(clock.due(t + 1, true), true);
assert.equal(clock.tier, 3);
play(60, 16, false);
assert.equal(play(60, 2, false), 30);
clock.set(1, t);
assert.equal(play(6, 180, false), 1080);
assert.equal(clock.tier, 0);
assert.equal(clock.limit, 0);
clock.set(0, t);
play(60, 2);
play(30, 2);
const previous = clock.tier;
assert(previous > 0);
clock.wake(t + 30000);
t += 30000;
play(60, 1);
assert.equal(clock.tier, previous);
const nominal = quality(0, 1411, 881, 2);
assert.equal(nominal.ratio, 1.5);
assert.equal(quality(1, 1411, 881, 2).ratio, 1.5);
assert(quality(4, 1411, 881, 2).ratio < 0.84);
assert(!quality(1, 1411, 881, 2).autoSamples);
console.log("Anteprima · 6 / 30 / 48 / 60 Hz, ripresa, scatto e preferenze OK");

const ac = previewClock();
function cycle(seconds, cost, active = true, focus = true) {
  let n = 0;
  for (let j = 0; j < seconds * 60; j++) {
    t += 1000 / 60;
    if (active) ac.input(t);
    if (ac.due(t, false, focus)) {
      n++;
      if (j % 11 === 5)
        ac.sample(typeof cost === "function" ? cost(j) : cost, t);
    }
  }
  return n;
}
ac.wake(t);
assert.equal(
  cycle(4, (j) => (j % 22 === 5 ? 4.1 : 6)),
  240,
);
assert.equal(ac.tier, 0);
cycle(6, (j) => (j % 77 === 5 ? 164 : 5));
assert.equal(ac.tier, 0);
cycle(4, 8.6);
assert.equal(ac.tier, 1);
cycle(30, 11.3);
assert.equal(ac.tier, 2);
cycle(25, 6.8);
assert.equal(ac.tier, 2);
cycle(31, 4.1);
assert.equal(ac.tier, 0);
cycle(13, 0, false);
assert.equal(ac.limit, 30);
cycle(33, 0, false);
assert.equal(ac.limit, 15);
assert.equal(cycle(1, 1), 60);
cycle(2, 1, false, false);
assert.equal(ac.limit, 15);
assert.equal(cycle(2, 11, false, false), 30);
assert.equal(cycle(1, 1, true, true), 60);
assert.equal(ac.limit, 0);
ac.set(1, t);
assert.equal(cycle(26, 30, false, false), 26 * 60);
assert.equal(ac.tier, 0);
console.log("Tempo GPU · mediana, isteresi, finestra inattiva e ritorno OK");

// Opening a place is not evidence of a slow device: shaders compile and the sets
// of objects land one after the other, each with a hitch. The same hitches
// without a word from the page still lower the quality.
for (const told of [true, false]) {
  const c = previewClock(0, 0);
  let ms = 0;
  for (let set = 0; set < 9; set++) {
    if (told) c.settle(ms);
    for (const d of [140, 95, 60, 30, 16.7, 16.7, 16.7]) {
      ms += d;
      c.due(ms);
    }
  }
  assert.equal(c.tier === 0, told);
  // Told or not, a device that stays slow afterwards is found out.
  for (let i = 0; i < 60; i++) c.due((ms += 60));
  assert.ok(c.tier >= 3);
}
// Nobody touches anything while the snow comes down: three minutes at full
// speed, then half of it, never less.
{
  const still = previewClock(0, 0),
    limitAt = (until, falling) => {
      for (let ms = until - 40; ms <= until; ms += 16)
        still.due(ms, false, true, falling);
      return still.limit;
    };
  assert.equal(limitAt(100000, true), 0);
  assert.equal(limitAt(200000, true), 30);
  assert.equal(limitAt(210000, false), 15);
}
