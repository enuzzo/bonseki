// The walls of a cave: one scanned cliff, as long as the cave is round, bent along
// the foot of the walls and leaned inwards until its two sides meet under the crown.
const { abs, ceil, cos, floor, hypot, max, min, PI, sin, sqrt } = Math;

// Is this point in the opening of a cave, where no rock may hang?
export function gape(caves, x, y, z) {
  for (const c of caves) {
    const [a, b] = c.local(x, z);
    if (a < -4 || a > c.depth) continue;
    const at = max(0.01, a);
    if (abs(b) < c.half(at) && y < c.vault(at, b)) return true;
  }
  return false;
}

// Marks the vertices for which `gone` holds. Those at the edge of what is left are
// drawn back along their triangle until they touch the border, which comes out clean.
export function trim(place, index, gone) {
  const n = place.length / 3,
    out = new Uint8Array(n),
    moved = new Uint8Array(n);
  let any = false;
  for (let i = 0; i < n; i++)
    if (gone(place[3 * i], place[3 * i + 1], place[3 * i + 2]))
      any = out[i] = 1;
  if (!any) return null;
  const draw = (i, j) => {
    // `i` goes towards `j`, which stays.
    let lo = 0,
      hi = 1;
    const at = (t, k) =>
      place[3 * i + k] + t * (place[3 * j + k] - place[3 * i + k]);
    for (let k = 0; k < 8; k++) {
      const t = (lo + hi) / 2;
      if (gone(at(t, 0), at(t, 1), at(t, 2))) lo = t;
      else hi = t;
    }
    const to = [at(hi, 0), at(hi, 1), at(hi, 2)];
    moved[i] = 1;
    return to;
  };
  const moves = [];
  for (let k = 0; k < index.length; k += 3)
    for (let e = 0; e < 3; e++) {
      const i = index[k + e],
        j = index[k + ((e + 1) % 3)];
      if (out[i] && !out[j] && !moved[i]) moves.push([i, draw(i, j)]);
      else if (out[j] && !out[i] && !moved[j]) moves.push([j, draw(j, i)]);
    }
  for (const [i, to] of moves) place.set(to, 3 * i);
  return out;
}

const DEEP = 3; // metres of wall under the sea
const ROWS = 48;
// From the mouth along the left wall, round the back and out along the right one.
function walls(c) {
  const foot = [],
    last = 0.985 * c.depth;
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const a = last * sin((PI / 2) * (i / n));
    foot.push([a, -c.half(a)]);
  }
  for (let i = n; i >= 0; i--) {
    const a = last * sin((PI / 2) * (i / n));
    foot.push([a, c.half(a)]);
  }
  const long = [0];
  for (let i = 1; i < foot.length; i++)
    long.push(
      long[i - 1] +
        hypot(foot[i][0] - foot[i - 1][0], foot[i][1] - foot[i - 1][1]),
    );
  // Up each wall: its foot under water, then the vault as far as the ridge.
  const columns = foot.map(([a, b]) => {
    const to = min(a, 0.62 * c.depth),
      r = c.ridge(to),
      points = [[a, b, -DEEP]];
    for (let k = 1; k <= ROWS; k++) {
      const t = 1 - cos((PI / 2) * (k / ROWS)),
        u = a + (to - a) * t,
        v = b + (r - b) * t;
      points.push([u, v, max(0, c.vault(u, v * 0.999))]);
    }
    const up = [0];
    for (let k = 1; k < points.length; k++)
      up.push(
        up[k - 1] +
          hypot(...[0, 1, 2].map((d) => points[k][d] - points[k - 1][d])),
      );
    return { points, up, tall: up.at(-1) };
  });
  const at = (list, v) => {
    let lo = 0,
      hi = list.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (list[m] <= v) lo = m;
      else hi = m;
    }
    return lo + min(1, max(0, (v - list[lo]) / (list[lo + 1] - list[lo] || 1)));
  };
  const up = (column, share) => {
    const k = at(column.up, share * column.tall),
      i = min(floor(k), column.points.length - 2),
      t = k - i;
    return [0, 1, 2].map(
      (d) => column.points[i][d] * (1 - t) + column.points[i + 1][d] * t,
    );
  };
  return {
    long: long.at(-1),
    tall: columns.reduce((m, k) => max(m, k.tall), 0),
    // Along the walls in metres, and up them as a share of their height.
    point(along, share) {
      const k = at(long, along),
        i = min(floor(k), columns.length - 2),
        t = k - i,
        p = up(columns[i], share),
        q = up(columns[i + 1], share);
      return [0, 1, 2].map((d) => p[d] * (1 - t) + q[d] * t);
    },
  };
}

