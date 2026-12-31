import { elevation } from "../../src/land/bathymetry.mjs";
import { surveyWater } from "../support/sondaglio.mjs";
import { oldPlace } from "../support/old-places.mjs";
import { places } from "../../src/places/places.mjs";
import { pathObstacles } from "../../src/streets/ways.mjs";
import { initial } from "../../src/app/setup.mjs";
import { home } from "../../src/streets/lot.mjs";
import { roadDefaults } from "../../src/streets/ways.mjs";
export function chart(s) {
  const depth = new Float32Array(4 * 161 * 161);
  for (let j = 0; j <= 160; j++)
    for (let i = 0; i <= 160; i++) {
      const x = i * 0.4 - 32,
        z = j * 0.4 - 32;
      let h = elevation(s, x, z);
      for (const [a, b, r, dy, t, p, f, alt] of s.marks) {
        const u = Math.max(
          0,
          Math.min(1, (1 - Math.hypot(x - a, z - b) / r) / f),
        );
        if (t === 4) h += (alt - h) * p * u * u * (3 - 2 * u);
      }
      depth[(j * 161 + i) * 4] = h - s.level;
    }
  return depth;
}
import assert from "node:assert/strict";
import { helm } from "../../src/boat/helm.mjs";
import { itinerary } from "../../src/boat/itinerary.mjs";
import {
  readPassage,
  fitsHull,
  safePassage,
  surveyPassage,
} from "../../src/boat/pilot.mjs";
import { courseAt, follow } from "../../src/boat/movement.mjs";
import { readState } from "../../src/app/project-file.mjs";
const { abs, hypot, sin, cos, min, max } = Math;
const error = (a, b) =>
  hypot(a.x - b.x, a.z - b.z, cos(a.a) - cos(b.a), sin(a.a) - sin(b.a));
// A straight route with a terminal, independent of any terrain or vessel.
for (const fps of [20, 30, 60, 120]) {
  const run = follow((s) => ({
    x: s,
    z: 0,
    a: 0,
    k: 0,
    stop: max(0, 20 - s),
    end: true,
  }));
  let maxSpeed = 0,
    v = run.read();
  for (let i = 0; i < fps * 16; i++) {
    v = run.advance(1 / fps, 6);
    maxSpeed = max(maxSpeed, v.speed);
    assert(v.x <= 20 && v.speed >= 0);
  }
  assert(v.done && v.speed === 0 && abs(v.distance - 20) < 1e-8);
  assert(maxSpeed > 3 && maxSpeed < 5);
}
assert.equal(readState({ ...initial, voyage: 1, wake: 94 }).wake, 94);
assert.throws(() => readState({ ...initial, voyage: 2 }));
const nav = (world, water, from, choice = 0) =>
  surveyPassage({ id: 1, world, water, from, choice }).plan;
