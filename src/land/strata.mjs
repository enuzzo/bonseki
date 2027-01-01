// A coast of upright beds, like the pages of a book. The relief is read from a
// photograph of the rock (tools/strata.py) and stands out of every steep side of
// the ground, so beds keep their direction from one cove to the next: where the
// coast cuts across them it shows ribs, where it runs along them it shows slabs.
import { groundNoise } from "./landform.mjs";
import { thickness } from "./harbour.mjs";
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, tan } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Metres of one photograph, of the beds' relief, and of the buttresses that
// groups of harder beds make; distance between two points of the mesh.
export const beds = { span: 8, deep: 0.42, proud: 1.5, pitch: 0.125 };

const known = new Map();
export const bookOf = (name) => known.get(name);
export function learnBook(name, buffer) {
  const [count, side] = new Uint32Array(buffer, 0, 2);
  const relief = new Uint8Array(buffer, 8, count * side * side);
  const at = (layer, i, j) => relief[(layer * side + j) * side + i] / 255;
  const book = {
    count,
    side,
    // Across the beds the pictures take turns; upwards each is mirrored.
    page: (u) => ((floor(u) % count) + count) % count,
    relief(u, v) {
      const layer = book.page(u);
      const k = abs((((v % 2) + 3) % 2) - 1),
        a = clamp((u - floor(u)) * side - 0.5, 0, side - 1.001),
        b = clamp(k * side - 0.5, 0, side - 1.001),
        i = floor(a),
        j = floor(b),
        s = a - i,
        t = b - j;
      return (
        (at(layer, i, j) * (1 - s) + at(layer, i + 1, j) * s) * (1 - t) +
        (at(layer, i, j + 1) * (1 - s) + at(layer, i + 1, j + 1) * s) * t
      );
    },
  };
  known.set(name, book);
  return book;
}

// Two directions in which the rock is read, in metres: across the beds, and, for a
// face that runs along them and would show nothing but one bed, across the joints
// that stand square to it. Each is [x, y, z] to be multiplied by the place.
export function charts({ strike, lean }) {
  const c = cos((strike * PI) / 180),
    s = sin((strike * PI) / 180),
    k = tan((lean * PI) / 180);
  return [
    [c, k, s],
    [-s, k, c],
  ];
}

export function layBeds(s, p, record, under, ceiling, spared) {
  const book = bookOf(record.scan),
    [across, joints] = charts(record),
    along = (q, x, y, z) => q[0] * x + q[1] * y + q[2] * z,
    { pitch, span, deep, proud } = beds,
    nx = round(p.width / pitch) + 1,
    nz = round(p.length / pitch) + 1,
    dx = p.width / (nx - 1),
    dz = p.length / (nz - 1);
  const P = [],
    U = [],
    T = [],
    W = [],
    I = [];
  const name = new Int32Array(nx * nz).fill(-1),
    bare = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = i * dx - p.hx,
        z = j * dz - p.hz,
        q = under(x, z);
      if (q[0] < s.level - 3.2) continue;
      // Steep ground is rock; a little chance keeps its border from being a line.
      const fall = hypot(q[1], q[3]) / q[2];
      bare[j * nx + i] = smooth(
        0.55,
        1.05,
        fall + 0.22 * groundNoise(x * 0.7, z * 0.7, s.seed),
      );
      // Waves and spray leave no earth on the lowest rocks.
      bare[j * nx + i] =
        max(
          bare[j * nx + i],
          (1 - smooth(5.6, 7.4, q[0] - s.level)) *
            smooth(-1.4, -0.7, q[0] - s.level),
        ) * (spared ? 1 - spared(x, z) : 1);
      // Above the cliffs there are fields: rock shows only where it is sheer.
      if (s.fields)
        bare[j * nx + i] *=
          1 -
          smooth(s.fields.from - 2.2, s.fields.from + 0.6, q[0]) *
            (1 - smooth(2.1, 2.9, fall));
    }
  const shown = (i, j) => {
    for (let b = max(0, j - 1); b <= min(nz - 1, j + 1); b++)
      for (let a = max(0, i - 1); a <= min(nx - 1, i + 1); a++)
        if (bare[b * nx + a] > 0.01) return true;
    return false;
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (!shown(i, j)) continue;
      const x0 = i * dx - p.hx,
        z0 = j * dz - p.hz,
        [y0, n0, n1, n2] = under(x0, z0),
        b = bare[j * nx + i];
      const thick = s.landform === 7 ? thickness(s, x0, z0) : 1,
        v = y0 / span / thick,
        flat = hypot(n0, n2) || 1,
        m = along(across, x0, y0, z0),
        // How much of the face is read across the joints.
        square = smooth(0.66, 0.8, abs(n0 * across[0] + n2 * across[2]) / flat);
      // Thick beds that lie open to the waves are worn flat.
      const worn = thick > 1 ? 1 - 0.75 * smooth(0.35, 0.75, n1) : 1;
      const relief = (m) => {
        // Groups of beds, broken off at different heights.
        const row = floor(
            y0 / 2.3 + 1.7 * groundNoise(m * 0.45, 3, s.seed + 3),
          ),
          group =
            0.62 * groundNoise(m * 0.42, y0 * 0.05, s.seed + 1) +
            0.38 * groundNoise(m * 1.35, row * 7.3, s.seed + 2);
        // Never thinner than this, or the ground shows through the crests.
        return max(
          0.2,
          worn * deep * book.relief(m / span / thick, v) +
            worn * (proud / thick) * (0.4 + 0.46 * group),
        );
      };
      const out =
        b *
          ((square < 1 ? (1 - square) * relief(m) : 0) +
            (square > 0 ? square * relief(along(joints, x0, y0, z0)) : 0)) -
        0.35 * (1 - b);
      let x = x0 + out * n0,
        z = z0 + out * n2,
        y = y0 + out * n1;
      // The cut of the plate is a plane.
      x = clamp(x, -p.hx, p.hx);
      z = clamp(z, -p.hz, p.hz);
      if (i === 0 || i === nx - 1) x = x0;
      if (j === 0 || j === nz - 1) z = z0;
      const roof = ceiling(x, z);
      W.push(y > roof ? 1 : 0);
      y = min(y, roof);
      name[j * nx + i] = P.length / 3;
      P.push(x, y, z);
      U.push(m / span / thick, v);
      T.push(square, along(joints, x0, y0, z0) / span / thick);
    }
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = name[j * nx + i],
        b = name[j * nx + i + 1],
        c = name[(j + 1) * nx + i],
        d = name[(j + 1) * nx + i + 1];
      if (min(a, b, c, d) < 0) continue;
      const k = j * nx + i;
      if (max(bare[k], bare[k + 1], bare[k + nx], bare[k + nx + 1]) < 0.01)
        continue;
      // The diagonal that keeps to the higher pair breaks a rib less.
      if (P[3 * a + 1] + P[3 * d + 1] > P[3 * b + 1] + P[3 * c + 1])
        I.push(a, c, d, a, d, b);
      else I.push(a, c, b, b, c, d);
    }
  return { P, U, T, worn: W, I };
}