// The cliff without its own bends: only what stands out of a surface three metres wide.
function relief({ position: S, twin }) {
  const size = 1.6,
    lo = [Infinity, Infinity],
    hi = [-Infinity, -Infinity],
    n = twin.length;
  for (let i = 0; i < n; i++)
    for (const d of [0, 1]) {
      lo[d] = min(lo[d], S[3 * i + d]);
      hi[d] = max(hi[d], S[3 * i + d]);
    }
  const nx = ceil((hi[0] - lo[0]) / size) + 2,
    ny = ceil((hi[1] - lo[1]) / size) + 2,
    sum = new Float64Array(nx * ny),
    count = new Float64Array(nx * ny);
  const each = (i, f) => {
    const u = (S[3 * i] - lo[0]) / size,
      v = (S[3 * i + 1] - lo[1]) / size,
      a = floor(u),
      b = floor(v),
      s = u - a,
      t = v - b;
    f(b * nx + a, (1 - s) * (1 - t));
    f(b * nx + a + 1, s * (1 - t));
    f((b + 1) * nx + a, (1 - s) * t);
    f((b + 1) * nx + a + 1, s * t);
  };
  for (let i = 0; i < n; i++)
    each(i, (k, w) => {
      sum[k] += w * S[3 * i + 2];
      count[k] += w;
    });
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let m = 0;
    each(i, (k, w) => (m += (w * sum[k]) / (count[k] || 1)));
    out[i] = S[3 * i + 2] - m;
  }
  return { lo, hi, out };
}

// How far the rock of the walls goes on out of the mouth, turning outwards over the
// hill like the rim of a jar: the brow of the cave.
const LIP = 1.5;

