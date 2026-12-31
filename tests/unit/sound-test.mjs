import assert from "node:assert/strict";
import { initial } from "../../src/app/setup.mjs";
import { home } from "../../src/streets/lot.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { ears, heard, clearTo, around, fade } from "../../src/sound/ears.mjs";
import { survey, score, reach } from "../../src/sound/score.mjs";
import { takes, mark } from "../../src/sound/takes.mjs";
import { gesture } from "../../src/sound/acoustic-gestures.mjs";
import { places } from "../../src/places/places.mjs";

// Ears. Looking north from the south: east is on the right.
const ear = ears({ eye: [0, 2, 10], target: [0, 2, 0] });
const at = (x, z, y = 2) => heard(ear, { x, y, z, near: 1, roll: 1 });
assert(at(8, 0).right > at(8, 0).left && at(-8, 0).left > at(-8, 0).right);
assert(Math.abs(at(0, 0).left - at(0, 0).right) < 1e-9);
assert(at(8, 0).late > 0 && at(-8, 0).late < 0);
for (const h of [at(8, 0), at(0, 40), at(0, 10)])
  assert(Math.abs(h.left ** 2 + h.right ** 2 - 1) < 1e-9);
// Turning round swaps the sides and leaves the distance alone.
const back = ears({ eye: [0, 2, 10], target: [0, 2, 20] });
const turned = heard(back, { x: 8, y: 2, z: 0, near: 1, roll: 1 });
assert(turned.left > turned.right && turned.gain === at(8, 0).gain);
assert(turned.tone < at(8, 0).tone);
// Halfway is twice as loud for a point; farther is duller and more distant.
assert(Math.abs(at(0, 5).gain / at(0, 0).gain - 2) < 1e-9);
assert(at(0, -60).tone < at(0, 0).tone);
assert(at(0, -60).echo / at(0, -60).gain > at(0, 0).echo / at(0, 0).gain);
// Straight down there is still a right hand.
const down = heard(ears({ eye: [0, 9, 0], target: [0, 0, 0] }), {
  x: 3,
  y: 0,
  z: 0,
  near: 1,
});
assert(down.right > down.left);

// The rule of the river (enuzzo, 2026-12-31): full level at one metre from the
// surface, and never more than that; half at two metres and a half.
assert.equal(fade(1, reach.river.near, reach.river.roll), 1);
assert.equal(fade(0.2, reach.river.near, reach.river.roll), 1);
const far = 20 * Math.log10(fade(16, reach.river.near, reach.river.roll));
assert(far < -17 && far > -19, `16 m: ${far}`);

// A bank all round is not louder than its nearest point.
const ring = Array.from({ length: 40 }, (_, i) => ({
  x: 9 * Math.cos(i),
  y: 0,
  z: 9 * Math.sin(i),
}));
const heardFrom = around(
  ears({ eye: [0, 2, 0], target: [1, 2, 0] }),
  ring,
  reach.river,
);
assert.equal(heardFrom.length, 4);
const sum = heardFrom.reduce(
  (s, p) => s + (p.share * fade(Math.hypot(p.x, 2, p.z), 1, 0.75)) ** 2,
  0,
);
assert(Math.sqrt(sum) <= fade(Math.hypot(9, 2), 1, 0.75) * 1.0001);

const days = readState({ ...initial, type: 3, wind: 2, hour: 11, tide: 0 });
const field = {
  revision: 9,
  height: (x) => (x < 0.8 ? -0.3 : 1.04),
  localLevel: () => 0,
  falls: [],
  crowns: () => [
    [6, 1, 0],
    [12, 1, 5],
  ],
};
const view = { eye: [0, 5, 12], target: [0, 1, 0] };
const sites = survey(days, field);
const listen = (state = {}, pose = view, land = sites, live) =>
  score({ ...days, ...state }, pose, land, live, 7);
const names = (s) =>
  new Set(
    [...s.beds, ...s.events].map((e) => (e.kind ?? e.id).replace(/\d$/, "")),
  );
const has = (s, name) => names(s).has(name);
assert(sites.shore.length > 0 && sites.shore.every((p) => p.x === 1));
assert(sites.perches.some((p) => p.x === 6));

// Slow water has ripples and no roar. Only quick water sounds all the time.
const slow = listen({ type: 4, current: 0.7 }),
  quick = listen({ type: 4, current: 2 });
