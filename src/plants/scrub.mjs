// Where the scrub of a dry coast grows: a closed cover on the hill, thinner
// towards the brink and in the wind, one kind in company of its own, grass and
// bare earth in between. Runs in the population worker; scrub.js draws it.
import { plate } from "../land/plate.mjs";
import { rockOf } from "../land/lithology.mjs";
import { hashCell, groundNoise } from "../land/landform.mjs";
import { onStairs } from "../streets/stairs.mjs";
const { PI, cos, sin, hypot, min, max, floor } = Math;

// Layers of the sheet: coyote brush, sagebrush, manzanita, ceanothus,
// buckwheat, lizard tail, wild oats, bare twigs. How wide and tall each grows.
const kinds = [
  [0.85, 0.72],
  [0.62, 0.72],
  [0.85, 0.95],
  [0.85, 0.85],
  [0.42, 0.42],
  [0.46, 0.46],
  [0.34, 0.62],
  [0.5, 0.55],
];
// Nine numbers a plant: place, turn, width, height, lean along x and z, and the
// kind with its shade behind the point.
export const STRIDE = 9;

export function growScrub(s, height, barren, blocked, foot) {
  const amount = (s.growth ?? 74) / 100;
  if (!rockOf(s)?.scan || rockOf(s).jungle || !amount) return null;
  const p = plate(s),
    { tufts = 1, lush } = rockOf(s),
    // Rough country: low, with dry grass and bare earth showing through.
    rough = lush && (s.fields?.share ?? 1) < 1,
    out = [],
    cell = 0.58,
    // Somebody waters what grows along a stair.
    steps = onStairs(s.stairs?.filter((t) => !t.stone));
  const nx = floor(p.width / cell),
    nz = floor(p.length / cell);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const id = hashCell(i, j, s.seed + 907);
      const rand = (k) => hashCell(id, k, 271) / 4294967296;
      const x = (i + rand(1)) * cell - p.hx,
        z = (j + rand(2)) * cell - p.hz,
        y = height(x, z),
        rise = y - s.level;
      if (rise < 2.2 + 1.4 * rand(3) || p.margin(x, z) < 0.35) continue;
      const ex = (height(x + 0.4, z) - height(x - 0.4, z)) / 0.8,
        ez = (height(x, z + 0.4) - height(x, z - 0.4)) / 0.8,
        steep = hypot(ex, ez);
      const kept = steps(x, z, 2.4);
      // Between upright beds plants climb where no hill would hold them.
      if (steep > (kept ? 4 : tufts > 1 && rise > 6 ? 3.4 : 1.7)) continue;
      const wide = groundNoise(0.11 * x, 0.11 * z, s.seed + 31),
        near = groundNoise(0.37 * x, 0.37 * z, s.seed + 57),
        kin = groundNoise(0.17 * x + 40, 0.17 * z, s.seed + 83);
      const cracked = barren(x, z);
      // Salt wind keeps the plants of the brink low.
      const shelter = rough ? 1.02 : lush ? 1.25 : min(1, max(0.42, rise / 15));
      const cover =
        (rough ? 0.3 : lush ? 0.58 : 0.42) +
        0.34 * amount +
        0.42 * wide +
        0.3 * near;
      let kind,
        scale = 0.62 + 0.62 * rand(5) ** 1.6;
      if (kept && rand(4) < 0.4 * amount) {
        kind = [4, 3, 6, 2, 5, 1, 6, 3][floor(8 * rand(6))];
        scale *= 0.8;
      } else if (cracked) {
        // On the rock plants keep to the ledges that hold some earth, together.
        const ledge =
          steep < (tufts > 1 ? 1.5 : 0.95) &&
          near + 0.6 * wide > (tufts > 1 ? -0.25 : 0.04);
        if (rand(4) > (ledge ? 0.5 : 0.05) * amount * tufts) continue;
        kind = [4, 5, 6, 5, 3, 1, 5, 0][floor(8 * rand(6))];
        scale *= ledge ? 0.78 : 0.6;
      } else if (rand(4) > cover) {
        if (rand(7) > 0.62) continue;
        kind = rand(8) < (rough ? 0.99 : 0.94) ? 6 : 7;
      } else {
        const t = kin + 0.42 * (rand(6) - 0.5);
        kind =
          t < -0.24
            ? 1
            : t < -0.03
              ? 0
              : t < 0.12
                ? 4
                : t < 0.27
                  ? 5
                  : t < 0.42
                    ? 3
                    : 2;
        if (rand(9) < (rough ? 0.012 : 0.045)) kind = 7;
        else if (rand(9) > 0.88) kind = 6;
      }
      scale *= kept ? 1 : shelter;
      const [w, h] = kinds[kind],
        wideness = w * scale * (0.85 + 0.35 * rand(10));
      if (blocked(x, z, kept ? 0.12 + 0.35 * wideness : 0.4 + 0.6 * wideness))
        continue;
      const turn = 2 * PI * rand(11);
      out.push(
        x,
        y - 0.05 * h * scale,
        z,
        turn,
        wideness,
        h * scale * (0.85 + 0.3 * rand(12)),
        -min(0.7, max(-0.7, 0.45 * ex)) + 0.1 * cos(turn),
        -min(0.7, max(-0.7, 0.45 * ez)) + 0.1 * sin(turn),
        // What lives on bare rock is grey with salt: the dark end of the shades.
        kind + (cracked && lush ? 0.2 : 0.999) * rand(13),
      );
      if (kind !== 6) foot(x, z, 0.12 + 0.75 * wideness, 0.62);
    }
  return out.length ? new Float32Array(out) : null;
}
