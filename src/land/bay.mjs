// A small bay under green cliffs, after Chatham Bay on Isla del Coco: two spurs
// close it like curtains, a thread of water falls from a notch in the wall behind
// the beach. The sea is towards +z.
import { groundNoise } from "./landform.mjs";
const { abs, exp, max, min, tanh } = Math;
const bell = (t, c, w) => exp(-(((t - c) / w) ** 2));
const step = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const over = (a, b, k) => {
  const h = max(0, 1 - abs(a - b) / k);
  return max(a, b) + k * 0.25 * h * h;
};
const under = (a, b, k) => -over(-a, -b, k);

// Where the water leaves the wall and where it lands.
export const notch = { x: -4, lip: -17.2, height: 17.5, foot: -14.6 };

export function bayGround(H, x, z, seed) {
  const grow = H / 12;
  const a = groundNoise(x * 0.11, z * 0.11, seed),
    b = groundNoise(x * 0.27 + 7, z * 0.27, seed + 41),
    c = groundNoise(x * 0.8, z * 0.8, seed + 193);
  // Metres into the land, from the wall behind the beach and from each spur.
  const shore = -8 - 3.5 * bell(x, -6, 15) + 1.6 * bell(x, 11, 6),
    wall = shore - 3 * bell(x, notch.x, 5);
  const back = wall - z + 1.3 * b;
  const left = under(-25.5 - 0.16 * z - x + 1.8 * b, 19 - z + 0.25 * x + 8, 5);
  const right = under(x - 13.5 + 0.22 * z + 1.5 * b, 14.5 - z + 1.6 * a, 6);
  const inland = over(over(back, left, 6), right, 5);
  // The foot is bare and steep, the slope above carries the forest.
  const skyline =
    grow *
    (25 +
      4 * a -
      4 * bell(x, notch.x, 7) -
      5 * step(10, 20, x) * step(-22, -6, z) -
      7 * step(-4, 14, z) * step(10, 20, x) -
      9 * step(-2, 18, z) * step(-20, -32, x));
  // Round the fall the wall goes straight up to the lip, and stays up behind it.
  const tall = bell(x, notch.x, 8) * step(4, -8, z);
  const cliff = grow * (inland * 1.95 * (1 + 1.6 * tall) + 1.2 * b + 0.5 * c);
  const slope =
    grow *
    (7.5 +
      10.5 * tall +
      1.05 * max(0, inland - 2.5) +
      1.6 * b +
      1.4 * a +
      0.35 * c);
  let land = under(under(cliff, slope, 3), skyline + 0.8 * b, 6);
  // A dark recess behind the water: the wall stands straight up to the lip.
  const aside = abs(x - notch.x + 0.25 * b),
    lip = grow * (notch.height + 0.55 * max(0, aside - 0.5)),
    valley = lip + 0.42 * max(0, notch.lip - z);
  const near = (1 - step(2.2, 6, aside)) * step(-9, -12, z);
  const recess =
    z > notch.lip
      ? -6 + (lip + 6) * step(notch.lip + 2, notch.lip, z)
      : valley;
  land = land * (1 - near) + recess * near;
  // Sand, then shallows, then the deep.
  const out = z - shore;
  const sand =
    1.9 -
    0.17 * out -
    0.14 * max(0, out - 14) -
    0.13 * max(0, out - 24) +
    0.1 * b * tanh(max(0, out) * 0.2);
  // The stream finds its way over the beach.
  const bed = notch.x + 0.9 * Math.sin(0.42 * z + 1) + 0.3 * max(0, z + 13);
  const pool =
    1.15 * exp(-(((x - notch.x) / 2.6) ** 2 + ((z + 13) / 2.3) ** 2));
  const brook = 0.5 * bell(x, bed, 0.9) * step(-16, -13, z) * step(6, 1, z);
  return over(land, sand - pool - brook, 0.9);
}
