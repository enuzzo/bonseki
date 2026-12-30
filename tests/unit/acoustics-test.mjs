import assert from "node:assert/strict";
import { initial } from "../../src/app/setup.mjs";
import { home } from "../../src/streets/lot.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { survey, soundModel } from "../../src/sound/acoustics.mjs";
import { rainPower } from "../../src/weather/rain-power.mjs";
import { gesture, grains } from "../../src/sound/acoustic-gestures.mjs";
import { places } from "../../src/places/places.mjs";

const days = readState({ ...initial, type: 3, wind: 2, hour: 11, tide: 0 });
const field = {
  revision: 9,
  height: (x, z) => (x < 0.8 ? -0.3 : 1.04),
  localLevel: () => 0,
  falls: [],
  trees: 14,
};
const view = { eye: [0, 5, 12], target: [0, 1, 0] };
const sites = survey(days, field);
const listen = (state = {}, pose = view, land = sites) =>
  soundModel({ ...days, ...state }, pose, land);
const calm = listen();
assert.equal(sites.revision, 9);
assert(sites.shore.length > 0 && sites.shore.every((p) => p.x === 1));
assert.equal(calm.surf, 0);
assert(calm.lap > 0 && calm.fall === 0 && calm.diner === 0 && calm.city === 0);
assert(calm.bank.pan > 0);
assert(listen({}, { ...view, eye: [0, 5, -12] }).bank.pan < 0);
assert(listen({}, { ...view, eye: [0, 52, 101] }).lap < calm.lap);
const empty = survey(days, { ...field, height: () => 1 });
assert.equal(listen({}, view, empty).lap, 0);
assert.equal(listen({ type: 0, tide: 4 }, view, empty).surf, 0);
assert.equal(listen({ type: 4, current: 2.1 }, view, empty).river, 0);
assert(
  listen({ type: 4, current: 1.8 }).river >
    listen({ type: 4, current: 0.8 }).river,
);
assert(listen({ type: 0, tide: 3 }).surf > listen({ type: 0, tide: 1 }).surf);
assert(listen({ wind: 12 }).leaf > calm.leaf);
assert.equal(listen({ hour: 23 }).birds, 0);
assert(
  listen({ hour: 23 }).insects > 0 &&
    listen({ hour: 23, season: 4 }).insects === 0,
);
assert.equal(listen({ weather: 2, rainfall: 0 }).rain, 0);
assert.equal(
  listen({ weather: 2, rainfall: 78 }).rain,
  rainPower({ weather: 2, rainfall: 78 }),
);
assert(
  listen({ weather: 3, rainfall: 78 }).rain >
    listen({ weather: 2, rainfall: 78 }).rain,
);
assert.equal(listen({ weather: 5, rainfall: 100 }).rain, 0);
const cascade = survey(days, {
  ...field,
  falls: [{ x: 0, z: 0, footX: -4, footZ: 3, y: 4, footY: 0.2, q: 1.37 }],
});
assert(
  listen({}, view, cascade).fall > 0 && listen({}, view, cascade).falls.pan < 0,
);
const shop = home({ style: 2, angle: 0, w: 4, d: 4, shop: 5 }, 9, -2, 31);
const bare = survey({ ...days, houses: [shop] }, field);
const wall = home({ ...shop, shop: 0, w: 4, d: 4 }, 4, 0.9, 27);
const hidden = survey({ ...days, houses: [shop, wall] }, field);
assert(listen({}, view, bare).diner > 0);
assert(
  listen({}, view, hidden).kitchen.colour <
    listen({}, view, bare).kitchen.colour,
);
assert.equal(
  listen({}, view, survey({ ...days, houses: [wall] }, field)).diner,
  0,
);
for (const { state, pose } of places) {
  const mix = soundModel(state, pose, survey(state, field));
  assert.deepEqual(
    mix,
    soundModel({ ...state, seed: 332458 }, pose, survey(state, field)),
  );
  const channels = [mix.bank, mix.falls, mix.kitchen, mix.building, mix.branch];
  assert(
    channels.every(
      (a) =>
        Math.abs(a.pan) <= 1 && a.volume >= 0 && a.volume <= 1 && a.colour <= 1,
    ),
  );
  assert(!JSON.stringify(mix).includes("null"));
}

// Exercise every generated buffer without a browser. The leading and
// trailing samples must be silent even after truncating an insect call.
for (const sampleRate of [44100, 48000]) {
  const ctx = {
    sampleRate,
    createBuffer(n, length) {
      const channel = new Float32Array(length);
      return { getChannelData: () => channel };
    },
  };
  for (const name of [
    "ripple",
    "drop",
    "shingle",
    "wood",
    "awning",
    "bowl",
    "finch",
    "cricket",
    "gull",
  ]) {
    for (let i = 0; i < 7; i++) {
      const data = gesture(ctx, name, i).getChannelData(0);
      assert(Math.abs(data.at(-1)) < 0.0001 && Math.abs(data[0]) < 0.0001);
      assert(data.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
      assert(data.some((v) => Math.abs(v) > 0.99));
    }
  }
  function pattern(seed, dt) {
    const events = [],
      run = grains(ctx, seed);
    let last = null;
    for (let i = 0; i < Math.round(20 / dt); i++)
      run(
        "drop",
        dt * i,
        dt,
        13,
        0.1,
        0.2,
        1.81,
        (buf, time, level, pan, rate) => {
          assert(buf !== last);
          last = buf;
          assert(rate >= 0.9 && rate <= 1.1 && Math.abs(pan) < 1);
          events.push([+time.toFixed(7), level, pan, rate]);
        },
      );
    return events;
  }
  assert.deepEqual(pattern(326, 0.1), pattern(326, 0.2));
  assert.notDeepEqual(pattern(92, 0.1), pattern(91, 0.1));
}
console.log(
  "Suono · Riva e cascata, cucina e parete, meteo, orientamento, 9 gesti × 7 varianti a 44,1 e 48 kHz, calendario indipendente dai fotogrammi",
);