const seat = ([x, z, a]) => ({ x, z, a });
// Both edges of the screen ribbon share the exact centre of the passage.
// In particular no strip may interpolate across a change of gear.
function checkDrawing(plan) {
  const { positions, indices, strands, approach, gap } = itinerary(plan);
  const path = readPassage(plan);
  assert(abs(plan.arc / gap - Math.round(plan.arc / gap)) < 1e-6);
  assert(
    positions.length / 3 < 65536 && strands.length * 3 === positions.length * 4,
  );
  for (let i = 0; i < positions.length / 3; i += 2) {
    const distance = strands[i * 4] + approach;
    const { x, z } = path(max(0, distance));
    for (let n = i; n < i + 2; n++) {
      assert(hypot(positions[n * 3] - x, positions[n * 3 + 2] - z) < 1e-5);
      assert.equal(positions[n * 3 + 1], n === i ? -1 : 1);
    }
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    assert.equal(strands[a * 4 + 2], strands[b * 4 + 2]);
    assert.equal(strands[b * 4 + 2], strands[c * 4 + 2]);
  }
}
// Regression from basin 415. The stern clipped the corner of a
// shoal for less than a single 6.25 cm step backing out of this cove.
{
  const lake = {
    ...initial,
    type: 3,
    bed: 3,
    seed: 533,
    landform: 4,
    islands: 1,
    level: -0.966986141866073,
    depth: 8.919330989941955,
    relief: 10.856753463391215,
  };
  const from = seat([
    1.3383076693862677, -20.2068083435297, -0.49795100794429903,
  ]);
  const { corrected } = surveyWater(lake, chart(lake));
  const occupied = pathObstacles(lake);
  const legal = ({ x, z, a }) => fitsHull(corrected, occupied, x, z, a);
  const k = -0.298,
    length = -2.48;
  const radius = 4;
  const arc = 2 * Math.PI * radius;
  const before = {
    from,
    k,
    length,
    arc,
    course: [
      { ...courseAt(from, k, length), at: 0, k: 1 / radius, length: arc },
    ],
  };
  assert(legal(courseAt(from, k, -1.6875)));
  assert(!legal(courseAt(from, k, -1.6954590751607728)));
  assert(legal(courseAt(from, k, -1.75)));
  assert(
    !safePassage({ ...before, arc: 0 }, corrected, lake),
    "poppa sopra lo scoglio",
  );
  // A stale passage might still be in use during a stroke. At a fixed
  // frame rate, must stop even if both sampled poses would be clear.
  const old = helm(
    (job) => old.receive({ id: job.id, plan: before }),
    () => corrected,
    occupied,
  );
  const state = {
    ...lake,
    boatMode: 2,
    mooring: [from.x, from.z, from.a],
    knots: 6,
  };
  for (let frame = 0; frame < 110; frame++) {
    const pose = old.tick(1 / 20, state, 0, frame !== 0);
    assert(pose.active && legal(pose));
  }
  assert(old.travel() > 1.65 && old.travel() < 1.696, "arresto sulla curva");
  const alternate = nav(lake, corrected, from);
  assert(alternate, "manovra alternativa");
  checkDrawing(alternate);
  const guide = readPassage(alternate);
  for (let d = 0; d < abs(alternate.length) + alternate.arc; d += 0.003)
    assert(legal(guide(d)), "passaggio in retromarcia " + d);
}
const dir = (angle) => Math.atan2(sin(angle), cos(angle));
function runCourse(p, seconds, hz, v, maxKnots = 9) {
  const at = readPassage(p),
    run = follow(at);
  let before = run.read(),
    changes = 0,
    bank = 0,
    reverse = 0;
  for (let i = 0; i < hz * seconds; i++) {
    const s = run.advance(1 / hz, (maxKnots * 1852) / 3600);
    if (Math.sign(s.speed) * Math.sign(before.speed) < 0) changes++;
    if (s.speed < 0) reverse++;
    assert(abs(s.speed - before.speed) < 1.101 / hz, "accelerazione");
    assert(abs(dir(s.a - before.a)) <= 1.17 / hz + 0.001, "prua");
    assert(
      hypot(s.x - before.x, s.z - before.z) <= s.moved + 0.000001,
      "salto",
    );
    assert(v(s.x, s.z, s.a), "fondale o ostacolo " + JSON.stringify(s));
    bank = max(bank, abs(s.k * s.speed * s.speed));
    before = s;
  }
  assert.equal(changes, 0);
  assert.equal(!!reverse, p.length < 0);
  assert(bank < 1.38, "accelerazione laterale " + bank);
  return before;
}
let materialChangesCourse = false;
// The lake house has left the visit, but its narrow water still teaches.
for (const { id, state: s } of [oldPlace("vetro"), ...places].filter(
  // The canal ferry keeps a timetable: canal-test.mjs follows it.
  (t) => t.state.boatMode && t.state.landform !== 5,
)) {
  const raw = chart(s),
    mask = pathObstacles(s);
  const { corrected: bed, closed, ms } = surveyWater(s, raw);
  const old = nav(s, raw, seat(s.mooring));
  const breaks =
    old &&
    surveyPassage({ world: s, water: bed, existing: old }).retain === false;
  if (breaks) materialChangesCourse = true;
  console.log("Fondale con ostacoli", id, {
    closed,
    ms,
    breaks,
    valid: fitsHull(bed, mask, ...s.mooring),
  });
  for (const index of [0, 1]) {
    const p = nav(s, bed, seat(s.mooring), index);
    assert(p);
    checkDrawing(p);
    assert(p.arc > 19 && (!index || p.reach === 0));
    const guide = readPassage(p),
      begin = abs(p.length);
    assert(error(guide(0), seat(s.mooring)) < 1e-7);
    assert(error(guide(begin + p.arc - 1e-6), guide(begin)) < 0.00001);
    const v = (x, z, a) => fitsHull(bed, mask, x, z, a);
    const l = runCourse(p, 75, 60, v),
      m = runCourse(p, 75, 20, v);
    assert(l.distance > p.arc * 2);
    assert(abs(l.distance - m.distance) < 1.35);
    console.log(
      "Passaggio",
      id,
      index,
      "uscita",
      p.length,
      "circuito",
      p.arc.toFixed(2),
      "a 75 s",
      l.distance.toFixed(2),
      m.distance.toFixed(2),
    );
  }
}
assert(
  materialChangesCourse,
  "almeno una rotta deve cambiare per gli ostacoli",
);
const state = {
  ...initial,
  islands: 0,
  depth: 8,
  bed: 5,
  boatMode: 2,
  mooring: [0, 0, 0.2],
};
const world = chart(state);
const tickers = [];
let count = 0,
  current = state,
  stamp = 0,
  block = pathObstacles(state),
  v;
