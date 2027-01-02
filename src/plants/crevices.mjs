// What grows by itself in an old wall over the sea: a seed finds a crack where the
// mortar has gone, and a small bush leans out of it. Rows for src/props.
import { faces } from "../streets/quay.mjs";
import { hashCell } from "../land/landform.mjs";
const { PI, atan2, abs } = Math;

const kinds = [
  ["holm_oak_a", 0.13],
  ["holm_oak_b", 0.12],
];
// Leaves that live on salt and little earth, see hues in src/props/things.mjs.
const DULL = 7;

export function crevices(s) {
  const amount = (s.growth ?? 0) / 100;
  if (!amount) return [];
  return faces(s.quays).flatMap((w, i) => {
    const low = Math.max(w.foot, s.level + 1.6),
      tall = w.top - 0.5 - low;
    if (tall < 0.8) return [];
    const out = [],
      roots = [];
    for (let k = 0; k < (w.long * tall * amount) / 15; k++) {
      const r = (q) => (hashCell(i, k, s.seed + 17 * q) % 1000) / 1000,
        u = 0.6 + (w.long - 1.2) * r(1),
        // Most of them high up, where the earth behind is deep.
        y = low + tall * Math.sqrt(r(2));
      if (w.arches.some(([at, half]) => abs(u - at) < half + 0.9)) continue;
      if (roots.some(([a, b]) => Math.hypot(a - u, b - y) < 2)) continue;
      roots.push([u, y]);
      const [name, size] = kinds[Math.floor(kinds.length * r(3))],
        [nx, nz] = w.out;
      out.push([
        name,
        w.x + w.dx * u - 0.06 * nx,
        y - 0.1,
        w.z + w.dz * u - 0.06 * nz,
        atan2(nx, nz) + PI * (r(4) - 0.5),
        size * (0.5 + 1.1 * r(5) * r(5)),
        0,
        0,
        DULL + r(6),
      ]);
    }
    return out;
  });
}
