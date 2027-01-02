// Objects a place sets down one by one: [name, x, z, turn in degrees, metres above
// the floor, size, paint, lean along x, lean along z]. Each finds the floor under it,
// or floats. In a cave that floor is the one under the vault; on a slipway it is the ramp.
import { inCave } from "../land/cave.mjs";
import { rampHeight, onSlipway } from "../streets/slipway.mjs";
import { deck } from "../streets/quay.mjs";
const { PI, abs, cos, hypot, max, sin } = Math;

// Paint over the colours of an object: 0 leaves it as it is. The number of the
// paint travels in front of the point of its chance.
export const hues = [
  [1, 1, 1],
  // Rubber boats: orange, yellow, white.
  [1.9, 0.52, 0.12],
  [1.9, 1.05, 0.12],
  [1.9, 1.9, 1.85],
  // Quarried blocks: bleached (canvas in the sun too), warm, grey.
  [1.3, 1.3, 1.27],
  [1.08, 0.97, 0.82],
  [0.74, 0.76, 0.78],
  // Leaves that a dry summer has dulled.
  [0.8, 0.7, 0.72],
  // An open window with somebody at home: its curtains glow after dark.
  [1, 1, 1.05],
];
export const AWAKE = hues.length - 1;
// Which of the windows that stand open are lit, by the number of the room behind
// (the shader of the rooms, buildings/rooms.js, follows the same rule).
export const awake = (seed) => seed > 0.26 && seed < 0.72;

// What a thing covers of the floor, half its width and half its depth, and how
// dark it is under it: nothing stands on legs or hangs and still blackens the sand.
// No plant grows through it.
const covers = {
  anchor: [0.7, 0.9, 0],
  sailcloth_a: [2.2, 1.7, 0.6],
  sailcloth_b: [1.6, 1.3, 0.6],
  plank_a: [0.8, 0.16, 0.4],
  plank_b: [0.8, 0.2, 0.7],
  bottles: [0.35, 0.25, 0.6],
  hearth: [0.7, 0.7],
  faggots: [0.6, 0.2],
  boots: [0.3, 0.16],
  carved_a: [0.8, 0.5],
  carved_b: [0.46, 0.38],
  dig: [1.05, 1.05, 0],
  spade: [0.12, 0.1, 0.5],
  letter: [0.14, 0.08],
  crab_a: [0.12, 0.08, 0.7],
  crab_b: [0.12, 0.07, 0.7],
  crab_c: [0.12, 0.09, 0.7],
  macaw: [0.12, 0.12],
  turtle: [0.4, 0.44],
  flag: [0.2, 0.2, 0],
  hammock_a: [0.3, 0.3, 0],
  kettle: [0.7, 0.7, 0],
  line: [1.6, 0.1, 0],
  log_a: [1.5, 0.13],
  log_b: [1.5, 0.13],
  longboat: [0.95, 3.7],
  prop_a: [0.14, 0.14],
  prop_b: [0.14, 0.14],
  prop_c: [0.14, 0.14],
  sacks_a: [0.6, 0.55],
  sacks_b: [0.4, 0.2],
  scaffold: [1.9, 0.5, 0.3],
  ship: [9.5, 2.6, 0],
  stake: [0.15, 0.15],
  table: [1, 0.44, 0.8],
  tackle: [0.7, 0.2, 0.5],
  tarpot: [0.3, 0.3],
  tent_a: [1.5, 1.1],
  barrel_a: [0.33, 0.33],
  barrel_b: [0.33, 0.33],
  barrel_wine: [0.34, 0.34],
  bucket_a: [0.17, 0.17],
  bucket_b: [0.26, 0.26],
  cannon: [0.42, 1],
  chest: [0.47, 0.26],
  crate: [0.41, 0.21],
  hand_lantern: [0.12, 0.12],
  planks: [1.2, 1],
  sabre: [0.02, 0.42],
  stool: [0.2, 0.2],
};

// Nothing grows through what has been set down. In a cave the floor is not the
// ground on which plants stand, so what is there keeps nothing away.
export function takenBy(s) {
  const plots = (s.things ?? [])
    .filter(([name, x, z]) => covers[name] && !inCave(s, x, z))
    .map(([name, x, z, turn, , scale = 1]) => {
      const a = (turn * PI) / 180,
        [wide, deep] = covers[name];
      return [x, z, cos(a), sin(a), wide * scale, deep * scale];
    });
  return plots.length
    ? (x, z, r = 0) =>
        plots.some(([u, v, c, d, wide, deep]) => {
          const dx = x - u,
            dz = z - v;
          return (
            abs(dx * c - dz * d) < wide + r && abs(dx * d + dz * c) < deep + r
          );
        })
    : null;
}

export function loose(s, ground, shade) {
  const slip = s.slipway,
    on = onSlipway(slip);
  // The dark where it meets the floor.
  function cast([name, x, z, turn, lift = 0, scale = 1]) {
    if (!covers[name]) return shade(x, z, 0.5 * scale, 0.5);
    const [wide, deep, dark = 0.97] = covers[name];
    if (lift > 0.1 || !dark) return;
    shade(
      x,
      z,
      wide * scale * 1.55,
      dark,
      deep * scale * 1.55,
      (turn * PI) / 180,
    );
  }
  return (s.things ?? []).map((thing, i) => {
    const [name, x, z, turn, lift = 0, scale = 1, hue = 0] = thing;
    let y = max(ground(x, z), deck(s.quays, x, z)),
      [ex, ez] = [thing[7] ?? 0, thing[8] ?? 0];
    if (slip && on(x, z)) {
      const { top, toe } = slip,
        long = hypot(toe[0] - top[0], toe[2] - top[2]),
        ux = (toe[0] - top[0]) / long,
        uz = (toe[2] - top[2]) / long;
      y = max(
        y,
        rampHeight(slip, (x - top[0]) * ux + (z - top[2]) * uz) + 0.06,
      );
      // It lies along the slope.
      const fall = (top[1] - toe[1]) / long;
      ex = ux * fall;
      ez = uz * fall;
    }
    if (y < s.level - 0.3) {
      y = s.level;
      if (slip) ex = ez = 0;
    } else if (shade) cast(thing);
    return [
      name,
      x,
      y + lift,
      z,
      (turn * PI) / 180,
      scale,
      ex,
      ez,
      hue + ((i * 7) % 10) / 10,
    ];
  });
}
