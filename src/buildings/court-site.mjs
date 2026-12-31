import { plateOf } from "../render/ground-ray.mjs";
// The dry court is a level garden feature. Probe a disk with the same
// pitch as the height grid. No bridge or foundation may lie inside it.
export const dryBed = 10;
export function courtLevel(mark, level, at, blocked) {
  const [, x, z, , r] = mark;
  if (r < 0.45 || r > 3.8 || plateOf(at).margin(x, z) < r + 0.05) return;
  const centre = at(x, z);
  if (centre < level + 0.16 || blocked(x, z, Math.min(2.12, r + 0.205))) return;
  let top = centre,
    bottom = centre;
  const layers = Math.ceil(r / 0.34);
  for (let j = 1; j <= layers; ++j) {
    const d = (j * r) / layers,
      n = 8 * j;
    for (let i = 0; i < n; ++i) {
      const a = (i * 2 * Math.PI) / n;
      const u = x + d * Math.cos(a),
        v = z + d * Math.sin(a);
      if (blocked(u, v, 0.205)) return;
      const h = at(u, v);
      top = Math.max(h, top);
      bottom = Math.min(h, bottom);
      if (bottom < level + 0.14 || top - bottom > Math.min(0.094, r * 0.108))
        return;
    }
  }
  return top + 0.047;
}
