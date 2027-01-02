import { reliefAt, groundNoise } from "./landform.mjs";
import { cutting } from "../streets/stairs.mjs";
import { bored } from "./cave.mjs";
import { bedded } from "../streets/railway.mjs";
import { dredged } from "../streets/slipway.mjs";
import { levelled } from "../streets/quay.mjs";
import { heaped } from "./breakwater.mjs";
const { sin, cos, hypot, min, max, exp } = Math;
export const elevation = (s, x, z) =>
  s.caves?.length ? bored(s, x, z, hillside(s, x, z)) : hillside(s, x, z);
// The same ground before any cave was cut into it.
export function hillside(s, x, z) {
  const k = s.seed * 1.35;
  const rock =
    sin(0.61 * x + k) * sin(0.83 * z) +
    0.45 * sin(x * 1.47 + z * 0.91 + k) +
    0.25 * sin(2.23 * z - x * 3);
  const slope =
    cos(x * 0.23 + k) * sin(z * 0.22) + 0.42 * cos(x * 0.45 + z * 0.32 + k);
  let y =
    -s.depth + [1.37, 0.28, 1.8, 0.65, 0.4, 0][s.bed] * (slope + 0.34 * rock);
  if (s.bed === 4)
    y += min(1.38, ((x + 4 * sin(z * 0.16)) / 17) ** 2) * s.depth;
  if (s.islands) {
    function island(cx, cz, rx, rz, H) {
      const v = (z - cz) / rz,
        u = (x - cx) / rx;
      const d =
        hypot(
          u + 0.22 * sin(3 * v + k) + 0.14 * v,
          v + 0.21 * cos(u * 3.1 + k),
        ) +
        0.118 * slope +
        0.037 * rock;
      const beach = H * (1 - max(0, d) ** 1.45) + 0.25 * rock + 0.52 * slope;
      return (
        max(-s.depth, min(H * 1.1, beach * 0.76 - max(0, d - 1.28) ** 2 * 6)) +
        0.38 * exp(-((d - 1) ** 2) * 9)
      );
    }
    if (s.landform) y = max(y, reliefAt(s, x, z));
    else {
      y = max(y, island(-14, -7, 12, 8, s.relief + 0.25));
      if (s.islands > 1)
        y = max(y, island(13, -11, 8.5, 6.4, s.relief * 0.67 + 0.22));
    }
    // A lower beach face and small scallops at the toe of the berm. Model
    // this at a fixed datum, so changing tide never moves the solid ground.
    // 0% reproduces the previous island profile, including old brush strokes.
    if (s.type < 2 && s.bed < 2 && Math.abs(y) < 2.1) {
      const strength = (s.strand ?? 65) / 100;
      const zone = 1 - (y / 2.1) ** 2;
      const lobes =
        0.8 * sin(1.39 * x + 0.94 * z + k) * cos(0.72 * x - 1.11 * z) +
        0.61 * sin(0.55 * x - 0.82 * z + rock * 0.53) +
        0.22 * rock;
      y += strength * zone ** 3 * (-0.76 * y + 0.092 * lobes);
    }
  }

  // A continuous channel cuts into the submerged aprons of both banks.
  // The soft minimum rounds the shoulder. Strokes remain the last operation.
  if (s.type === 4 && s.bed === 4 && s.islands) {
    const throat = exp(-(((z + 9) / 8.6) ** 2)) * (s.islands > 1 ? 1 : 0.52);
    const axis =
      -4 * sin(z * 0.16) * (1 - throat) +
      1.55 * throat +
      0.32 * sin(0.56 * z + k);
    const width = (15.4 - 9.15 * throat) * (1 + 0.028 * slope);
    const u = (x - axis) / width;
    const cut =
      s.depth * (0.82 + 0.27 * throat) * (u * u - 1) +
      0.14 * slope +
      0.07 * rock;
    const blend = max(0, 1 - Math.abs(y - cut) / 0.78);
    y = min(y, cut) - 0.195 * blend * blend;
  }
  // A gravel tongue on the inside of each bend. Fixed datum, independent of
  // stage. The outer banks and deep central thread remain steep.
  if (s.type === 4 && s.bed === 4) {
    const lateral = x + 4 * sin(z * 0.16);
    const inside =
      0.5 + 0.5 * Math.tanh(0.33 * lateral * sin(z * 0.16) + 0.42 * slope);
    const shoulder = Math.exp(-((y - 0.24) ** 2) / 7.6);
    y +=
      shoulder *
      ((0.24 - y) * (0.26 + 0.54 * inside) + 0.088 * rock + 0.057 * slope);
  }
  // The highs, runnels and low berms are part of the survey. Their shape
  // stays put as the water level changes. A level brush can still erase them.
  if ((s.bed === 3 || s.bed === 4) && s.bankRelief && y > -1.6 && y < 3.2) {
    const belt = min(1, (y + 1.6) * 1.2, (3.2 - y) * 0.6);
    const bend = s.bed === 4 ? x + 3.3 * sin(z * 0.16) : x - z * 0.3;
    const ridges = groundNoise(bend * 1.14, z * 0.71, s.seed + 251);
    const folds = groundNoise(0.55 * x, 0.63 * z, s.seed + 417);
    const clods = groundNoise(1.78 * x, 1.83 * z, s.seed + 413);
    y +=
      belt *
      (s.bankRelief / 100) *
      (0.124 * ridges + 0.097 * folds + 0.074 * clods);
  }
  y = dredged(s.slipway, x, z, bedded(s.railway, x, z, y));
  y = levelled(s.quays, x, z, y);
  y = heaped(s, x, z, y);
  // A stair is cut into the slope.
  return s.stairs?.length ? min(y, cutting(s, x, z)) : y;
}
