// Snow that lies, with its thickness: what fell in a week, what the plough
// pushed aside, what was shovelled, trodden and driven over. One height field
// over the whole plate, worked out by the population worker; snowpack.js draws it.
//   snowpack   { deep, lanes: [{ at, width, ridge }], paths: [{ at, width }],
//                trails: [[[x, z], ...]] }
// deep: metres of untouched snow. A lane is kept open by a plough, a path by a
// shovel, a trail is one person who crossed the garden once.
import { DataUtils, IcosahedronGeometry } from "three";
import { plate } from "../land/plate.mjs";
import { hashCell } from "../land/landform.mjs";
import { frame } from "../streets/lot.mjs";
const { PI, abs, ceil, cos, exp, floor, hypot, max, min, round, sin } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const bell = (v, w) => exp(-(v / w) * (v / w));

// What the surface is made of, in an order in which neighbours may mix.
export const FRESH = 0,
  BROKEN = 1,
  PRESSED = 2,
  BARE = 3;
// Metres between two readings of the field, and between two corners of the mesh.
export const FINE = 0.025,
  COARSE = 0.1;
// Half the distance between the wheels of a car.
export const TRACK = 0.74;

// Chance that repeats every 256 cells: read millions of times below.
function lottery(seed) {
  const table = new Float32Array(65536);
  for (let i = 0; i < table.length; i++)
    table[i] = hashCell(i & 255, i >> 8, seed) / 2147483648 - 1;
  return (x, z) => {
    const i = floor(x),
      j = floor(z);
    let a = x - i,
      b = z - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    const p = i & 255,
      q = (i + 1) & 255,
      r = (j & 255) << 8,
      t = ((j + 1) & 255) << 8;
    return (
      (table[r + p] * (1 - a) + table[r + q] * a) * (1 - b) +
      (table[t + p] * (1 - a) + table[t + q] * a) * b
    );
  };
}

// A hand-drawn line made round, then distance from it (negative on its left)
// and metres walked along it.
export function curve(at, step = 0.5) {
  const out = [];
  for (let i = 1; i < at.length; i++) {
    const [p, a, b, q] = [
      at[max(0, i - 2)],
      at[i - 1],
      at[i],
      at[min(at.length - 1, i + 1)],
    ];
    const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const t = k / n;
      out.push(
        [0, 1].map(
          (c) =>
            0.5 *
            (2 * a[c] +
              (b[c] - p[c]) * t +
              (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t * t +
              (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t * t * t),
        ),
      );
    }
  }
  let far = 0;
  return out.map(([x, z], i) => {
    if (i) far += hypot(x - out[i - 1][0], z - out[i - 1][1]);
    return [x, z, far];
  });
}
export function along(line, x, z) {
  let best = Infinity,
    side = 0,
    far = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b, from] = line[i - 1],
      dx = line[i][0] - a,
      dz = line[i][1] - b,
      long = dx * dx + dz * dz || 1e-9,
      t = clamp(((x - a) * dx + (z - b) * dz) / long, 0, 1),
      u = x - a - t * dx,
      v = z - b - t * dz,
      d = u * u + v * v;
    if (d < best) {
      best = d;
      side = dx * (z - b) - dz * (x - a) < 0 ? -1 : 1;
      far = from + t * Math.sqrt(long);
    }
  }
  return [side * Math.sqrt(best), far];
}

// How wide the hollow is that wind keeps open around what stands in the snow.
const wells = [
  [/birch|spruce|apple/, 0.42],
  [/lilac|stalks/, 0.3],
  [/lamp|pole|table|fence|gate|boxes/, 0.14],
];

