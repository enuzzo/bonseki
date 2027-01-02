// The sea stays out of a boat. It is drawn over the finished picture of the solid
// things, so it would lie inside every open hull as well: a lid that nobody sees,
// just under the gunwale, stops it there and nothing else.
import { STRIDE, thing } from "../props/props.mjs";

// Half the width of a hull from stern to bow where its lid lies, in metres, a
// finger less than the planks: a lid that stuck out would cut a hole in the sea.
const gozzo = [
    0.03, 0.3, 0.48, 0.6, 0.69, 0.74, 0.76, 0.76, 0.74, 0.7, 0.63, 0.53, 0.4,
    0.22, 0.02,
  ],
  rubber = [
    0.5, 0.67, 0.71, 0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 0.71, 0.69,
    0.58, 0.3,
  ];
// The outline, the height of the lid, half its length, and how wide it is.
const hulls = {
  boat_blue_a: [gozzo, 0.55, 2.25, 1],
  boat_blue_b: [gozzo, 0.55, 2.15, 0.97],
  boat_blue_c: [gozzo, 0.55, 2.34, 1.02],
  boat_white_a: [gozzo, 0.55, 2.2, 0.97],
  boat_red_a: [gozzo, 0.55, 2.3, 1],
  tender_a: [rubber, 0.39, 1.3, 0.93],
  tender_b: [rubber, 0.38, 1.22, 0.85],
};
// Triangles of the lids of whatever floats among the objects of a place.
export function lids(things, level) {
  const out = [];
  for (let i = 0; i < (things?.length ?? 0); i += STRIDE) {
    const [k, x, y, z, turn, scale] = things.slice(i, i + 6),
      hull = hulls[thing(k)?.name];
    if (!hull || y > level + 0.01) continue;
    const [outline, h, half, wide] = hull,
      c = Math.cos(turn) * scale,
      s = Math.sin(turn) * scale;
    const at = (j, side) => {
      const u = outline[j] * wide * side,
        v = half * ((2 * j) / (outline.length - 1) - 1);
      return [x + u * c + v * s, y + h * scale, z - u * s + v * c];
    };
    for (let j = 1; j < outline.length; j++) {
      const a = at(j - 1, -1),
        b = at(j, -1),
        d = at(j - 1, 1),
        e = at(j, 1);
      out.push(...a, ...b, ...e, ...a, ...e, ...d);
    }
  }
  return new Float32Array(out);
}