const pilot = helm(
  (job) => tickers.push(job),
  () => world,
  (x, z, r) => block(x, z, r),
);
const step = (n = 1, painting = false) => {
  for (let i = 0; i < n; i++) {
    const prev = v;
    v = pilot.tick(1 / 40, current, stamp, painting);
    if (v.active) {
      assert(fitsHull(world, block, v.x, v.z, v.a));
      if (prev?.active) assert(hypot(prev.x - v.x, prev.z - v.z) < 0.13);
    }
    if (tickers.length) {
      count++;
      const job = tickers.shift();
      pilot.receive(surveyPassage(job));
    }
  }
};
step(145);
assert(v.speed > 2);
const moved = pilot.travel();
const original = pilot.passage();
assert.equal(original.distance, moved);
assert(moved > 3);
const erase = world.slice();
// A distant edit should retain course without losing speed.
world[(5 * 161 + 1) * 4] = 1;
stamp++;
step(33);
assert.equal(pilot.passage().plan, original.plan);
assert(v.speed > 2.56 && count === 2);
// Block the route just beyond the swept bow. The craft must stop, then
// choose another route from the present pose.
const forbidden = readPassage(nav(state, erase, seat(state.mooring)))(
  pilot.travel() + 11,
);
for (let z = 0; z <= 160; z++)
  for (let x = 0; x <= 160; x++)
    if (hypot(x * 0.4 - 32 - forbidden.x, z * 0.4 - 32 - forbidden.z) < 1.7)
      world[4 * (z * 161 + x)] = 0.5;
