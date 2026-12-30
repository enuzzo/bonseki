import { chain } from "../streets/ways.mjs";
import { frame } from "../streets/lot.mjs";
const { abs, round, floor, atan2, cos, sin, hypot, PI, SQRT2 } = Math;
// Dimensions shared by the GPU field and the three small incisions.
export const span = 0.652,
  courses = 7;
const pitch = (span * SQRT2) / courses;
export function whichSett(x, z) {
  const u = z / span,
    v = x / span;
  let y = floor(v),
    i = round((u - y) * 0.5) * 2 + y;
  const step = u < i ? -1 : 1;
  if ((u - i - step) ** 2 + (v - y + 1) ** 2 < 2) {
    i += step;
    y--;
  }
  const ring = Math.min(
    courses - 1,
    floor((hypot(u - i, v - y) * courses) / SQRT2),
  );
  const count = round(2 * PI * (ring + 0.5));
  const phase = (ring % 2) * 0.5 + 0.25;
  const slot = floor((atan2(u - i, v - y) * count) / (2 * PI) + phase);
  const a = ((slot + 0.5 - phase) * 2 * PI) / count;
  const r = (ring + 0.5) * pitch;
  return {
    key: [i, y, ring, slot].join("/"),
    x: y * span + cos(a) * r,
    z: i * span + sin(a) * r,
    a,
  };
}

// Try the paths in decreasing length. Keep one near each of the first
// three eligible lanes. Five cm of continuous stone around a cut ensures
// that the engraving cannot cross a clipped arc or a grout line.
export function hiddenSetts(paths, houses, sample = (p) => chain(p)) {
  const lots = houses.map((h) => frame(h, 0.41));
  const roads = paths
    .filter((p) => p.paving === 4)
    .map((p) => ({ p, q: sample(p) }))
    .filter(({ q }) => q?.length > 8);
  roads.sort((a, b) => b.q.at(-1).at - a.q.at(-1).at || a.p.id - b.p.id);
  const chosen = [];
  for (const { p, q } of roads) {
    const n = q.length,
      start = round(n * (0.247 + (0.459 * ((p.id * 173) % 97)) / 97));
    for (let j = 0; j < n; j++) {
      const pose = q[start + (j % 2 ? 1 : -1) * Math.ceil(j / 2)];
      if (
        !pose ||
        pose.wet ||
        pose.lifted ||
        pose.free === false ||
        pose.hi - pose.lo > 0.038
      )
        continue;
      const d = p.width * 0.063 * (p.id % 2 ? -1 : 1);
      const target = whichSett(pose.x + pose.dz * d, pose.z - pose.dx * d);
      const { x, z, key } = target;
      if (
        hypot(x - pose.x, z - pose.z) > 0.5 * p.width - 0.268 ||
        chosen.some((m) => hypot(x - m.x, z - m.z) < 2) ||
        lots.some((f) => f.covers(x, z))
      )
        continue;
      let fits = true;
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4;
        if (whichSett(x + 0.052 * cos(a), z + 0.052 * sin(a)).key !== key)
          fits = false;
      }
      if (!fits) continue;
      chosen.push({ ...target, way: p.id });
      break;
    }
    if (chosen.length === 3) break;
  }
  return chosen;
}
