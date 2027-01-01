// Objects a place sets down one by one: a boat pulled up on the slipway, the
// umbrellas of a bar. Each finds the floor under it, or floats.
import { rampHeight, onSlipway } from "../streets/slipway.mjs";
import { deck } from "../streets/quay.mjs";
const { PI, hypot, max } = Math;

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

export function loose(s, ground, shade) {
  const slip = s.slipway,
    on = onSlipway(slip);
  return (s.things ?? []).map(
    ([name, x, z, turn, lift = 0, scale = 1, hue = 0], i) => {
      let y = max(ground(x, z), deck(s.quays, x, z)),
        ex = 0,
        ez = 0;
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
      const afloat = y < s.level - 0.3;
      if (afloat) {
        y = s.level;
        ex = ez = 0;
      } else shade?.(x, z, 0.5 * scale, 0.5);
      const turned = (turn * PI) / 180;
      return [
        name,
        x,
        y + lift,
        z,
        turned,
        scale,
        ex,
        ez,
        hue + ((i * 7) % 10) / 10,
      ];
    },
  );
}
