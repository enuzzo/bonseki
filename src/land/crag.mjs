import { plate } from "./plate.mjs";
import * as T from "three";
import {
  mergeVertices,
  toCreasedNormals,
} from "three/addons/utils/BufferGeometryUtils.js";
import { hashCell, groundNoise } from "./landform.mjs";
const { min, max, sin, cos, hypot, abs, atan2, PI } = Math;

// Intersect radial samples with a small set of non-orthogonal joint planes.
// Faces inherit one common dip, plus short chips and local weathering.
// The meshes are generated once, then reused at several physical scales.
export function rockBlock(kind, wear = 0) {
  const rolled = Math.min(1, Math.max(0, wear));
  // Fine enough for the chips below, whose waves are 0.4 m on a one metre stone.
  const n = kind < 5 ? 9 : 4;
  const box = new T.BoxGeometry(1, 1, 1, n, n, n);
  box.deleteAttribute("uv");
  box.deleteAttribute("normal");
  box.clearGroups();
  const g = mergeVertices(box, 1e-5);
  box.dispose();
  const p = g.attributes.position;
  const seed = kind + 7;
  const crack = Array.from({ length: 11 }, (_, i) => {
    const a = 2.4 * i + kind * 1.69;
    const h = (hashCell(i, kind, 11) / 4294967296 - 0.51) * 2;
    const t = 1 / hypot(1, h);
    const k = 1.43 + (0.58 * hashCell(i, kind, 7)) / 4294967296;
    return [t * cos(a) * k, h * t * k, t * sin(a) * k];
  });
  const dip = 0.29 * sin(2.4 * kind),
    shear = 0.22 * cos(1.63 * kind);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    let r = max(
      abs(2 * (x + shear * y + 0.04 * z)),
      abs((y + 0.14 * x + 0.05 * z) * 1.98),
      abs(2 * (z + 0.082 * y)),
    );
    for (const [a, b, c] of crack) r = max(r, a * x + b * y + c * z);
    if (rolled) {
      // Round the corners against an oblique superellipsoid before
      // reducing the main axes. Broad joint faces survive abrasion.
      const power = 3.24 + 0.73 * cos(kind * 3.2);
      const length =
        (abs(2 * x + shear * y) ** power +
          abs(2 * y + 0.18 * x) ** power +
          abs(2 * z + 0.19 * y) ** power) **
        (1 / power);
      r += rolled * 0.86 * (length - r);
    }
    const d = 1 / max(0.01, r * 0.972 + 0.028 * hypot(2 * x, 2 * y, 2 * z));
    x *= d;
    z *= d;
    y *= d;
    const split =
      0.035 * sin(x * 11 + seed + z * 2.7) * cos(z * 6.2 + seed * 3);
    const chip =
      0.034 * groundNoise((x + 0.38 * z) * 16, (y + z * 0.28) * 14, seed);
    const shearZone =
      Math.tanh((y + 0.22 * z - 0.13 * sin(seed)) * 18) *
      (0.043 - 0.023 * rolled);
    const edge = 1 + split + 0.049 * sin(7 * z + 5 * x + seed) + chip;
    x += shearZone;
    z += 0.55 * shearZone;
    p.setXYZ(i, x * edge, y + dip * x + 0.19 * split + chip, z * edge);
  }
  g.computeVertexNormals();
  const sharp = toCreasedNormals(
    g,
    ((kind === 5 ? 43 : 32 + 28 * rolled) * PI) / 180,
  );
  const faceted = mergeVertices(sharp, 1e-4);
  g.dispose();
  sharp.dispose();
  faceted.computeBoundingBox();
  return faceted;
}

