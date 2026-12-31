import { plate } from "../land/plate.mjs";
import { BufferGeometry, Float32BufferAttribute } from "three";
const { sin, cos, min, floor, PI } = Math;

// A basal rosette of flat ribbons. Widths are relative to the reference
// height. Preserve blunt, rounded tips even at grazing incidence.
export function ribbonRosette() {
  const p = [],
    tint = [],
    index = [];
  for (let n = 0; n < 11; n++) {
    const t = n / 10,
      az = n * 2.39996323;
    const spread = 0.072 + t * 0.45;
    const tall = (1 - t * 0.58) * (0.91 + 0.074 * cos(az * 5.4));
    const radius = 0.012 + 0.0043 * sin(az * 3.1);
    const twist = 0.82 * PI * sin(az * 2.1 - 0.9);
    const amber = n === 9 || n === 6;
    for (let i = 0; i < 9; i++) {
      const u = i < 8 ? i / 7.37 : 1;
      const bend = u * u * (0.88 + 0.12 * sin(az + u * 5));
      const d = 0.025 + spread * bend;
      const x = d * cos(az) + 0.18 * bend + 0.033 * sin(u * 6 + az) * u;
      const z = d * sin(az) + 0.09 * bend + 0.042 * cos(u * 5 + az) * u;
      const y = u * tall + sin(u * PI) * spread * 0.22;
      const a = az + twist * u + 0.48 * sin(u * 6 - n);
      const width = radius * (0.86 + 0.16 * sin(u * PI)) * (i === 8 ? 0.35 : 1);
      const base = p.length / 3,
        green = 0.26 + 0.74 * u ** 0.56;
      for (const sign of [-1, 1]) {
        p.push(
          x - sign * width * sin(a),
          y - 0.005 * sign * u,
          z + sign * width * cos(a),
        );
        const v = green * (1 - 0.078 * sign);
        tint.push(
          v * (amber ? 1.26 : 0.78 + 0.24 * u),
          v * (amber ? 0.71 : 0.95),
          v * (0.52 + 0.22 * u),
        );
      }
      if (i) index.push(base - 2, base - 1, base, base - 1, base + 1, base);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setAttribute("color", new Float32BufferAttribute(tint, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}

// Runners colonize open sediment in shallow groups, lifting enough light
// to the tips. The rank belongs to the site, so thinning never relocates a
// surviving stand. Use an independent random stream for the colony.
export function plantRibbons(s, at, add, ground) {
  const p = plate(s);
  const n = s.reeds ?? 67;
  if (s.bed !== 3 || !n) return 0;
  let seed = s.seed | 0,
    total = 0;
  const rand = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const shade = (x, z) => ground(x, z) || 0;
  for (let i = 0; i < 1090 * p.share; i++) {
    seed = Math.imul(i + (s.seed | 0) * 2387, 0x45d9f3b);
    seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    seed ^= seed >>> 16;
    if (rand() * 100 >= n) continue;
    const x = rand() * (p.width - 4) - (p.hx - 2),
      z = rand() * (p.length - 4) - (p.hz - 2);
    const level = s.level - at(x, z);
    if (level < 0.28 || level >= 4.3) continue;
    const light = min(1, (4.32 - level) * 0.43);
    const density =
      0.62 + 0.24 * sin(x * 1.14 - z * 0.49) + 0.23 * cos(z * 0.65 + x * 0.18);
    if (rand() > light * density) continue;
    const a = rand() * 2 * PI;
    const shoots = 2 + floor(rand() * 5);
    for (let j = 0; j < shoots; j++) {
      const u = x + 0.154 * j * cos(a) + rand() * 0.16,
        v = z + 0.154 * j * sin(a) + rand() * 0.16;
      const y = at(u, v),
        d = s.level - y;
      if (
        d < 0.28 ||
        d > 4.45 ||
        shade(u, v) > 48 ||
        Math.abs(at(u + 0.23, v) - y) > 0.149 ||
        Math.abs(at(u, v - 0.23) - y) > 0.149
      )
        continue;
      const h = min(
        0.84 * d,
        0.628 - 0.13 * rand() + 0.085 * sin(x * 0.81 + z * 0.44),
      );
      // Leave space for the roots and do not break the mean surface.
      add(
        2,
        [0x658235, 0x5e803f, 0x809747, 0x587737, 0x85953c][floor(rand() * 5)],
        u,
        y - 0.022,
        v,
        h,
        h,
        h,
        a + j * 1.9,
        0.038 * rand(),
      );
      total++;
    }
  }
  return total;
}