export function layPack(s, ground) {
  const want = s.snowpack;
  if (!want) return null;
  const p = plate(s),
    n = lottery(s.seed + 977),
    { deep } = want,
    lanes = want.lanes.map((l) => ({ ...l, line: curve(l.at) })),
    paths = want.paths.map((l) => ({ ...l, line: curve(l.at, 0.3) })),
    homes = (s.houses ?? []).map((h) => ({ ...frame(h), h }));

  // Lanes and paths first on a coarse grid: these distances bend slowly.
  const big = 0.2,
    cols = round(p.width / big) + 1,
    rows = round(p.length / big) + 1;
  const chart = (line) => {
    const d = new Float32Array(cols * rows),
      w = new Float32Array(cols * rows);
    for (let j = 0, k = 0; j < rows; j++)
      for (let i = 0; i < cols; i++, k++)
        [d[k], w[k]] = along(line, i * big - p.hx, j * big - p.hz);
    return (x, z, which) => {
      const u = clamp((x + p.hx) / big, 0, cols - 1.001),
        v = clamp((z + p.hz) / big, 0, rows - 1.001),
        i = floor(u),
        j = floor(v),
        a = u - i,
        b = v - j,
        m = which ? w : d,
        k = j * cols + i;
      return (
        (m[k] * (1 - a) + m[k + 1] * a) * (1 - b) +
        (m[k + cols] * (1 - a) + m[k + cols + 1] * a) * b
      );
    };
  };
  for (const l of lanes) l.chart = chart(l.line);
  // A path is narrow, and its two sides meet within a cell of that grid.
  const near = paths.map((l) => {
    const xs = l.line.map((v) => v[0]),
      zs = l.line.map((v) => v[1]),
      r = l.width / 2 + 1;
    return [min(...xs) - r, max(...xs) + r, min(...zs) - r, max(...zs) + r];
  });

  let kind = FRESH;
  // Metres of snow over the ground at a point, and what it is (left in kind).
  function depth(x, z) {
    kind = FRESH;
    const slow = n(x * 0.16, z * 0.16),
      mid = n(x * 0.52 + 9, z * 0.52),
      small = n(x * 2.3, z * 2.3 + 5);
    let y = deep * (1 + 0.14 * slow) + 0.05 * mid + 0.008 * small;
    for (const f of homes) {
      const [u, v] = f.local(x, z),
        a = abs(u) - f.a,
        b = abs(v) - f.b,
        out = hypot(max(a, 0), max(b, 0));
      if (out > 3) continue;
      if (a < 0 && b < 0) return 0.02;
      // The roof sheds its snow at the eaves, in a bank a step from the wall,
      // and keeps the foot of the wall itself nearly bare.
      const eaves = b < 0.4 && a > 0 ? 1 - ease(-0.5, 0.4, b) : 0;
      y *= 1 - 0.55 * bell(out, 0.32);
      y +=
        eaves *
        bell(a - 0.95, 0.5) *
        (0.3 + 0.24 * n(v * 0.7 + 31, u > 0 ? 3 : 8) + 0.07 * small);
      if (eaves * bell(a - 0.95, 0.5) > 0.5) kind = 0.5;
    }
    for (const l of lanes) {
      const d = l.chart(x, z, 0),
        walked = l.chart(x, z, 1),
        half = l.width / 2 + 0.16 * n(walked * 0.35, d > 0 ? 40 : 60),
        r = abs(d) - half;
      if (r > 2.6) continue;
      if (r > -0.06) {
        // The plough cuts a wall and leaves on it what it has broken.
        const tall =
            (l.ridge ?? 0.5) *
            (0.95 +
              0.5 * n(walked * 0.22 + 7, d > 0 ? 11 : 17) +
              0.25 * n(walked * 0.9, d > 0 ? 21 : 27)),
          body = tall * bell(max(0, r - 0.34), 0.62) * ease(-0.06, 0.3, r),
          lumpy = bell(r - 0.3, 0.62),
          knots =
            0.13 * (0.5 - abs(n(x * 2.6, z * 2.6))) +
            0.08 * (0.5 - abs(n(x * 5.9 + 3, z * 5.9)));
        y = max(y * ease(-0.06, 0.55, r), body) + lumpy * knots;
        kind = max(kind, lumpy > 0.25 ? BROKEN : 4 * lumpy * BROKEN);
      } else {
        const t = abs(d),
          // Nobody drives twice along the same line.
          stray = 0.16 * n(walked * 0.12, 77),
          groove = (off, wide, seed) =>
            (bell(d - off - TRACK, wide) + bell(d - off + TRACK, wide)) *
            (0.72 + 0.5 * n(walked * 0.31, seed)),
          one = groove(-0.12 + stray, 0.2, 83),
          two = groove(0.3 - stray, 0.17, 91) * 0.78,
          comb =
            n(d * 21, walked * 0.33) * 0.006 + n(d * 47, walked * 0.8) * 0.003;
        const worn = min(1, max(one, two));
        y =
          0.075 +
          0.022 * mid +
          0.008 * small +
          comb +
          0.02 * ease(half - 0.5, half, t) -
          0.045 * worn;
        // How far a track is worn. The grain of its edges is finer than this
        // grid: snowpack.js breaks them with the photographs of the snow.
        kind =
          PRESSED +
          ease(
            0.24,
            0.95,
            worn * (1.04 + 0.24 * n(walked * 0.09, d > 0 ? 61 : 71)) +
              0.1 * n(d * 5, walked * 0.5 + 9),
          );
      }
    }
    for (let i = 0; i < paths.length; i++) {
      const [x0, x1, z0, z1] = near[i];
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const l = paths[i],
        [d, walked] = along(l.line, x, z),
        r = abs(d) - l.width / 2 - 0.07 * n(walked * 1.1, d > 0 ? 5 : 15);
      // Where it meets the street the plough has already been.
      if (r > 0.9 || kind > PRESSED - 0.5) continue;
      const floorY = 0.045 + 0.02 * mid + 0.012 * small,
        // What the shovel threw aside.
        thrown =
          bell(r - 0.34, 0.24) *
          (0.1 + 0.12 * n(walked * 0.8, d > 0 ? 35 : 45)) *
          (1.1 - abs(n(x * 4.1, z * 4.1)));
      const open = ease(0, 0.2, r);
      y = y > floorY ? floorY + (y - floorY) * open + open * thrown : y;
      if (r < 0.5) kind = max(kind * open, BROKEN * (1 - ease(0.1, 0.5, r)));
    }
    return y;
  }

  const nx = round(p.width / FINE),
    nz = round(p.length / FINE),
    H = new Float32Array(nx * nz),
    K = new Float32Array(nx * nz);
  // The middle of each texel.
  for (let j = 0, k = 0; j < nz; j++)
    for (let i = 0; i < nx; i++, k++) {
      H[k] = depth((i + 0.5) * FINE - p.hx, (j + 0.5) * FINE - p.hz);
      K[k] = kind;
    }
  const around = (x, z, r, put) => {
    const i0 = max(0, floor((x + p.hx - r) / FINE)),
      i1 = min(nx - 1, ceil((x + p.hx + r) / FINE)),
      j0 = max(0, floor((z + p.hz - r) / FINE)),
      j1 = min(nz - 1, ceil((z + p.hz + r) / FINE));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        put(
          j * nx + i,
          (i + 0.5) * FINE - p.hx - x,
          (j + 0.5) * FINE - p.hz - z,
        );
  };
  for (const [name, x, z] of s.things ?? []) {
    const well = wells.find(([which]) => which.test(name));
    if (!well) continue;
    const r = well[1];
    around(x, z, 3 * r, (k, u, v) => {
      const d = hypot(u, v) / r;
      if (K[k] < PRESSED - 0.5)
        H[k] *= 1 + 0.12 * bell(d - 1.9, 0.6) - 0.5 * bell(d, 1);
    });
  }
  // Boots: a sole that goes down by more than half of what it finds, a rim
  // pushed up around it, a toe that drags on its way out.
  function step(x, z, turn, left) {
    const c = cos(turn),
      q = sin(turn),
      here =
        H[
          clamp(floor((z + p.hz) / FINE), 0, nz - 1) * nx +
            clamp(floor((x + p.hx) / FINE), 0, nx - 1)
        ],
      sunk = min(0.26, 0.62 * here);
    around(x, z, 0.42, (k, u, v) => {
      if (K[k] > PRESSED - 0.5) return;
      const a = u * c + v * q,
        b = (v * c - u * q) * left,
        // Longer towards the toe, narrow at the instep.
        wide = 0.052 + 0.012 * cos(9 * (a + 0.03)),
        d = hypot(max(0, abs(a) - 0.105), b) - wide;
      const inside = 1 - ease(-0.005, 0.045 + 0.16 * sunk, d);
      H[k] +=
        0.022 * bell(d - 0.085, 0.05) -
        sunk * inside * (1 + 0.1 * (a > 0 ? 1 : -1)) +
        0.1 * sunk * bell(a - 0.22, 0.06) * bell(b, 0.05);
      K[k] = max(K[k], 0.85 * inside);
    });
  }
  for (const trail of want.trails) {
    const line = curve(trail, 0.25),
      long = line.at(-1)[2];
    let i = 1;
    for (let k = 0, far = 0.2; far < long; k++) {
      while (i < line.length - 1 && line[i][2] < far) i++;
      const [a, b] = [line[i - 1], line[i]],
        t = (far - a[2]) / (b[2] - a[2] || 1),
        turn = Math.atan2(b[1] - a[1], b[0] - a[0]),
        side = k % 2 ? 1 : -1,
        off = side * (0.1 + 0.02 * n(k * 1.7, 3));
      step(
        a[0] + (b[0] - a[0]) * t - sin(turn) * off,
        a[1] + (b[1] - a[1]) * t + cos(turn) * off,
        turn + side * 0.14 + 0.08 * n(k * 2.3, 9),
        side,
      );
      far += 0.64 + 0.07 * n(k * 3.1, 21);
    }
  }

  const at = (x, z) => {
    const u = clamp((x + p.hx) / FINE - 0.5, 0, nx - 1.001),
      v = clamp((z + p.hz) / FINE - 0.5, 0, nz - 1.001),
      i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      k = j * nx + i;
    return (
      (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) +
      (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b
    );
  };
  return {
    at,
    kindAt: (x, z) =>
      K[
        clamp(floor((z + p.hz) / FINE), 0, nz - 1) * nx +
          clamp(floor((x + p.hx) / FINE), 0, nx - 1)
      ],
    size: [nx, nz],
    H,
    K,
    mesh: carve(p, at, ground, clods(s, lanes, paths, at, ground, p), s.seed),
    field: portrait(H, K, nx, nz),
  };
}

// The mean of a square around each reading, in two passes.
function blurred(H, nx, nz, r) {
  const mid = new Float32Array(H.length),
    out = new Float32Array(H.length);
  const pass = (from, to, n, m, stride, jump) => {
    for (let j = 0; j < m; j++) {
      let sum = 0;
      const o = j * jump;
      for (let i = -r; i <= r; i++)
        sum += from[o + clamp(i, 0, n - 1) * stride];
      for (let i = 0; i < n; i++) {
        to[o + i * stride] = sum / (2 * r + 1);
        sum +=
          from[o + min(n - 1, i + r + 1) * stride] -
          from[o + max(0, i - r) * stride];
      }
    }
  };
  pass(H, mid, nx, nz, 1, nx);
  pass(mid, out, nz, nx, nx, 1);
  return out;
}

// What the shader reads: the two slopes, what it is, and how much sky it sees.
function portrait(H, K, nx, nz) {
  const close = blurred(H, nx, nz, 4),
    wide = blurred(H, nx, nz, 18),
    out = new Uint16Array(4 * nx * nz),
    half = DataUtils.toHalfFloat;
  for (let j = 0, k = 0; j < nz; j++)
    for (let i = 0; i < nx; i++, k++) {
      const a = i ? k - 1 : k,
        b = i < nx - 1 ? k + 1 : k,
        c = j ? k - nx : k,
        d = j < nz - 1 ? k + nx : k;
      out[4 * k] = half((H[b] - H[a]) / ((b - a) * FINE));
      out[4 * k + 1] = half((H[d] - H[c]) / (((d - c) / nx) * FINE));
      out[4 * k + 2] = half(K[k]);
      out[4 * k + 3] = half(
        1 -
          min(0.4, 3.2 * max(0, close[k] - H[k])) -
          min(0.4, 1.3 * max(0, wide[k] - H[k])),
      );
    }
  return out;
}

// Four lumps of broken snow: a ball with a few flat faces where it split.
function lumps(seed) {
  const ball = new IcosahedronGeometry(1, 2).attributes.position.array;
  return [0, 1, 2, 3].map((f) => {
    const r = (i) => hashCell(i, f, seed + 71) / 4294967296,
      cuts = Array.from({ length: 6 }, (_, i) => {
        const y = 2 * r(3 * i) - 1,
          a = 2 * PI * r(3 * i + 1),
          q = Math.sqrt(1 - y * y);
        return [q * cos(a), y, q * sin(a), 0.5 + 0.35 * r(3 * i + 2)];
      });
    const known = new Map(),
      at = [],
      index = [];
    for (let i = 0; i < ball.length; i += 3) {
      const v = [ball[i], ball[i + 1], ball[i + 2]],
        key = v.map((c) => round(c * 1e4)).join();
      if (!known.has(key)) {
        known.set(key, at.length);
        let l = 1 + 0.16 * sin(5 * v[0] + f) * sin(4 * v[1] + 2 * f + 3 * v[2]);
        for (const [a, b, c, d] of cuts) {
          const t = v[0] * a + v[1] * b + v[2] * c;
          if (t > 0) l = min(l, d / t);
        }
        at.push(v.map((c) => c * l));
      }
      index.push(known.get(key));
    }
    const normal = at.map(() => [0, 0, 0]);
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at[index[i + k]]),
        u = b.map((v, k) => v - a[k]),
        w = c.map((v, k) => v - a[k]),
        n = [0, 1, 2].map(
          (k) =>
            u[(k + 1) % 3] * w[(k + 2) % 3] - u[(k + 2) % 3] * w[(k + 1) % 3],
        );
      for (let k = 0; k < 3; k++)
        for (let c = 0; c < 3; c++) normal[index[i + k]][c] += n[c];
    }
    for (const n of normal) {
      const l = 1 / hypot(...n);
      for (let c = 0; c < 3; c++) n[c] *= l;
    }
    return { at, normal, index };
  });
}

