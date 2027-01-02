// A tongue of quarried blocks heaped in the sea to shelter a harbour. The ground
// rises in a ridge below it, so that waves and soundings know it is there; on the
// ridge lie scanned boulders (src/props/boulders, tools/boulders.py), each turned
// and tipped its own way.
//   breakwater   { at: [[x, z], ...], top, half }: the line of its crest, metres
//                above the sea, half the width of the crest
import { groundNoise, hashCell } from "./landform.mjs";
import { onQuays } from "../streets/quay.mjs";
const { PI, cos, hypot, max, min, sin } = Math;

// How steeply blocks of this size come to rest, how deep they are laid one by
// one, and how thick their layer is over the ridge.
const FALL = 0.82,
  DEEP = 5,
  COAT = 1.85;
const kinds = 13;

function away(at, x, z) {
  let far = Infinity;
  for (let i = 1; i < at.length; i++) {
    const [a, b] = at[i - 1],
      dx = at[i][0] - a,
      dz = at[i][1] - b,
      t = max(
        0,
        min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)),
      );
    far = min(far, hypot(x - a - t * dx, z - b - t * dz));
  }
  return far;
}
// Height of the heap over the sea.
const heap = ({ at, top, half }, x, z, seed) =>
  top +
  0.35 * groundNoise(x * 0.31, z * 0.31, seed + 61) -
  FALL *
    max(0, away(at, x, z) - half + 0.7 * groundNoise(x * 0.17, z * 0.17, seed));

export const heaped = (s, x, z, y) =>
  s.breakwater ? max(y, s.level + heap(s.breakwater, x, z, s.seed) - COAT) : y;
// Bare rock in its beds has no place among the blocks.
export const overHeap = (s, x, z, ground) =>
  s.breakwater &&
  heap(s.breakwater, x, z, s.seed) - COAT > ground - s.level - 0.3
    ? ground - 0.2
    : Infinity;

export function boulders(s, p, height, shade) {
  const { breakwater: b, seed, level } = s;
  if (!b) return [];
  const out = [],
    busy = onQuays(s.quays),
    wide = b.half + (b.top + DEEP) / FALL + 1,
    xs = b.at.map((v) => v[0]),
    zs = b.at.map((v) => v[1]),
    x0 = min(...xs) - wide,
    z0 = min(...zs) - wide;
  // Two courses: large blocks first, smaller ones in the gaps between them. A third
  // lies under them where the heap leaves the water: nothing hangs in the air.
  for (const [course, cell, small, large, under] of [
    [0, 1.75, 0.95, 1.65, 0],
    [1, 1.3, 0.45, 0.9, 0],
    [2, 1.5, 1.15, 1.6, 1],
  ])
    for (let j = 0; z0 + j * cell < max(...zs) + wide; j++)
      for (let i = 0; x0 + i * cell < max(...xs) + wide; i++) {
        const r = (k) =>
            hashCell(i * 7919 + j, k + 20 * course, seed + 131) / 4294967296,
          x = x0 + (i + 0.5 * (j % 2) + 0.55 * r(1)) * cell,
          z = z0 + (j + 0.55 * r(2)) * cell,
          h = heap(b, x, z, seed),
          y = height(x, z);
        if (h < (under ? -0.9 : -DEEP) || p.margin(x, z) < 1.3) continue;
        // Where the heap meets the shore, the shore wins.
        if (y > level + h - COAT + 0.55 || busy(x, z, 0.6)) continue;
        const scale = small + (large - small) * r(3) ** 1.4,
          tip = (course === 1 ? 0.75 : 0.42) * r(4),
          way = 2 * PI * r(5),
          paint =
            h > 0.25 && r(6) < 0.3 ? 4 : r(6) < 0.62 ? 5 : r(6) < 0.8 ? 6 : 0;
        out.push([
          "boulder_" + String.fromCharCode(97 + Math.floor(kinds * r(7))),
          x,
          level +
            h -
            under -
            0.24 * scale +
            (course === 1 && h > 0.5 ? 0.25 : 0),
          z,
          2 * PI * r(8),
          scale,
          tip * cos(way),
          tip * sin(way),
          paint + 0.99 * r(9),
        ]);
        if (h > -1 && !under) shade?.(x, z, 0.8 * scale, 0.55);
      }
  return out;
}
