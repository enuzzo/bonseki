import { plateOf } from "../render/ground-ray.mjs";
import { hashCell, groundNoise } from "./landform.mjs";
import { palmCentre, palmRadius } from "../plants/botany.mjs";

const { abs, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math;
const random = (seed, i) => hashCell(seed, i, 40117) / 4294967296;
const fibres = [0x866652, 0x997962, 0x795742, 0xb68b67, 0x6a4834, 0x593e2f];
const chips = [
  0xd3c0a3, 0xba9a72, 0x967965, 0xf2e5d0, 0x775c44, 0x998167, 0xe5dccd,
];
const fresh = [
  0x746826, 0x798335, 0x708639, 0x495d20, 0x6a7a26, 0x9b9343, 0xab9e51,
];

// Shoot outwards from just inside the stem, independently of the direction
// of lean. Every exposed bundle has one end buried in the actual triangle
// it reaches. Newly planted and spontaneous palms use the same matrices.
export function palmFoot(s, stems, at, blocked, wood, shade) {
  const exposed = (s.roots ?? 74) * 0.01;
  if (!exposed || !stems?.length) return;
  for (const [m] of stems) {
    const e = m.elements,
      scale = hypot(e[0], e[1], e[2]),
      height = e[5];
    const id = hashCell(floor(e[12] * 431), floor(e[14] * 431), s.seed);
    const count = floor((149 + 37 * random(id, 0)) * sqrt(scale));
    const life = 0.5 + 0.62 * random(id, 4);
    // Measure the intersection along the bent trunk. The mesh begins
    // below ground, at y0 - .16 m, regardless of the scale of that tree.
    for (let i = 0; i < count; i++) {
      const n = (k) => random(id, i * 13 + k + 19);
      // Neighbouring fibres emerge in small fans. Keep the angular
      // scatter and secondary lengths independent of the planting order.
      const group = floor(i / 3);
      const bearing = group * 2.39996323 + 0.17 * random(id, 5000 + group);
      const a = bearing + 0.092 * ((i % 3) - 1) + 0.062 * (n(0) - 0.5);
      const dx = cos(a),
        dz = sin(a);
      const sector =
        0.55 +
        0.33 * sin(3 * a + 9 * n(1) * 0.07 + (id % 19)) +
        0.13 * cos(7 * a + 0.13 * id);
      if (n(2) > exposed * (0.74 + 0.94 * sector)) continue;
      const extent =
        (0.022 + 0.072 * n(3) + 0.083 * sector) * scale * exposed * life;
      const radius =
        (0.0072 * scale + 0.011 * sqrt(scale) * n(4)) *
        (i % 3 === 0 ? 1.08 : 0.61 + 0.28 * n(8));
      let t = 0.16 / height,
        x,
        z,
        y;
      // The first pass finds the surface near this side of the foot,
      // the second corrects for lean on a slope.
      for (let k = 0; k < 3; k++) {
        if (t < 0 || t > 0.28) break;
        const axis = palmCentre(t);
        const r = 0.91 * palmRadius(t);
        const u = axis[0] + r * dx,
          v = axis[2] + r * dz;
        x = e[12] + e[0] * u + e[4] * t + e[8] * v;
        z = e[14] + e[2] * u + e[6] * t + e[10] * v;
        y = e[13] + e[1] * u + height * t + e[9] * v;
        if (k < 2) t += (at(x, z) + extent - y) / height;
      }
      if (t < 0 || t > 0.28) continue;
      const phi =
        atan2(e[2] * dx + e[10] * dz, e[0] * dx + e[8] * dz) +
        (0.94 * random(id, 6000 + group) - 0.47) +
        0.67 * (n(5) - 0.5) +
        0.23 * sin(5 * a);
      const span =
        (0.032 + 0.142 * n(6) ** 2 + 0.052 * sector) *
        scale *
        (0.41 + 0.67 * exposed);
      const X = x + span * cos(phi),
        Z = z + span * sin(phi);
      if (
        min(plateOf(at).margin(x, z), plateOf(at).margin(X, Z)) < 0.12 ||
        blocked(x, z) ||
        blocked(X, Z) ||
        blocked((x + X) * 0.5, (z + Z) * 0.5)
      )
        continue;
      const h = at(X, Z) - radius * 1.15;
      if (y <= h || y - h > span * 2.51 + 0.067 || y <= s.level - 0.12)
        continue;
      wood.put(
        x,
        y,
        z,
        phi,
        span,
        h - y,
        radius,
        fibres[floor(n(7) * fibres.length)],
      );
      shade(X, Z, 0.062 + radius * 2.9, 0.45);
      shade((x + X) * 0.5, (z + Z) * 0.5, 0.083 + radius * 1.72, 0.34);
    }
  }
}

// Build low colonies from existing stands. A fixed sequence for every
// patch keeps litter stable while the user moves the grass slider.
export function duneFloor(
  s,
  built,
  at,
  blocked,
  grass,
  gravel,
  shoots,
  wood,
  shade,
) {
  const cover = (s.turf ?? 77) * 0.01 * min(1, (s.growth ?? 74) / 74);
  const debris = (s.density ?? 61) * 0.01;
  if (!cover && !debris) return;
  for (const kind of [12, 13, 14, 11]) {
    if (!built[kind]) continue;
    for (const [m] of built[kind]) {
      const e = m.elements,
        x = e[12],
        z = e[14];
      const palm = kind === 12;
      const w = hypot(e[0], e[1], e[2]);
      const reach = palm ? 0.62 + w * 0.43 : min(0.79, 0.24 + w * 0.42);
      const id = hashCell(floor(x * 346), floor(z * 346), s.seed + kind * 485);
      const arc = 6.28 * random(id, 2);
      const spread = palm ? 2.45 : 1.04;
      const count = palm ? 95 : 11;
      const light = random(id, 1);
      const rooted = cover * (palm ? 0.33 : 0.8);
      grass.put(x, z, reach, rooted, reach * 0.88, arc);
      for (let i = 0; i < count; i++) {
        const key = hashCell(id, i, 44031),
          rng = (k) => random(key, k);
        // Prefer the lee of the plant but don't make a closed ring.
        const theta = arc + (rng(0) - 0.5) * (i % 4 ? 2.2 : 6.28);
        const r = (palm ? 0.208 * w : 0.027) + spread * rng(1) ** 1.72;
        const X = x + r * cos(theta),
          Z = z + r * sin(theta);
        if (plateOf(at).margin(X, Z) < 0.14 || blocked(X, Z)) continue;
        const h = at(X, Z);
        if (h < s.level + 0.15) continue;
        // Sand and litter do not sit on a sheer, newly cut face.
        const slope = hypot(
          at(X + 0.073, Z) - at(X - 0.073, Z),
          at(X, Z + 0.073) - at(X, Z - 0.073),
        );
        if (slope > 0.146 * (0.61 + 0.22 * rng(13))) continue;
        const a = 6.283 * rng(4);
        const patch = groundNoise(X * 1.45, Z * 1.45, s.seed);
        if (rng(3) < debris * (palm ? 0.54 : 0.13)) {
          const size = 0.013 + 0.059 * rng(6) ** 2;
          const thickness = size * (0.35 + 0.32 * rng(7));
          gravel.put(
            X,
            h - 0.054 * size,
            Z,
            a,
            size,
            thickness,
            size * (0.54 + 0.46 * rng(9)),
            chips[floor(rng(10) * chips.length)],
          );
          if (size > 0.031) shade(X, Z, 0.048 + size * 0.28, 0.14);
          continue;
        }
        if (palm && rng(8) < 0.135 && rng(7) < cover) {
          // Fragments of a dropped rachis lie in the same patch as its tree.
          const span = 0.086 + 0.31 * rng(9) ** 2;
          const U = X + span * cos(a),
            V = Z + span * sin(a);
          if (
            plateOf(at).margin(U, V) < 0.17 ||
            blocked(U, V) ||
            blocked(0.5 * (X + U), 0.5 * (Z + V))
          )
            continue;
          const H = at(U, V),
            ridge = at(0.5 * (X + U), 0.5 * (Z + V));
          if (abs(h - H) > 0.49 * span || abs((h + H) * 0.5 - ridge) > 0.009)
            continue;
          const radius = 0.006 + 0.01 * rng(10);
          wood.put(
            X,
            h - 0.0025,
            Z,
            a,
            span,
            H - h,
            radius,
            fibres[floor(rng(11) * fibres.length)],
          );
          shade(0.5 * (X + U), 0.5 * (Z + V), span * 0.72, 0.21, 0.05, -a);
          continue;
        }
        const strength = palm
          ? 0.13 + 0.32 * patch + 0.32 * (light - 0.5)
          : 0.97 + 0.39 * patch;
        if (rng(2) >= cover * strength || (palm && r < 0.37 * w)) continue;
        const size =
          (0.058 + 0.14 * rng(6) ** 2) *
          (0.82 + 0.21 * patch + 0.15 * min(h - s.level, 2.7));
        const width = 0.047 + 0.12 * rng(5);
        shoots.put(
          X,
          h - 0.006,
          Z,
          a,
          width,
          size,
          0.76 * width,
          fresh[floor(rng(11) * fresh.length)],
        );
        shade(X, Z, 0.076 + 0.56 * width, 0.24);
        grass.put(X, Z, 0.21 + width, 0.49 * cover);
      }
    }
  }
}