// The surface itself, the cut along the four sides of the plate and the lumps
// that lie on it. own says how much a corner keeps its own normal: on the
// surface the field knows better.
function carve(p, at, ground, clods, seed) {
  const cols = round(p.width / COARSE) + 1,
    rows = round(p.length / COARSE) + 1,
    rim = 2 * (cols + rows),
    forms = lumps(seed);
  let many = cols * rows + 2 * rim,
    faces = 6 * ((cols - 1) * (rows - 1) + rim);
  for (let i = 7; i < clods.length; i += 8) {
    many += forms[clods[i]].at.length;
    faces += forms[clods[i]].index.length;
  }
  const position = new Float32Array(3 * many),
    normal = new Float32Array(3 * many),
    own = new Float32Array(many),
    index = new Uint32Array(faces),
    Y = (x, z) => ground(x, z) + at(x, z);
  let v = 0,
    e = 0;
  const put = (x, y, z, a, b, c) => {
    position[3 * v] = x;
    position[3 * v + 1] = y;
    position[3 * v + 2] = z;
    normal[3 * v] = a;
    normal[3 * v + 1] = b;
    normal[3 * v + 2] = c;
    return v++;
  };
  const X = (i) => (i * p.width) / (cols - 1) - p.hx,
    Z = (j) => (j * p.length) / (rows - 1) - p.hz;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = X(i),
        z = Z(j),
        a = at(x - COARSE, z) - at(x + COARSE, z),
        b = at(x, z - COARSE) - at(x, z + COARSE),
        l = 1 / hypot(a, 2 * COARSE, b);
      put(x, Y(x, z), z, a * l, 2 * COARSE * l, b * l);
      if (!i || !j) continue;
      const k = v - 1;
      index.set([k, k - cols, k - cols - 1, k, k - cols - 1, k - 1], e);
      e += 6;
    }
  const side = (count, where, a, c) => {
    for (let i = 0; i < count; i++) {
      const [x, z] = where(i),
        top = put(x, Y(x, z), z, a, 0, c);
      put(x, ground(x, z) - 0.03, z, a, 0, c);
      own[top] = own[top + 1] = 1;
      if (!i) continue;
      index.set([top - 2, top - 1, top, top, top - 1, top + 1], e);
      e += 6;
    }
  };
  side(cols, (i) => [X(i), p.hz], 0, 1);
  side(cols, (i) => [X(cols - 1 - i), -p.hz], 0, -1);
  side(rows, (j) => [p.hx, Z(rows - 1 - j)], 1, 0);
  side(rows, (j) => [-p.hx, Z(j)], -1, 0);
  for (let i = 0; i < clods.length; i += 8) {
    const [x, y, z, size, turn, lean, roll, form] = clods.subarray(i, i + 8),
      { at, normal: N, index: I } = forms[form],
      [c, q, cl, ql, cr, qr] = [
        cos(turn),
        sin(turn),
        cos(lean),
        sin(lean),
        cos(roll),
        sin(roll),
      ],
      swing = ([a, b, d]) => {
        [a, b] = [a * cr - b * qr, a * qr + b * cr];
        [b, d] = [b * cl - d * ql, b * ql + d * cl];
        return [a * c + d * q, b, d * c - a * q];
      };
    const base = v;
    for (let k = 0; k < at.length; k++) {
      const [a, b, d] = swing(at[k]),
        half = size / 2;
      own[put(x + a * half, y + b * half, z + d * half, ...swing(N[k]))] = 1;
    }
    for (const k of I) index[e++] = base + k;
  }
  return { position, normal, own, index: index.subarray(0, e) };
}