stamp++;
step(9, true);
assert.equal(pilot.passage(), null);
step(1);
assert.equal(count, 3);
step(8);
assert(v.status === "braking");
assert.equal(pilot.passage(), null);
step(450);
assert.equal(v.status, "cruise");
assert.notEqual(pilot.passage().plan, original.plan);
assert.equal(count, 4);
const sailed = pilot.travel();
assert(sailed > moved + 12);
// The editor can add a pier or a building without changing any sounding.
// In both cases the moving hull must start braking before the barrier,
// choose a new route and remain on the same side of the obstruction.
for (const kind of ["paths", "houses"]) {
  const water = chart(state);
  const charted = nav(state, water, seat(state.mooring));
  const goal = readPassage(charted)(18);
  const world = { ...state };
  let mask = pathObstacles(world),
    requests = 0,
    braked = false,
    prev;
  const captain = helm(
    (job) => {
      requests++;
      captain.receive(surveyPassage(job));
    },
    () => water,
    (x, z, r) => mask(x, z, r),
  );
  for (let i = 0; i < 1100; i++) {
    if (i === 136) {
      const rx = 3 * sin(goal.a),
        rz = -3 * cos(goal.a);
      world[kind] =
        kind === "houses"
          ? [home({ x: goal.x, z: goal.z, w: 4, d: 4, angle: 35 })]
          : [
              {
                ...roadDefaults,
                id: 1,
                points: [
                  [goal.x - rx, goal.z - rz],
                  [goal.x + rx, goal.z + rz],
                ],
              },
            ];
      mask = pathObstacles(world);
      assert(mask(goal.x, goal.z), "ostacolo assente");
    }
    const now = captain.tick(0.025, world, 33);
    if (now.status === "braking") braked = true;
    assert(now.active && fitsHull(water, mask, now.x, now.z, now.a));
    if (prev) assert(hypot(now.x - prev.x, now.z - prev.z) <= 0.12);
    prev = now;
  }
  assert(braked && requests === 3);
  assert(captain.travel() > 34);
}
// A closed basin cannot fit a loop. Opening it makes the same vessel move.
let trapped = world.slice().fill(2);
const pontoons = helm(
  (job) => pontoons.receive(surveyPassage(job)),
  () => trapped,
  () => false,
);
function cut(r) {
  for (let j = 0; j <= 160; j++)
    for (let i = 0; i <= 160; i++) {
      const value = hypot(i - 80, j - 80) < r * 2.5;
      trapped[(j * 161 + i) * 4] = value ? -5 : 2;
    }
}
cut(4.1);
for (let i = 0; i < 100; i++) v = pontoons.tick(0.025, state, 0);
assert.equal(v.status, "no-route");
assert.equal(pontoons.passage(), null);
assert.equal(pontoons.travel(), 0);
cut(26);
for (let i = 0; i < 155; i++) v = pontoons.tick(0.025, state, 1);
assert(pontoons.travel() > 5);
trapped.fill(3);
assert.equal(pontoons.tick(0.025, state, 2).status, "stranded");
cut(26);
for (let i = 0; i < 155; i++) v = pontoons.tick(0.025, state, 3);
assert.equal(v.status, "cruise");
// Accept only replies matching the current bed generation.
const queue = [],
  actor = helm(
    (t) => queue.push(t),
    () => trapped,
    () => false,
  );
actor.tick(0.01, state, 7);
actor.tick(0.01, state, 8);
actor.receive(surveyPassage(queue[0]));
assert.equal(actor.tick(0.08, state, 8).status, "planning");
actor.receive(surveyPassage(queue[1]));
assert.equal(actor.tick(0.08, state, 8).status, "cruise");
console.log(
  "Navigazione · spostamenti, ricalcolo, passaggio ostruito, modifica lontana, ripresa e risposte obsolete.",
);

