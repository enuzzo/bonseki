// The score: who sounds in a place, from which point, how loud. It knows
// nothing of Web Audio. The desk (desk.mjs) plays what is written here.
import { plate } from "../land/plate.mjs";
import { frame, foundation } from "../streets/lot.mjs";
import { dimensionsOf } from "../streets/stature.mjs";
import { rainPower } from "../weather/rain-power.mjs";
import { seaState } from "../water/seaState.mjs";
import { rockOf } from "../land/lithology.mjs";
import { basin, burner } from "../buildings/coast-house.mjs";
import { thickets } from "./thickets.mjs";
import { ears, around } from "./ears.mjs";

const { abs, sin, cos, min, max, hypot, sqrt, exp, PI } = Math;
const unit = (x) => max(0, min(1, x));
const ramp = (a, b, x) => {
  const t = unit((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Where things are. Made on demand, after the population worker has delivered
// a new world. A water sample without a bank is open water, never surf.
export function survey(s, field) {
  const { height, localLevel, falls, crowns } = field;
  const shore = [],
    perches = [],
    houses = [],
    roofs = [],
    kitchens = [],
    drops = [],
    pools = [],
    fires = [];
  let wet = 0,
    dry = 0;
  const last = [],
    p = plate(s),
    { hx, hz } = p;
  for (let z = -hz; z <= hz; z += 2) {
    let left;
    for (let x = -hx, i = 0; x <= hx; x += 2, i++) {
      const y = localLevel(x, z);
      const water = height(x, z) < y - 0.015;
      if (water) wet++;
      else dry++;
      if (left != null && left !== water) shore.push({ x: x - 1, z, y });
      if (last[i] != null && last[i] !== water) shore.push({ x, z: z - 1, y });
      left = last[i] = water;
    }
  }
  const seen = new Set();
  const perch = (x, y, z) => {
    const key = Math.round(x) + "," + Math.round(z);
    if (seen.has(key)) return;
    seen.add(key);
    perches.push({ x, y, z });
  };
  for (const [k, x, z] of s.garden)
    if (k > 0 && (k <= 5 || k === 11)) perch(x, height(x, z) + 3, z);
  for (const [x, y, z] of crowns?.() ?? []) perch(x, y + 3, z);
  for (const h of s.houses) {
    const box = frame(h),
      foot = height(h.x, h.z),
      top = foot + dimensionsOf(h).walls,
      [x, z] = box.world(0, box.b + 0.18);
    houses.push({ box, top });
    roofs.push({ x, z, y: min(top, foot + 3), box });
    if (h.shop === 1 || h.shop === 3 || h.shop === 5)
      kitchens.push({ x, z, y: foot + 1.6, box });
    if (h.style === 6) {
      // Water laps where it meets the clear walls and the mouth of the skimmer.
      const { x0, x1, z0, z1 } = basin,
        floor = foundation(h, height, localLevel(h.x, h.z)).base,
        rim = (a, b, more) => {
          const [x, z] = box.world(a, b);
          pools.push({ x, y: floor + basin.y, z, box, ...more });
        };
      for (let z = z0 + 1; z < z1; z += 1.8) rim(x0, z);
      for (let x = x0 + 0.8; x < x1; x += 1.4) rim(x, z1);
      rim(x1, z0 + 1.2, { mouth: true });
      const [a, b] = box.world(burner.x, burner.z);
      fires.push({ x: a, y: floor + burner.y + 0.1, z: b, box });
    }
  }
  for (const f of falls) {
    const strength = 1 - exp(-0.7 * sqrt(max(0, (f.y - f.footY) * f.q)));
    if (strength > 0)
      drops.push({ x: f.footX, z: f.footZ, y: s.level + f.footY, strength });
  }
  const cliff = s.type === 2 && !!rockOf(s)?.scan;
  return {
    revision: field.revision,
    hx,
    hz,
    shore,
    perches,
    houses,
    roofs,
    kitchens,
    drops,
    pools,
    fires,
    // A cliff over the open sea: the swell works far below, and what lives on
    // the hill lives in the scrub.
    cliff,
    singers: cliff ? thickets(s, height, houses, pools) : [],
    water: unit(wet / 35),
    land: unit(dry / 55),
    trees: unit(perches.length / 24),
    city: unit(s.houses.length / 18),
    shops: unit(s.houses.filter((h) => h.shop).length / 8),
  };
}

// Distances and falloffs of each family, in one place. The river is as loud as
// written one metre from its surface (enuzzo, 2026-12-31), and fades from there.
export const reach = {
  river: { near: 1, roll: 0.75, wide: 2.5 },
  ripple: { near: 1, roll: 0.75, wide: 0.4 },
  wave: { near: 1.5, roll: 0.72, wide: 2 },
  surf: { near: 3, roll: 0.65, wide: 5 },
  // Off a cliff the two halves of a wave part: the weight carries, the hiss does
  // not. Surf is as loud as written one metre from the water, like the river.
  swell: { near: 6, roll: 0.5, wide: 16 },
  foam: { near: 1, roll: 0.95, wide: 2 },
  fall: { near: 1.5, roll: 0.75, wide: 1.2 },
  pool: { near: 0.8, roll: 1, wide: 0.3 },
  flame: { near: 0.7, roll: 1, wide: 0.7 },
  hull: { near: 1.5, roll: 0.9, wide: 1.6 },
  wood: { near: 1.5, roll: 0.9, wide: 0.6 },
  leaves: { near: 3.5, roll: 0.75, wide: 3 },
  song: { near: 6, roll: 0.8, wide: 0.3 },
  insect: { near: 2, roll: 0.8, wide: 0.3 },
  cricket: { near: 1.5, roll: 0.75, wide: 0.2 },
  gull: { near: 14, roll: 0.8, wide: 1 },
  kitchen: { near: 1.5, roll: 0.9, wide: 0.8 },
  roof: { near: 2, roll: 0.75, wide: 1.5 },
  rain: { near: 5, roll: 0.6, wide: 30 },
};

// `live` is what moves by itself: the boat now, and how fast it goes.
export function score(s, pose, sites, live = {}, clock = 0) {
  const ear = ears(pose);
  const rain = rainPower(s),
    winter = s.season === 4 || s.weather === 5;
  const sun = unit(0.5 + 2.6 * sin(((s.hour - 6) * PI) / 12));
  // Blackbirds keep the last hour of the day for themselves.
  const dusk = max(0, 1 - abs(s.hour - 18.6) / 1.3);
  // On a cliff the wind of the state is the one that raised the sea. The terraces
  // stand in its lee, where an evening has a breeze.
  const wind = unit(s.wind / 15) * (sites.cliff ? 0.12 : 1),
    sea = seaState(s);
  const wave = s.type === 4 ? 0 : unit(sea.amp * 0.88);
  const exposed = s.type === 0 || s.type === 2 ? 1 : 0.28;
  // Slow waves that never meet again: a breath takes half a minute.
  const breath =
    1 +
    0.24 * sin(clock * 0.217) +
    0.16 * sin(clock * 0.131 + 1) +
    0.08 * sin(clock * 0.347 + 2);
  const air = unit(0.06 + wind ** 0.7) * (winter ? 0.78 : 1) * 0.76 * breath;
  const beds = [],
    events = [];
  // rms of filtered noise, or the gain of a recorded texture.
  const band = (id, bus, how, points, rms, hz, q, more) => {
    if (rms > 1e-5)
      for (const p of around(ear, points, how))
        beds.push({
          id: id + p.q,
          bus,
          ...how,
          ...p,
          rms,
          hz,
          q,
          ...more?.(p),
        });
  };
  const texture = (id, bus, how, points, take, gain, more) => {
    if (gain > 1e-4)
      for (const p of around(ear, points, how))
        beds.push({ id: id + p.q, bus, ...how, ...p, take, gain, ...more });
  };
  const event = (kind, bus, how, points, takes, rate, gain, more) => {
    if (rate > 0 && gain > 1e-4 && points.length)
      events.push({ kind, bus, ...how, points, takes, rate, gain, ...more });
  };

  // Water. Only a quick river is a continuous sound. Slow water is silence with
  // a ripple here and there against the stone, each at its own point.
  const flow = s.type === 4 ? unit(s.current / 2.2) * sites.water : 0;
  const quick = ramp(0.85, 1.35, s.current) * flow;
  const back = 0.5 + 0.5 * cos(1.79 * clock);
  band(
    "stream",
    "water",
    reach.river,
    sites.shore,
    0.018 * quick * (0.89 + 0.14 * back),
    451 + 421 * flow,
    0.47,
  );
  band(
    "chatter",
    "water",
    reach.river,
    sites.shore,
    0.009 * quick * (0.74 + 0.4 * back),
    1780,
    0.58,
  );
  event(
    "brook",
    "water",
    reach.ripple,
    sites.shore,
    "~ripple",
    9 * quick,
    0.05 * sqrt(quick),
  );
  if (s.type === 4)
    event(
      "ripple",
      "water",
      reach.ripple,
      sites.shore,
      "ripple",
      (0.75 + 0.9 * flow + wind) * sites.water,
      0.17,
      { least: 0.35 },
    );
  // No beach and no pond at the foot of a cliff.
  const calm =
    (s.type === 4 || sites.cliff ? 0 : 1) *
    sites.water *
    (1 - 0.8 * ramp(0.35, 0.7, wave * exposed));
  event(
    "lake",
    "water",
    reach.wave,
    sites.shore,
    "wave",
    0.55 * calm,
    0.1 + 0.16 * wave,
    { least: 0.9 },
  );
  event("lap", "water", reach.ripple, sites.shore, "ripple", 0.6 * calm, 0.13, {
    least: 0.5,
  });
  event(
    "plop",
    "water",
    reach.ripple,
    sites.shore,
    "bubble",
    sites.cliff ? 0 : 0.12 * sites.water,
    0.05,
    { least: 1.5 },
  );
  // Surf: a sharp crest, a slower wash. Each quarter of the coast has its turn.
  const sea2 = wave * exposed * sites.water * ramp(0.3, 0.6, wave),
    surf = sites.cliff ? 0 : sea2;
  const turn = (q, lag) =>
    0.5 +
    0.5 *
      cos(
        (0.83 + 0.39 * wave) * clock +
          1.9 * q -
          lag +
          0.4 * sin(0.69 * clock + q),
      );
  band(
    "breaker",
    "water",
    reach.surf,
    sites.shore,
    0.026 * surf,
    150,
    0.49,
    (p) => ({ rms: 0.026 * surf * (0.25 + 0.9 * turn(p.q, 0) ** 3) }),
  );
  band(
    "wash",
    "water",
    reach.surf,
    sites.shore,
    0.014 * surf,
    900,
    0.61,
    (p) => ({ rms: 0.014 * surf * (0.15 + turn(p.q, 0.97) ** 1.65) }),
  );
  event(
    "shingle",
    "water",
    reach.surf,
    sites.shore,
    "~shingle",
    7 * surf * (0.6 + unit(s.rockiness * 0.01)),
    0.035 * surf,
  );
  // The ocean under a cliff. A swell every eleven seconds, never quite; it climbs
  // in two and takes the rest to draw back, some sets are heavier, and each
  // quarter of the coast is at its own point of the wave.
  if (sites.cliff) {
    const heave = (q, lag) => {
      const t = clock / 11 + 0.09 * q + 0.05 * sin(0.19 * clock + 2 * q) - lag,
        u = t - Math.floor(t),
        set = 0.72 + 0.28 * sin(0.083 * clock + 1.3 * q);
      return (
        set *
        (u < 0.2 ? sin((u / 0.2) * PI * 0.5) ** 2 : ((1 - u) / 0.8) ** 1.7)
      );
    };
    const roll = sea2 ** 0.5;
    band("swell", "water", reach.swell, sites.shore, 1, 92, 0.55, (p) => ({
      rms: 0.0125 * roll * (0.25 + 0.75 * heave(p.q, 0)),
    }));
    band("boom", "water", reach.swell, sites.shore, 1, 235, 0.6, (p) => ({
      rms: 0.005 * roll * (0.25 + 0.75 * heave(p.q, 0.02)),
    }));
    band("surf", "water", reach.foam, sites.shore, 1, 620, 0.5, (p) => ({
      rms: 0.034 * roll * (0.12 + 0.88 * heave(p.q, 0.05)),
    }));
    band("foam", "water", reach.foam, sites.shore, 1, 2300, 0.45, (p) => ({
      rms: 0.015 * roll * (0.1 + 0.9 * heave(p.q, 0.12)),
    }));
    // Water that finds the joints of the rock: waves of a lake, played slowly.
    event(
      "gully",
      "water",
      reach.foam,
      sites.shore,
      "wave",
      0.4 * roll,
      0.45 * roll,
      { least: 1.2, pitch: 0.56 },
    );
  }
  // Falls: the weight of the water below, the spray above it.
  band(
    "impact",
    "water",
    reach.fall,
    sites.drops,
    0.034,
    224 + 28 * back,
    0.54,
    (p) => ({
      rms: 0.034 * p.strength * (0.86 + 0.15 * cos(clock * 0.92 + p.q)),
    }),
  );
  band(
    "spray",
    "water",
    reach.fall,
    sites.drops,
    0.022,
    1810 + 170 * back,
    0.48,
    (p) => ({ rms: 0.02 * p.strength * (0.75 + 0.3 * back) }),
  );

  // A pool in a breeze: a lap on the clear wall, a gulp at the skimmer, and only
  // for whoever stands beside it. A gas flame breathes over its stones.
  const from = (p) => hypot(p.x - ear.x, p.y - ear.y, p.z - ear.z),
    within = (points, a, b) =>
      points.length ? 1 - ramp(a, b, min(...points.map(from))) : 0;
  const poolside = within(sites.pools, 2.5, 7);
  event(
    "poolside",
    "water",
    reach.pool,
    sites.pools.filter((p) => !p.mouth),
    "ripple",
    0.5 * poolside,
    0.05 * poolside,
    { least: 0.7, pitch: 1.12 },
  );
  event(
    "skimmer",
    "water",
    reach.pool,
    sites.pools.filter((p) => p.mouth),
    "bubble",
    0.16 * poolside,
    0.05 * poolside,
    { least: 2.2, pitch: 0.72 },
  );
  const evening = max(ramp(16.2, 16.9, s.hour), 1 - ramp(5, 6, s.hour)),
    burning = evening * (1 - rain) * within(sites.fires, 1.6, 4),
    gasp =
      0.8 +
      0.13 * sin(5.3 * clock + 1.7 * sin(1.9 * clock)) +
      0.1 * sin(2.3 * clock + 0.6);
  band(
    "flame",
    "air",
    reach.flame,
    sites.fires,
    0.0075 * burning * gasp,
    175 + 30 * gasp,
    0.6,
  );
  band("gas", "air", reach.flame, sites.fires, 0.0011 * burning, 2600, 0.5);

  // The boat: water along the planks, wood that works, the mooring that takes
  // the strain. All of it stands where the hull is now.
  if (live.boat) {
    const { x, z, y = s.level, speed = 0 } = live.boat,
      way = unit(speed / 1.6),
      timber = s.livery === 3,
      restless = unit(0.25 + 0.5 * wave + 0.35 * way + 0.5 * wind);
    const hull = [{ x, y: y + 0.2, z }],
      deck = [{ x, y: y + 0.7, z }];
    texture(
      "hull",
      "boat",
      reach.hull,
      hull,
      "hull",
      0.05 * restless + 0.2 * way,
      { bright: 4200 },
    );
    event(
      "slap",
      "boat",
      reach.hull,
      hull,
      "ripple",
      0.35 + 0.7 * way + 0.5 * wave,
      0.17,
      { least: 0.5, pitch: 0.78 },
    );
    event(
      "creak",
      "boat",
      reach.wood,
      deck,
      "~creak",
      (timber ? 0.2 : 0.09) * (0.5 + restless),
      timber ? 0.05 : 0.03,
      { least: 2.2 },
    );
    event(
      "strain",
      "boat",
      reach.wood,
      deck,
      "thud",
      0.1 * (0.4 + restless),
      0.12,
      { least: 3 },
    );
    // The boatman's pole, or a fender against the quay.
    if (timber || !way)
      event(
        "knock",
        "boat",
        reach.wood,
        deck,
        "knock",
        timber ? 0.13 : 0.05,
        0.11,
        { least: 4 },
      );
  }

  // Air. One breeze, low and hardly there, that has no place; the leaves have.
  beds.push({
    id: "breeze",
    bus: "air",
    here: true,
    rms: 0.0016 * air + 0.006 * air * air,
    hz: 150 + 90 * breath,
    q: 0.71,
  });
  const foliage = sites.trees * (winter && s.treeKind !== 1 ? 0.2 : 1);
  texture(
    "leaves",
    "air",
    reach.leaves,
    sites.perches,
    "leaves",
    foliage * (0.012 + 0.25 * air * breath),
  );

  // Life. Each singer has a tree of its own and waits for the others.
  const quiet = (1 - rain) * (1 - 0.8 * wind) * foliage;
  const stage = (from, n) => {
    const out = [];
    for (let i = 0; i < min(n, sites.perches.length); i++)
      out.push(
        sites.perches[
          Math.floor(((from + i * 0.618) % 1) * sites.perches.length)
        ],
      );
    return out;
  };
  const day = sun * (winter ? 0.3 : 1) * (1 - 0.5 * sites.city);
  event(
    "day birds",
    "life",
    reach.song,
    stage(0.13, 5),
    "tit chaffinch",
    0.13 * day * quiet,
    sites.cliff ? 0.08 : 0.13,
    { least: 3.2, line: "song", bright: 7000 },
  );
  event(
    "blackbird",
    "life",
    reach.song,
    stage(0.47, 2),
    "blackbird",
    0.13 * max(0.3 * day, winter ? 0 : dusk) * quiet,
    sites.cliff ? 0.08 : 0.13,
    { least: 4, line: "song", bright: 5600 },
  );
  const night =
    (1 - sun) * (winter ? 0 : s.season === 1 ? 0.4 : 1) * (1 - rain) * foliage;
  // In the scrub each cricket is one animal: its own bush, pitch and pace. It
  // sings for half a minute, rests as long, and falls quiet when somebody comes near.
  const dark = max(ramp(17.6, 18.5, s.hour), 1 - ramp(4.6, 5.6, s.hour));
  const warm = winter ? 0 : s.season === 1 ? 0.5 : 1;
  for (const [i, p] of sites.singers.entries()) {
    const long = 58 + ((i * 23) % 41),
      u = ((clock + i * 31.7) / long) % 1,
      bout = min(1, max(0, min(u, 0.56 - u) * long)),
      hush = 0.08 + 0.92 * ramp(1, 3.4, from(p)),
      gain =
        (p.field ? 0.014 : 0.026) *
        dark *
        warm *
        max(0, 1 - 6 * rain) *
        hush *
        bout;
    if (gain > 1e-4)
      beds.push({
        id: "cricket" + i,
        bus: "life",
        ...reach.cricket,
        ...p,
        song: p.field ? "field" : "tree",
        gain,
        pitch: 0.955 + 0.09 * ((i * 0.618) % 1),
        every:
          (p.field ? 0.8 : 0.96 + 0.32 * ((i * 0.38) % 1)) *
          (1 + 0.05 * sin(0.13 * clock + i)),
      });
  }
  event(
    "crickets",
    "life",
    reach.insect,
    stage(0.71, 4),
    "chirp cricket",
    sites.cliff ? 0 : 0.22 * night,
    0.05,
    { least: 2.4, line: "insect", bright: 6500 },
  );
  if (exposed === 1 && !sites.drops.length)
    event(
      "gulls",
      "life",
      reach.gull,
      sites.shore.map((p) => ({ ...p, y: p.y + 9 })),
      "~gull",
      0.07 *
        sites.water *
        sites.land *
        (1 - rain) *
        (0.4 + wave) *
        (sites.cliff ? sun : 1),
      0.022,
      { least: 5 },
    );

  // Town. A hum with no place, and the kitchens that have one.
  beds.push({
    id: "town",
    bus: "town",
    here: true,
    rms: 0.0022 * sites.city * (0.4 + 0.6 * sun),
    hz: 135,
    q: 1.24,
  });
  band(
    "stove",
    "town",
    reach.kitchen,
    sites.kitchens,
    0.012 * (0.86 + 0.2 * sin(0.85 * clock)),
    3100,
    0.7,
  );
  band("extractor", "town", reach.kitchen, sites.kitchens, 0.0045, 116, 8.8);
  event("bowls", "town", reach.kitchen, sites.kitchens, "~bowl", 0.7, 0.05, {
    least: 0.6,
  });

  // Weather falls on the whole plate. From outside it, rain is over there.
  if (rain > 0) {
    const under = [
      {
        x: max(-sites.hx, min(sites.hx, ear.x)),
        y: s.level + 1,
        z: max(-sites.hz, min(sites.hz, ear.z)),
      },
    ];
    band(
      "rain",
      "weather",
      reach.rain,
      under,
      0.013 * rain * (0.8 + 0.2 * breath),
      1150,
      0.42,
    );
    const puddles = Array.from({ length: 8 }, (_, i) => ({
      x: under[0].x + 5 * cos(i * 2.4 + 1),
      y: s.level + 0.5,
      z: under[0].z + 5 * sin(i * 2.4 + 1),
    }));
    event(
      "drops",
      "weather",
      reach.roof,
      puddles,
      "~drop",
      13 * rain,
      0.03 * sqrt(rain),
    );
    event(
      "awnings",
      "weather",
      reach.roof,
      sites.roofs,
      "~awning",
      15 * rain * unit(sites.roofs.length / 4),
      0.045 * sqrt(rain),
    );
  }
  return {
    ear,
    beds,
    events,
    under: ear.y < s.level - 0.02,
    echo: unit(0.06 + 0.5 * sites.city + 0.35 * unit(sites.drops.length / 4)),
  };
}