// Adds the walls of a cave to the rock of the place.
export function line(mesh, c, face, sheet, hill) {
  const { position: S, uv, index } = face,
    { lo, hi, out } = relief(face),
    wall = walls(c),
    n = S.length / 3;
  // The top of a cliff bends back into a meadow: only its upright part is used.
  const low = lo[1] + 0.06 * (hi[1] - lo[1]),
    high = lo[1] + 0.84 * (hi[1] - lo[1]),
    scale = min(
      wall.tall / (high - low),
      ((wall.long + 2) / (hi[0] - lo[0])) * 1.3,
    ),
    // Along the walls it is drawn out as far as they go.
    wide = (wall.long + 2 * LIP + 0.4) / (hi[0] - lo[0]);
  const P = new Float32Array(3 * n),
    spare = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const along = (S[3 * i] - lo[0]) * wide - LIP - 0.2,
      share = (S[3 * i + 1] - low) / (high - low);
    if (
      along < -LIP ||
      along > wall.long + LIP ||
      share < -0.03 ||
      share > 1.04
    ) {
      spare[i] = 1;
      continue;
    }
    const t = min(wall.long, max(0, along)),
      h = min(1, max(0, share)),
      e = 0.25;
    const p = wall.point(t, h),
      l = wall.point(max(0, t - e), h),
      r = wall.point(min(wall.long, t + e), h),
      d = wall.point(t, max(0, h - 0.02)),
      u = wall.point(t, min(1, h + 0.02));
    const A = [r[0] - l[0], r[1] - l[1], r[2] - l[2]],
      B = [u[0] - d[0], u[1] - d[1], u[2] - d[2]];
    // Out of the rock: with `a` inwards, `b` to the right and the height upwards
    // the frame is left-handed, hence the order.
    let N = [
      B[1] * A[2] - B[2] * A[1],
      B[2] * A[0] - B[0] * A[2],
      B[0] * A[1] - B[1] * A[0],
    ];
    const s = hypot(...N) || 1;
    N = N.map((v) => v / s);
    const past = max(0, 0.9 - min(along, wall.long - along)) / (LIP + 0.9);
    const o = min(0.9, max(-0.9, out[i] * scale)) - 0.1 - 1.3 * past ** 2;
    const a = p[0] + N[0] * o - 0.7 * past,
      b = p[1] + N[1] * o;
    const [x, z] = c.world(a, b);
    P[3 * i] = x;
    // Past the ridge it goes on into the rock, so the two sides close.
    P[3 * i + 1] = p[2] + N[2] * o + 2.2 * max(0, share - 0.97);
    P[3 * i + 2] = z;
  }
  const keep = [];
  for (let i = 0; i < index.length; i += 3)
    if (!spare[index[i]] && !spare[index[i + 1]] && !spare[index[i + 2]])
      keep.push(index[i], index[i + 1], index[i + 2]);
  // It ends where the hill does, a little above it: there the outer rock begins.
  const air = trim(
    P,
    keep,
    (x, y, z) =>
      y > max(hill(x, z), 0.5) + (c.local(x, z)[0] < 1.6 ? 1.5 : 0.7),
  );
  const name = new Int32Array(n).fill(-1),
    used = [],
    I = [],
    base = mesh.position.length / 3;
  for (let i = 0; i < keep.length; i += 3) {
    const t = [keep[i], keep[i + 1], keep[i + 2]];
    if (air && t.every((k) => air[k])) continue;
    for (const k of t) {
      if (name[k] < 0) name[k] = used.push(k) - 1;
      I.push(base + name[k]);
    }
  }
  const m = used.length,
    N = new Float32Array(3 * m),
    wear = new Float32Array(4 * m),
    tone = new Float32Array(2 * m),
    place = new Float32Array(3 * m),
    sheetUV = new Float32Array(2 * m),
    sum = new Float32Array(3 * n);
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => used[I[i + k] - base]),
      e = [0, 1, 2].map((k) => P[3 * b + k] - P[3 * a + k]),
      f = [0, 1, 2].map((k) => P[3 * d + k] - P[3 * a + k]),
      g = [
        e[1] * f[2] - e[2] * f[1],
        e[2] * f[0] - e[0] * f[2],
        e[0] * f[1] - e[1] * f[0],
      ];
    for (const k of [a, b, d])
      for (let q = 0; q < 3; q++) sum[3 * face.twin[k] + q] += g[q];
  }
  used.forEach((k, i) => {
    const q = 3 * face.twin[k],
      l = sqrt(sum[q] ** 2 + sum[q + 1] ** 2 + sum[q + 2] ** 2) || 1;
    for (let d = 0; d < 3; d++) {
      N[3 * i + d] = sum[q + d] / l;
      place[3 * i + d] = P[3 * k + d];
    }
    sheetUV.set([uv[2 * k], uv[2 * k + 1]], 2 * i);
    tone.set([sheet, 0.4], 2 * i);
    // No soil, and less sky the farther in.
    const [a] = c.local(P[3 * k], P[3 * k + 2]);
    wear.set(
      [4, 0, 0, 1 / (1 + (max(0, a + 0.5) / (0.3 * c.width)) ** 2)],
      4 * i,
    );
  });
  const join = (a, b) => {
    const r = new a.constructor(a.length + b.length);
    r.set(a);
    r.set(b, a.length);
    return r;
  };
  mesh.position = join(mesh.position, place);
  mesh.normal = join(mesh.normal, N);
  mesh.uv = join(mesh.uv, sheetUV);
  mesh.tone = join(mesh.tone, tone);
  mesh.wear = join(mesh.wear, wear);
  mesh.index = join(mesh.index, I);
}