// No gallery, location name or hand-picked mooring in this sweep.
// The first randomly drawn legal pose is kept, including tight coves.
let rng = 0x9ca5c5;
const draw = () =>
  (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296;
let combined = 0,
  successful = 0,
  legal = 0,
  skim = 0,
  back = 0,
  smallest = Infinity,
  worst = 0;
const worlds = Number(process.env.WORLDS || 42);
const stops = [];
const journeys = [];
const surveyed = [];
for (let seed = 1; seed <= worlds; seed++) {
  const type = Math.floor(draw() * 5);
  const s = {
    ...initial,
    type,
    landform: Math.floor(draw() * 5),
    islands: 1 + Math.floor(draw() * 2),
    relief: 1 + draw() * 10,
    bed: [0, 1, 2, 3, 4][type],
    depth: 4 + 10 * draw(),
    level: draw() * 3 - 1.5,
    seed: Math.round(1000 * draw()),
  };
  let water = chart(s);
  const mask = pathObstacles(s);
  if (process.env.SURVEY) {
    const result = surveyWater(s, water);
    surveyed.push([type, result.closed, result.ms]);
    water = result.corrected;
  }
  for (let n = 0; n < 200; n++) {
    const from = {
      x: -28 + 56 * draw(),
      z: -28 + 56 * draw(),
      a: 6.283 * draw() - 3.1415,
    };
    if (!fitsHull(water, mask, from.x, from.z, from.a)) continue;
    legal++;
    const initial = performance.now(),
      p = nav(s, water, from);
    worst = max(worst, performance.now() - initial);
    if (!p) {
      stops.push([seed, s.type, s.bed, s.seed, from]);
      break;
    }
    successful++;
    if (p.length < 0 || p.approach?.some((t) => t.gear < 0)) back++;
    if (p.approach) {
      combined++;
    }
    const guide = readPassage(p);
    {
      const run = follow(guide);
      let previous = run.read(),
        traced = 0;
      for (let n = 0; n < 1600; n++) {
        const now = run.advance(0.05, 3);
        assert(abs(previous.speed - now.speed) <= 0.056);
        const chord = hypot(previous.x - now.x, previous.z - now.z);
        assert(chord <= now.moved + 0.00001);
        traced += chord;
        assert(fitsHull(water, mask, now.x, now.z, now.a));
        previous = now;
      }
      assert(previous.distance > abs(p.length) + p.arc, "Percorso " + seed);
      assert(traced >= previous.distance * 0.999, "Deriva metrica " + seed);
      journeys.push(traced);
    }
    smallest = min(smallest, p.arc);
    for (let q = 0; q < abs(p.length) + p.arc; q += 0.033) {
      const { x, z, a } = guide(q);
      if (!fitsHull(water, mask, x, z, a)) {
        skim++;
        console.log("Contatto inatteso", seed, q);
        break;
      }
    }
    break;
  }
}
assert.equal(journeys.length + stops.length, worlds);
journeys.sort((a, b) => a - b);
console.log("Distanze in 80 s, metri", {
  stationary: stops.length,
  minimumMoving: +journeys[0].toFixed(2),
  medianMoving: +journeys[Math.floor(journeys.length / 2)].toFixed(2),
  total: +journeys.reduce((sum, d) => sum + d, 0).toFixed(2),
});
console.log("Bacini variabili", worlds, {
  legal,
  successful,
  skim,
  back,
  combined,
  smallest: +smallest.toFixed(2),
  worstMs: Math.round(worst),
});
if (process.env.VERBOSE && stops.length)
  console.log(JSON.stringify(stops.slice(0, 6)));
if (surveyed.length) {
  console.table(
    Array.from({ length: 5 }, (_, i) => {
      const rows = surveyed
        .filter(([t]) => t === i)
        .sort((a, b) => a[2] - b[2]);
      if (!rows.length) return { worlds: 0 };
      return {
        worlds: rows.length,
        cells: Math.round(rows.reduce((v, r) => v + r[1], 0) / rows.length),
        median: +rows[Math.floor(rows.length / 2)][2].toFixed(2),
        worst: +rows.at(-1)[2].toFixed(2),
      };
    }),
  );
}
assert.equal(legal, worlds);
assert.equal(skim, 0);
assert(successful >= worlds * 0.95);
if (worlds === 42 || (worlds === 640 && process.env.SURVEY))
  assert.equal(successful, worlds);