assert(has(slow, "ripple") && !has(slow, "stream") && !has(slow, "chatter"));
assert(has(quick, "stream") && has(quick, "brook"));
const calm = listen();
assert(!has(calm, "breaker") && has(calm, "lake") && !has(calm, "stream"));
assert(has(listen({ type: 0, tide: 4 }), "breaker"));
// No water, no water sound.
const empty = survey(days, { ...field, height: () => 1 });
for (const state of [{}, { type: 0, tide: 4 }, { type: 4, current: 2.1 }]) {
  const dry = listen(state, view, empty);
  assert(![...dry.beds, ...dry.events].some((e) => e.bus === "water"));
}
// Falls sound where the water lands.
const cascade = survey(days, {
  ...field,
  falls: [{ x: 0, z: 0, footX: -4, footZ: 3, y: 4, footY: 0.2, q: 1.37 }],
});
const fall = listen({}, view, cascade).beds.find((b) => /^impact/.test(b.id));
assert(fall.x === -4 && fall.z === 3);

// The boat sounds where it is, more wood in a wooden one, more water under way.
const boat = (speed) => ({ boat: { x: -5, z: 2, speed } });
assert(!has(calm, "creak"));
const moored = listen({ livery: 3 }, view, sites, boat(0)),
  sailing = listen({ livery: 3 }, view, sites, boat(1.5));
const hull = (s) => s.beds.find((b) => /^hull/.test(b.id));
assert(hull(moored).x === -5 && hull(sailing).gain > hull(moored).gain);
assert(has(moored, "knock") && has(moored, "creak"));
const rate = (s, kind) => s.events.find((e) => e.kind === kind)?.rate ?? 0;
assert(
  rate(moored, "creak") >
    rate(listen({ livery: 0 }, view, sites, boat(0)), "creak"),
);

// Birds by day, crickets by night, neither in the snow after dark.
assert(
  rate(calm, "day birds") > 0 && rate(listen({ hour: 23 }), "day birds") === 0,
);
assert(rate(listen({ hour: 23 }), "crickets") > 0);
assert.equal(rate(listen({ hour: 23, season: 4 }), "crickets"), 0);
assert(rate(listen({ hour: 18.6 }), "blackbird") > rate(calm, "blackbird"));
// Rain, not snow.
assert(!has(listen({ weather: 2, rainfall: 0 }), "rain"));
assert(has(listen({ weather: 2, rainfall: 78 }), "rain"));
assert(!has(listen({ weather: 5, rainfall: 100 }), "rain"));

// A kitchen behind a house is duller, seen from above it is not.
const shop = home({ style: 2, angle: 0, w: 4, d: 4, shop: 5 }, 9, -2, 31);
const wall = home({ ...shop, shop: 0, w: 4, d: 4 }, 9, 6, 27);
const town = survey({ ...days, houses: [shop, wall] }, field);
assert.equal(town.kitchens.length, 1);
const street = ears({ eye: [9, 2, 20], target: [9, 2, 0] }),
  sky = ears({ eye: [9, 60, 1], target: [9, 0, 0] });
assert.equal(clearTo(street, town.kitchens[0], town.houses), 0);
assert.equal(clearTo(sky, town.kitchens[0], town.houses), 1);
assert(
  heard(street, { ...town.kitchens[0], ...reach.kitchen }, 0).tone <
    heard(street, { ...town.kitchens[0], ...reach.kitchen }, 1).tone,
);

// Every place, by day and by night: finite, placed, with a take for each call.
for (const { id, state, pose } of places) {
  const land = survey(state, field);
  const mix = score(state, pose, land, { boat: { x: 0, z: 0, speed: 1 } }, 3);
  assert.deepEqual(
    mix,
    score(
      { ...state, seed: 332458 },
      pose,
      land,
      { boat: { x: 0, z: 0, speed: 1 } },
      3,
    ),
    id,
  );
  assert(
    !/null|NaN/.test(JSON.stringify(mix, (k, v) => (k === "box" ? 0 : v))),
    id,
  );
  for (const b of mix.beds) {
    assert(
      b.here || (Number.isFinite(b.x + b.y + b.z) && b.near > 0 && b.wide > 0),
      b.id,
    );
    assert(b.take ? takes[b.take] : b.rms >= 0 && b.hz > 0, b.id);
  }
  for (const e of mix.events)
    for (const t of e.takes.split(" ")) assert(t[0] === "~" || takes[t], t);
}
// The villa over the ocean (enuzzo, 2026-12-31): crickets in the scrub at night, a
// far swell, a pool that is barely there, a gas flame within three metres.
const villa = places.find((p) => p.id === "vetro");
const slopes = {
  revision: 1,
  height: (x) => (x > 14 ? -4 : x < -6 ? 14 - 0.3 * (x + 6) : 14),
  localLevel: () => 0,
  falls: [],
  crowns: () => [[-20, 18, 4]],
};
const coast = survey(villa.state, slopes);
const { box } = coast.houses[0];
const stand = (x, y, z) => {
  const [a, b] = box.world(x, z);
  return { eye: [a, y, b], target: [a, y, b - 1] };
};
const terrace = stand(1.2, 16.65, 4.6);
const hear = (state, pose = terrace, clock = 20) =>
  score({ ...villa.state, ...state }, pose, coast, {}, clock);