// Lumps that the plough broke and the shovel threw: where they lie, how large
// they are and how they are turned. Eight numbers each.
function clods(s, lanes, paths, at, ground, p) {
  const out = [];
  let k = 0;
  const r = (i) => hashCell(k, i, s.seed + 313) / 4294967296;
  const drop = (x, z, size) => {
    if (p.margin(x, z) < size) return;
    out.push(
      x,
      ground(x, z) + at(x, z) + size * 0.22,
      z,
      size,
      2 * PI * r(5),
      1.3 * (r(6) - 0.5),
      1.3 * (r(7) - 0.5),
      floor(4 * r(8)),
    );
  };
  const strew = (line, half, each, spread, small, large) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]],
        long = b[2] - a[2],
        ux = (b[0] - a[0]) / (long || 1),
        uz = (b[1] - a[1]) / (long || 1);
      for (const side of [-1, 1])
        for (let c = 0; c < each * long * 2; c++) {
          k++;
          if (r(1) > 0.5) continue;
          const t = r(2) * long,
            off =
              side * (half + spread[0] + (spread[1] - spread[0]) * r(3) ** 1.3);
          drop(
            a[0] + ux * t - uz * off,
            a[1] + uz * t + ux * off,
            small + (large - small) * r(4) ** 4,
          );
        }
    }
  };
  for (const l of lanes)
    strew(l.line, l.width / 2, 11, [-0.28, 0.95], 0.035, 0.26);
  for (const l of paths)
    strew(l.line, l.width / 2, 7, [0.02, 0.6], 0.025, 0.12);
  return new Float32Array(out);
}

// Reads and checks what a saved project says.
export function snowpack(v, p, { number, list, tuple }) {
  const way = (l) => ({
    at: list(l.at, 40, "neve").map((t) => tuple(t, 2, -200, 200, "neve")),
    width: number(l.width, 0.4, 12, "neve"),
    ...(l.ridge === undefined ? {} : { ridge: number(l.ridge, 0, 2, "neve") }),
  });
  return {
    deep: number(v.deep, 0.05, 1.2, "neve"),
    lanes: list(v.lanes ?? [], 6, "neve").map(way),
    paths: list(v.paths ?? [], 24, "neve").map(way),
    trails: list(v.trails ?? [], 24, "neve").map((t) =>
      list(t, 40, "neve").map((q) => tuple(q, 2, -200, 200, "neve")),
    ),
  };
}
