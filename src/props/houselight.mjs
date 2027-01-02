import { dimensionsOf } from "../streets/stature.mjs";

const { abs, floor } = Math;
// An inner wall, half a metre of it: what stands nearer the edge is outside.
const SKIN = 0.35,
  // Shops are open to the street: this close to the front, lamps and things see
  // each other on both sides of the glass.
  PORCH = 1.3;

// What a thing of a house gets from the lamps of that same house: red, green,
// blue, and the way to the middle of that light. In the axes of the house;
// fixtures are x, y, z, red, green, blue, 1 / reach².
export function houseLight(h, [x, y, z], fixtures) {
  const out = [0, 0, 0, 0, 0, 0],
    { level } = dimensionsOf(h),
    inside = (a, c) => abs(a) < h.w / 2 - SKIN && abs(c) < h.d / 2 - SKIN,
    here = inside(x, z),
    storey = (v) => floor((v + 0.05) / level);
  let all = 0;
  for (const [u, v, w, r, g, b, inverse] of fixtures ?? []) {
    const dx = u - x,
      // A thing is some hands high: its middle, not its foot.
      dy = v - y - 0.15,
      dz = w - z,
      d = dx * dx + dy * dy + dz * dz,
      rim = 1 - d * inverse;
    if (rim <= 0) continue;
    const there = inside(u, w);
    if (here !== there && (z < h.d / 2 - PORCH || w < h.d / 2 - PORCH))
      continue;
    // No light comes through a floor.
    if ((here || there) && storey(v) !== storey(y)) continue;
    const a = (rim * rim) / (0.5 + d),
      part = a * (r + g + b);
    out[0] += a * r;
    out[1] += a * g;
    out[2] += a * b;
    out[3] += part * dx;
    out[4] += part * (dy + 0.15);
    out[5] += part * dz;
    all += part;
  }
  if (all) for (let i = 3; i < 6; i++) out[i] /= all;
  return out;
}
