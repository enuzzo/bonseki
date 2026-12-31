import { plate } from "../land/plate.mjs";
import { frame } from "../streets/lot.mjs";
import { rainPower } from "../weather/rain-power.mjs";
import { seaState } from "../water/seaState.mjs";

const { abs, sin, cos, min, max, hypot, sqrt, exp, PI } = Math;
const unit = (x) => max(0, min(1, x));

// This survey is made on demand after the population worker has delivered a
// new world. A water sample without a bank is open water, never surf.
export function survey(s, field) {
  const { height, localLevel, falls, trees } = field;
  const shore = [],
    forest = [],
    houses = [],
    kitchen = [],
    drops = [];
  let wet = 0,
    dry = 0;
  const last = [],
    { hx, hz } = plate(s);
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
  for (const [k, x, z] of s.garden) {
    if (k > 0 && (k <= 5 || k === 11))
      forest.push({ x, z, y: height(x, z) + 1.8 });
  }
  let shops = 0;
  for (const h of s.houses) {
    const box = frame(h),
      [x, z] = box.world(0, box.b + 0.18);
    const entrance = { x, z, y: height(h.x, h.z) + 1.6, box };
    houses.push(entrance);
    if (h.shop) shops++;
    if (h.shop === 1 || h.shop === 3 || h.shop === 5) kitchen.push(entrance);
  }
  let power = 0;
  for (const f of falls) {
    const strength = sqrt(max(0, (f.y - f.footY) * f.q));
    if (strength > 0) {
      power += strength;
      drops.push({ x: f.footX, z: f.footZ, y: s.level + f.footY, strength });
    }
  }
  return {
    revision: field.revision,
    shore,
    forest,
    houses,
    kitchen,
    drops,
    water: unit(wet / 35),
    land: unit(dry / 55),
    trees: unit((trees + forest.length) / 32),
    shops,
    power: 1 - exp(-power * 0.42),
  };
}

// Spatial cues follow the part of the miniature in focus. A 70 m orbit
// should still sound like standing at the bank, with a broader stereo field
// as we lean in. For walls the segment is tested in the building's axes.
function occlusion(from, to, houses) {
  for (const house of houses) {
    const box = house.box;
    if (box === to.box || box.covers(from.x, from.z)) continue;
    const [u, v] = box.local(from.x, from.z);
    const [x, z] = box.local(to.x, to.z);
    let lo = 0,
      hi = 1;
    for (const [a, b, r] of [
      [u, x, box.a],
      [v, z, box.b],
    ]) {
      if (abs(b - a) < 1e-6) {
        if (abs(a) > r) {
          hi = -1;
          break;
        }
      } else {
        const l = (-r - a) / (b - a),
          h = (r - a) / (b - a);
        lo = max(lo, min(l, h));
        hi = min(hi, max(l, h));
      }
    }
    if (lo < hi) return 0.47;
  }
  return 1;
}

export function soundModel(s, pose, sites) {
  const { eye: e, target: t } = pose;
  const dx = e[0] - t[0],
    dz = e[2] - t[2];
  const r = max(0.001, hypot(dx, dz)),
    dist = hypot(r, e[1] - t[1]);
  const wide = dist / (dist + 24),
    near = 1 - wide;
  const from = {
    x: t[0] + (dx / r) * min(2, r * 0.46),
    z: t[2] + (dz / r) * min(2, r * 0.46),
  };
  function source(points, range, screen = false) {
    let best = null,
      gain = 0,
      side = 0;
    for (const p of points) {
      const x = p.x - from.x,
        z = p.z - from.z;
      const d = hypot(x, z);
      // Softly blend the directions of adjacent pieces of bank.
      const k = (p.strength || 1) ** 0.4 / (1 + (d / range) ** 2);
      if (!best || best.k < k) best = { p, k, d };
      const w = k * k;
      gain += w;
      side += (w * (x * dz - z * dx)) / (r * (d + 2.5));
    }
    if (!best) return { pan: 0, volume: 0, colour: 0 };
    const wall = screen ? occlusion(from, best.p, sites.houses) : 1;
    const focus = range / (range + best.d);
    return {
      pan: ((0.45 + 0.53 * near) * side) / gain,
      volume: (0.24 * wide + (0.52 + 0.48 * near) * focus) * (0.4 + 0.6 * wall),
      colour: wall * (0.22 + 0.78 * focus * (0.54 + 0.46 * near)),
    };
  }
  const bank = source(sites.shore, 9, true),
    falls = source(sites.drops, 14, true);
  const roof = source(sites.houses, 9),
    kitchen = source(sites.kitchen, 5, true);
  const branch = source(sites.forest, 10);
  const rain = rainPower(s),
    winter = s.season === 4 || s.weather === 5;
  const sun = unit(0.5 + 2.6 * sin(((s.hour - 6) * PI) / 12));
  const wind = unit(s.wind / 15),
    sea = seaState(s);
  const wave = s.type === 4 ? 0 : unit(sea.amp * 0.88);
  const exposed = s.type === 0 || s.type === 2 ? 1 : 0.28;
  const gust = unit(0.06 + wind ** 0.7) * (winter ? 0.78 : 1);
  const city = unit(sites.houses.length / 18);
  const trees = sites.trees * (winter && s.treeKind !== 1 ? 0.21 : 1);
  const open = sites.water,
    waterline = bank.volume * open;
  const river = s.type === 4 ? unit(s.current / 2.2) * open : 0;
  const run = falls.volume * sites.power;
  const diner = kitchen.volume * (0.35 + 0.65 * unit(sites.shops / 5));
  const surf = wave * exposed * open;
  const harbour = s.boatMode === 1 && sites.shore.length > 0;
  const rock = unit(s.rockiness * 0.01);
  return {
    wind: gust,
    angle: (s.angle * PI) / 180,
    leaf: trees * (0.14 + gust) * (0.57 + 0.43 * branch.volume),
    surf: surf * (0.46 + 0.76 * waterline),
    wave,
    rock,
    river: river * (0.36 + 0.84 * waterline),
    lap: waterline * (0.32 + 0.25 * wind + 0.52 * wave + 0.63 * river),
    wake: harbour ? waterline : 0,
    fall: run,
    rain,
    roof: rain * roof.volume,
    city: city * (0.32 + 0.64 * sun + 0.34 * rain),
    fan: unit(sites.shops / 8) * roof.volume,
    diner,
    birds:
      sun *
      (1 - rain) *
      (1 - wind) *
      trees *
      (1 - 0.82 * city) *
      (winter ? 0.2 : 1),
    insects: (1 - sun) * (1 - rain) * trees * (winter ? 0 : 1),
    gulls:
      exposed === 1 && !sites.power
        ? open * sites.land * (1 - rain) * (0.3 + 0.7 * wave)
        : 0,
    echo: unit(0.08 + 0.45 * city + 0.39 * sites.power + 0.17 * rock),
    broad: wide,
    bank,
    falls,
    branch,
    kitchen,
    building: roof,
    under: e[1] < s.level - 0.02 ? 1 : 0,
  };
}
