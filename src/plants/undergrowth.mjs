import { plate } from "../land/plate.mjs";
import { hashCell, groundNoise } from "../land/landform.mjs";
const { abs, max, min, sin, cos, hypot } = Math;
const swatch = {
  1: [0xfffef3, 0xf4eaff, 0xfffcfb, 0xffe6a8, 0xd4caff],
  9: [0xa29e5b, 0x7a9c46, 0x7a9a38, 0x819835, 0x9ca140],
  11: [0x67923c, 0x849e42, 0x586f25, 0x879941, 0x457649],
  13: [0x69873c, 0x63814d, 0x8e9942, 0x506f27, 0x687234],
  14: [0x8d983f, 0x879f59, 0x9ca847, 0x746e2b, 0xb0a254],
};
// Pixel height for resolving the fold along the middle of a blade.
export const sedgeDetail = (rank) => 42 + ((rank * 37) % 17);
export const smallPlants = Object.keys(swatch).map(Number);
export function tuft(form, x, y, z, id, scale, add, palette) {
  const r = (k) => hashCell(id, k, 7271) / 4294967296;
  const c = swatch[form][palette ?? Math.floor(r(2) * 5)];
  const h = scale * (0.78 + 0.4 * r(1));
  const w = h * (0.84 + 0.4 * r(3));
  add(
    form,
    c,
    x,
    y - 0.008 * h,
    z,
    w,
    h,
    w * (0.8 + 0.4 * r(4)),
    6.283 * r(5),
    0.18 * r(6) - 0.09,
  );
}
// Only the scatter rule is shared by the plants. Moisture and proximity
// to the canopy then give each colony its own growth form and height.
export function growMeadow(s, at, trees, add, blocked = () => false) {
  const cover = (s.growth ?? 74) / 100;
  const bloom = (s.bloom ?? 52) / 100;
  if (!cover || s.bed === 5 || s.type < 2) return;
  const brackish = s.type === 2,
    p = plate(s);
  for (let i = 0; i < 2260 * p.share; i++) {
    const id = hashCell(i, 61, s.seed);
    const r = (j) => hashCell(id, j, 51) / 4294967296;
    const x = (r(1) - 0.5) * (p.width - 2),
      z = (r(2) - 0.5) * (p.length - 2);
    const h = at(x, z),
      rise = h - s.level;
    if (rise < 0.035 || rise > 11 || (brackish && rise < 0.56)) continue;
    const mat =
      groundNoise(0.37 * x, 0.37 * z, s.seed + 427) +
      0.65 * groundNoise(0.096 * x, 0.096 * z, s.seed + 41);
    const wet = rise < 0.96 + 0.48 * mat;
    const slope =
      hypot(
        at(x + 0.36, z) - at(x - 0.36, z),
        at(x, z + 0.36) - at(x, z - 0.36),
      ) / 0.72;
    if (
      slope > 0.86 ||
      r(3) > cover * (0.45 + 0.68 * mat + 0.035 * Number(wet) - 0.25 * slope)
    )
      continue;
    let shade = false;
    for (const tree of trees) {
      if ((x - tree.x) ** 2 + (z - tree.z) ** 2 < (tree.size + 0.86) ** 2) {
        shade = true;
        break;
      }
    }
    const flowers = !shade && !wet && r(6) < bloom * 0.6;
    const kind =
      wet && !brackish
        ? 9
        : shade && r(5) < 0.51
          ? 11
          : flowers
            ? 1
            : r(8) > 0.71
              ? 13
              : 14;
    const height =
      kind === 9
        ? 0.82
        : kind === 11
          ? 0.78
          : kind === 1
            ? 0.91
            : kind === 13
              ? 0.93
              : 0.67;
    const h0 = height * (0.73 + r(7) * 0.53 + mat * 0.14);
    const n = 2 + Math.floor(r(9) * 5);
    const patch = Math.floor(r(12) * 5);
    for (let j = 0; j < n; j++) {
      const a = 2.4 * j + 4.3 * r(18);
      const d = j === 0 ? 0 : 0.105 + (kind === 9 ? 0.63 : 0.81) * r(20 + j);
      const u = x + d * cos(a),
        v = z + d * sin(a),
        y = at(u, v);
      const oblique = Math.abs(y - h) > 0.29 + 0.42 * d;
      if (
        y - s.level < (kind === 9 ? 0.022 : 0.28) ||
        oblique ||
        blocked(u, v) ||
        p.margin(u, v) < 0.27
      )
        continue;
      const form = (j === 1 || j === 4) && kind !== 14 ? 14 : kind;
      const H = h0 * (1.12 - 0.54 * d);
      tuft(
        form,
        u,
        y,
        v,
        hashCell(j, 71, id),
        H,
        add,
        j === 0 && form !== 1 ? undefined : patch,
      );
    }
  }
}