const singing = (s) => s.beds.filter((b) => b.song);
assert(coast.cliff && coast.singers.length >= 6);
for (const [i, a] of coast.singers.entries())
  for (const b of coast.singers.slice(i + 1))
    assert(Math.hypot(a.x - b.x, a.z - b.z) > 3);
assert(coast.singers.every((p) => !box.covers(p.x, p.z)));
// Silent by day, in the evening it opens on, in rain and in the cold.
for (const state of [
  { hour: 12 },
  { hour: 17.1 },
  { hour: 22, weather: 2, rainfall: 40 },
  { hour: 22, season: 4 },
])
  assert.equal(singing(hear(state)).length, 0);
assert(singing(hear({ hour: 21 })).length >= 4);
const choir = (hour) =>
  singing(hear({ hour })).reduce((most, b) => Math.max(most, b.gain), 0);
assert(choir(17.8) > 0 && choir(17.8) < choir(18.2) && choir(18.2) < choir(21));
// Each has its own voice, and each rests now and then.
assert(new Set(singing(hear({ hour: 21 })).map((b) => b.pitch)).size >= 4);
for (let i = 0; i < coast.singers.length; i++)
  assert(
    Array.from({ length: 100 }, (_, t) => hear({ hour: 21 }, terrace, t)).some(
      (s) => !s.beds.some((b) => b.id === "cricket" + i),
    ),
  );
// It hushes when somebody comes near its bush.
const bush = coast.singers[0],
  beside = (d) => ({
    eye: [bush.x + d, bush.y, bush.z],
    target: [bush.x, bush.y, bush.z],
  }),
  first = (d) =>
    hear({ hour: 21 }, beside(d), 20).beds.find((b) => b.id === "cricket0");
assert(first(1).gain < 0.2 * first(6).gain);
// No pond at the foot of a cliff. On the terrace the weight of the sea is above
// its hiss; at the water it is surf, at the level written.
assert(!has(hear({}), "lake") && !has(hear({}), "lap"));
const loud = (s, name) =>
  s.beds
    .filter((b) => b.id.replace(/\d$/, "") === name)
    .reduce((m, b) => Math.max(m, b.share * b.rms * heard(s.ear, b).gain), 0);
const rocks = { eye: [14, 1, 0], target: [20, 0, 0] };
for (let t = 0; t < 40; t += 5) {
  const up = hear({}, terrace, t),
    low = hear({}, rocks, t);
  assert(loud(up, "swell") > 4 * loud(up, "foam"), `t ${t}`);
  assert(loud(low, "foam") > 6 * loud(up, "foam"), `t ${t}`);
}
// The pool within a few metres, the flame within three and only from evening on.
const by = stand(-3.7, 16.2, 6);
assert(rate(hear({}, by), "poolside") > 0);
assert.equal(rate(hear({}, stand(6, 16.6, 4)), "poolside"), 0);
const fire = (hour, d) =>
  loud(hear({ hour }, stand(-0.85, 15.6, 3.1 - d)), "flame");
assert(fire(21, 1) > 3 * fire(21, 3) && fire(21, 3) > 0);
assert.equal(fire(21, 4.5), 0);
assert.equal(fire(12, 1), 0);
// Via Sakura by day and by night: no water that never stops (enuzzo, 2026-12-31).
const sakura = places.find((p) => p.id === "sakura");
assert(
  !score(sakura.state, sakura.pose, survey(sakura.state, field)).beds.some(
    (b) => b.bus === "water",
  ),
);

let end = mark;
for (const list of Object.values(takes))
  for (const [from, long] of list) {
    assert(from >= end && long > 0.05);
    end = from + long;
  }

// Exercise every generated buffer without a browser.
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
    "creak",
    "awning",
    "bowl",
    "gull",
    "tree",
    "field",
  ])
    for (let i = 0; i < 7; i++) {
      const data = gesture(ctx, name, i).getChannelData(0);
      assert(Math.abs(data.at(-1)) < 0.0001 && Math.abs(data[0]) < 0.0001);
      assert(data.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
      assert(data.some((v) => Math.abs(v) > 0.99));
    }
}
console.log(
  "Suono · orecchie nella camera, fiume a un metro, sponde, barca, cucina dietro la casa, meteo, 9 gesti × 7 varianti, grilli, oceano, piscina e fuoco della villa, registrazioni",
);