// Surface gradients are measured on the sculpted mesh. Use the same rule
// at low and high tide, so the waterline can travel over fixed rocks.
export function outcrops(s, height, add) {
  const stone = (s.rockiness ?? 64) / 100;
  if (stone <= 0 || (s.bed === 5 && !s.islands)) return 0;
  const tropical = s.type < 2 && s.bed < 2;
  const marine = s.landform === 1,
    sharp = s.landform === 2;
  const coarse = marine || sharp;
  const warm = tropical || s.bed === 2;
  let placed = 0;
  const p = plate(s);
  const cols = Math.round(p.width / 1.123),
    rows = Math.round(p.length / 1.123);
  const family = s.seed * 2.39996;
  const palette = tropical
    ? [0xb3a081, 0x948672, 0xaaa384]
    : warm
      ? [0x988b81, 0xa29281, 0x837872]
      : [0x858579, 0x887f73, 0x767475];
  // Independent local sequences avoid jumping faces after a remote edit.
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      let key = hashCell(i + 784, j + 152, s.seed);
      const rnd = () =>
        (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296;
      const x = (i + rnd() - cols / 2) * 1.067,
        z = (j + rnd() - rows / 2) * 1.067;
      const y = height(x, z);
      if (y < -1.6) continue;
      const patch = groundNoise(x * 0.22, z * 0.22, s.seed + 44);
      const dx = height(x - 0.44, z) - height(x + 0.44, z),
        dz = height(x, z - 0.44) - height(x, z + 0.44);
      const grade = hypot(dx, dz) / 0.88;
      const tideZone = abs(y) < 0.96;
      const minSlope = marine ? 0.84 : sharp ? 0.63 : tropical ? 1.06 : 0.77;
      const pattern = groundNoise(
        x * 0.076 + z * 0.028,
        z * 0.104,
        s.seed + 77,
      );
      const gate = grade + 0.31 * patch + 0.56 * pattern;
      const shore =
        tideZone && !tropical && s.type !== 4 && patch > 0.03 && grade > 0.24;
      if (gate < minSlope && !shore) continue;
      const chance =
        (shore ? 0.33 : marine ? 0.67 : sharp ? 0.43 : 0.34) +
        0.46 * patch +
        0.43 * pattern +
        min(0.28, 0.28 * (grade - 0.81));
      if (rnd() > stone * chance) continue;
      const face = atan2(dx, dz),
        nx = sin(face),
        nz = cos(face);
      const tilt = 0.24 * sin(family + z * 0.094) + 0.13 * patch;
      const direction =
        face + 0.41 * sin(family - 2 * face) + 0.17 * (rnd() - 0.5);
      const stride = 0.57 + 1.02 * rnd();
      const above = height(x - nx * stride, z - nz * stride),
        below = height(x + nx * stride, z + nz * stride);
      const cliff = grade > 1.3;
      const w =
        (cliff ? 1.29 : coarse ? 0.66 : 0.43) +
        rnd() ** 1.26 * (marine ? 2.87 : sharp ? 2.36 : 1.75);
      const d = w * (0.33 + 0.5 * rnd());
      const crown = max(y + 0.08, min(y + 0.88 * w, above + 0.06 * w));
      const root = min(y - 0.2, max(below - 0.27, y - 2.42 * w));
      const h = min(6.6, max(w * 0.42, (crown - root) * (0.64 + 0.49 * rnd())));
      const cy = min(y + 0.11 * h, max(y - 0.28 * h, crown - 0.61 * h));
      const free = p.margin(x, z);
      if (free < 1.07 * max(w, d) + 0.28 * h) continue;
      // One place, one rock.
      const color = palette[s.seed % 3];
      const form = hashCell(i, j, s.seed) % 5;
      if (h > 2.3 && rnd() > 0.31) {
        // Faults break thick rock masses into slanted ledges rather than
        // small unrelated pieces. Both sides share the joint direction.
        const lower = 0.31 + 0.38 * rnd(),
          offset = 0.21 * w * (rnd() - 0.5);
        add(
          15 + form,
          color,
          x,
          cy - 0.5 * h * (1 - lower),
          z,
          w,
          h * (lower + 0.085),
          d,
          direction,
          tilt,
        );
        add(
          15 + ((form + 1) % 5),
          color,
          x + offset * nz - 0.084 * d * nx,
          cy + 0.5 * h * lower,
          z - offset * nx - 0.084 * d * nz,
          w * (0.76 + 0.18 * rnd()),
          h * (1.1 - lower),
          d * 0.91,
          direction + 0.059,
          tilt,
        );
        placed += 2;
      } else {
        add(15 + form, color, x, cy, z, w, h, d, direction, tilt);
        placed++;
      }
      // Broken fins below the main joint and sorted foot debris.
      const count = 1 + Math.floor(rnd() * (tideZone ? 7 : 3));
      for (let j = 0; j < count; j++) {
        const lateral = (rnd() - 0.5) * w * 1.28;
        const push = d * (0.37 + (j ? 0.52 * rnd() : 0.23));
        let u = x + lateral * nz + push * nx,
          v = z - lateral * nx + push * nz;
        let r = height(u, v);
        // Fragments must not stay suspended on a vertical wall. Slide
        // down to the next ledge and reject slopes above the talus angle.
        for (let l = 0; l < 9 && r > -0.48; l++) {
          const drop = height(u + 0.44 * nx, v + 0.44 * nz);
          if (drop > r - 0.375) break;
          u += nx * 0.44;
          v += nz * 0.44;
          r = drop;
        }
        if (
          p.margin(u, v) < 1.34 ||
          r < -1.93 ||
          r > y + 0.38 ||
          (r > 0.37 &&
            hypot(
              height(u - 0.3, v) - height(u + 0.3, v),
              height(u, v - 0.3) - height(u, v + 0.3),
            ) > 0.73)
        )
          continue;
        const b = min(
          1.14,
          w * (j ? 0.045 + 0.27 * rnd() ** 1.36 : 0.18 + 0.28 * rnd()),
        );
        add(
          j || b < 0.68 ? 20 : 15 + ((form + 2) % 5),
          color,
          u,
          r - 0.05 * b,
          v,
          b,
          b * (0.52 + 0.67 * rnd()),
          b * (0.58 + 0.58 * rnd()),
          direction + 0.45 * (rnd() - 0.5),
          tilt + 0.23 * (rnd() - 0.5),
        );
        placed++;
      }
    }
  return placed;
}
