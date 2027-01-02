// Fixed world coordinates, metres. All samples, including those outside the
// central square needed by a brush, are independent of iteration order.
import { plate } from "./plate.mjs";
import { canalGround } from "./canal.mjs";
import { bayGround } from "./bay.mjs";
import { harbour } from "./harbour.mjs";
const { cos, sin, abs, min, max, sqrt, exp, hypot } = Math;
export function hashCell(i, j, seed) {
  let h =
    Math.imul(i, 0x5692161d) ^
    Math.imul(j, 0x4f1bbcdc) ^
    Math.imul(seed, 0x632be5ab);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
const sample = (i, j, seed) => hashCell(i, j, seed) / 2147483648 - 1;
export function groundNoise(x, z, seed) {
  const i = Math.floor(x),
    j = Math.floor(z);
  let a = x - i,
    b = z - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  return (
    (1 - b) * (sample(i, j, seed) * (1 - a) + sample(i + 1, j, seed) * a) +
    b * (sample(i, j + 1, seed) * (1 - a) + sample(i + 1, j + 1, seed) * a)
  );
}
function union(a, b, k) {
  const h = max(0, 1 - abs(a - b) / k);
  return max(a, b) + k * 0.25 * h * h;
}
function highland(x, z, h, a, b, c, k, other) {
  const u = (x + 0.23 * z + 1.54 * a) / (other ? 12 : 15);
  const v = (z - 0.28 * x + 0.76 * b) / (other ? 14 : 12);
  const spur = 0.76 * a + 0.52 * b + 0.28 * c;
  // A wind-scoured crest with different dip on either face. Secondary
  // ridges die off on the toe instead of continuing down into the lake.
  const ridge = abs(v + 0.21 * sin(k + 3 * u) + 0.18 * b);
  const range = sqrt(0.67 * u * u + ridge * ridge * (v > 0 ? 0.77 : 1.55));
  const peak = 1 - range + 0.074 * spur + 0.12 * abs(cos(4.7 * u + spur + k));
  const finger =
    0.63 -
    abs(0.42 - v + u * 0.36 + b * 0.22) * 1.59 -
    abs(u) * 0.86 +
    0.17 * a;
  const bulk = union(peak, finger, 0.14);
  return min(13.45, bulk * (h * 0.85 + 3.1) + 0.52 * b + 0.21 * c);
}
function head(x, z, rx, rz, h, a, b, c, t) {
  const u = (x + 0.26 * z + 0.99 * a - 0.74 * b) / rx,
    v = (z - 0.12 * x + 1.11 * a) / rz;
  const m = sqrt(sqrt(u ** 4 + v ** 4 + 0.44 * (u * v) ** 2));
  const notch = Math.max(
    0,
    0.56 +
      0.5 * Math.sin(t + 3.1 * u - 1.42 * v) -
      0.63 * Math.abs(v + 0.41 * u),
  );
  const d = m + 0.075 * a + 0.082 * b + 0.033 * c + 0.12 * notch;
  const berm = 0.5 - 0.5 * cos(3 * u - 1.83 * v + t);
  const tilt = Math.min(1, Math.max(0, 0.41 + 0.38 * u - 0.41 * v + 0.29 * a));
  const erosion = h * (0.39 * notch * notch + 0.27 * tilt * berm * d);
  const table =
    h * (1.07 - 0.25 * d * d) -
    erosion +
    0.67 * a +
    0.31 * b +
    0.18 * c +
    0.36 * sin(u * 3.1 + t);
  const edge = h * 0.5 + (0.9 - d) * (13 + 2.9 * h) + 0.7 * b + 0.38 * c;
  const toe =
    (0.96 - d) * (5.3 + max(0, d - 1) * 3.1) + 0.23 * a + 0.27 * b + 0.11 * c;
  return union(-union(-table, -edge, 0.89), toe, 0.56);
}
// A granite headland over the ocean, after the coast south of Big Sur. A wall in
// the foreground, a cove, and a spur with a shelf wide enough for a house. The
// sea is towards +x.
const bell = (t, c, w) => exp(-(((t - c) / w) ** 2));
const step = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const ledge = { x: -4, z: -7, height: 1.18 };
function headland(s, H, x, z) {
  const shore =
    8 +
    7 * bell(z, -5, 8) +
    4 * bell(z, 17, 6) -
    3.5 * bell(z, 6.5, 4) +
    1.2 * sin(-z * 0.35);
  const d = shore - x;
  const top = H * (1.25 + 0.72 * bell(z, 17, 7) - 0.12 * bell(z, 6, 5));
  const inland = step(top * 0.5, top * 0.9, d);
  const y =
    -3 -
    (s.depth - 3) * step(-1.5, -13, d) +
    (top + 3) * step(-2.5, top * 0.72, d) +
    max(0, d - top * 0.62) * 0.34 +
    // Gullies and hummocks: no hillside is a dune.
    inland *
      (1.5 * groundNoise(x * 0.09, z * 0.17, s.seed + 5) +
        0.6 * groundNoise(x * 0.33, z * 0.37, s.seed + 6)) +
    0.16 * groundNoise(x * 0.9, z * 0.9, s.seed + 7);
  // The ground never rises between the house and the sea: it is a level step
  // cut into the spur, and only the hill behind goes up.
  const away = hypot((x - ledge.x) * 0.85, z - ledge.z),
    shelf = H * ledge.height;
  const roof = shelf + 0.62 * max(0, away - 9) + 1.1 * max(0, ledge.x - 3 - x);
  const level = 1 - step(5, 9, away);
  return -union(-(y * (1 - level) + shelf * level), -roof, 0.6);
}
export function reliefAt(s, x, z) {
  const t = s.seed * 1.35;
  const a = groundNoise(x * 0.123, z * 0.123, s.seed);
  const b = groundNoise(
    (x - 0.27 * z) * 0.35,
    (z + 0.27 * x) * 0.35,
    s.seed + 41,
  );
  const c = groundNoise(
    (x * 0.66 + z * 0.74) * 0.86,
    (z * 0.66 - x * 0.74) * 0.86,
    s.seed + 193,
  );
  const H = s.relief,
    other = s.islands > 1;
  switch (s.landform) {
    case 1: {
      let y = head(x + 13, z + 3, 10.65, 8.27, H, a, b, c, t);
      if (other)
        y = union(
          y,
          head(x - 12, z + 8, 7.63, 6.34, H * 0.72, a, b, c, t + 2),
          0.48,
        );
      return min(13.7, y);
    }
    case 2: {
      let y = highland(x + 11, z - 6, H, a, b, c, t, false);
      if (other)
        y = union(
          y,
          highland(x - 11, z - 3, H * 0.76, a, b, c, t + 0.86, true),
          1.2,
        );
      return min(13.8, y);
    }
    case 3: {
      // Low sloping cove with a sheltered side and a headland. The back
      // continues through the cut so a village can extend inland.
      const reach = 2.3 * a + 0.62 * b + 0.19 * c;
      const cove =
        (z - 14 + min(21, (x - 0.19 * z) ** 2 * 0.052) + reach) * 0.48;
      const arm =
        6.9 -
        sqrt((x + 15 + 0.12 * z + 1.8 * a) ** 2 + (z + 2) ** 2 * 0.27) +
        0.86 * b;
      const ledge =
        8.1 -
        sqrt((x - 15 - 0.1 * z + 0.93 * a) ** 2 + (z + 6) ** 2 * 0.48) +
        0.62 * b;
      const y = union(
        union(cove, arm * 0.73, 2.4),
        other ? ledge * 0.55 : -26,
        1.9,
      );
      const roof =
        (0.51 + 0.36 * Math.tanh((z - 12) / 9)) * H +
        0.36 * a +
        0.22 * b +
        0.085 * c;
      return -union(-y, -roof, 1.7);
    }
    case 4: {
      const side = x + 4 * sin(z * 0.16);
      const width = 10.4 - 5.8 * exp(-(((z + 8) / 8) ** 2));
      const rise = (abs(side) - width + 0.91 * a + 0.55 * b + 0.19 * c) * 0.67;
      const shoulder =
        H * (0.4 + 0.12 * sin(z * 0.3 + t) + 0.22 * a + 0.1 * b) + 0.16 * c;
      const pass = H * (0.67 + 0.27 * a + 0.077 * b) - (32 - abs(x)) * 0.32;
      return -union(-rise, -union(shoulder, pass, 1), 2);
    }
    case 7:
      return harbour(s, x, z, groundNoise);
    case 6:
      return headland(s, H, x, z);
    case 8:
      return bayGround(H, x, z, s.seed);
    case 5:
      return canalGround(H, x, z, b, plate(s));
  }
  return -s.depth;
}
