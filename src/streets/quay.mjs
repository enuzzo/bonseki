// Level places made by hand on a steep coast: a lane for boats, the terrace of a
// house, a belvedere, a quay that bridges a stream. Each is a patch with four
// corners, [x, y, z], in the order front left, front right, back right, back
// left for who looks at it from its front; it may slope.
//   walls  one for each side, starting from the front, or null where nothing is
//          to be seen: { foot, arches, top, rail }
//          arches as in the railway: [metres along, half width, springing]
//          top    0 a kerb, 1 a low wall to sit on, 2 a parapet coped with brick
//          rail   1 for an iron one
//   tile   the side of a slab; rough: 1 for stones of no shape, laid in mortar,
//          2 for an old lane: courses of stones no two of which are as long
import { joinery, MAT } from "../buildings/joinery.mjs";
import { arcade } from "./railway.mjs";
const { hypot, max, min, round, ceil } = Math;

export const quayLimit = 16;
const stone = 0x978d7a,
  paving = 0xaea393,
  cast = 0xa39d92,
  brick = 0xb0573c,
  iron = 0x5b5f5e;

const surveys = new WeakMap();
function survey(quay) {
  let f = surveys.get(quay);
  if (f) return f;
  const p = quay.at,
    sides = p.map(([x, , z], i) => {
      const [u, , v] = p[(i + 1) % 4],
        long = hypot(u - x, v - z);
      return { x, z, dx: (u - x) / long, dz: (v - z) / long, long };
    });
  const plane = (a, b, c) => {
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]),
      e = b[1] - a[1],
      f = c[1] - a[1],
      gx = (e * (c[2] - a[2]) - f * (b[2] - a[2])) / d,
      gz = (f * (b[0] - a[0]) - e * (c[0] - a[0])) / d;
    return (x, z) => a[1] + gx * (x - a[0]) + gz * (z - a[2]);
  };
  const one = plane(p[0], p[1], p[2]),
    two = plane(p[0], p[2], p[3]),
    lo = min(...p.map((v) => v[1])),
    hi = max(...p.map((v) => v[1]));
  f = {
    sides,
    // Metres outside the patch, negative inside.
    off: (x, z) =>
      max(...sides.map((s) => (x - s.x) * -s.dz + (z - s.z) * s.dx)),
    y(x, z) {
      const right =
        (p[2][0] - p[0][0]) * (z - p[0][2]) -
        (p[2][2] - p[0][2]) * (x - p[0][0]);
      return max(lo, min(hi, (right > 0 ? one : two)(x, z)));
    },
  };
  surveys.set(quay, f);
  return f;
}

// The ground stays just under the slabs, and is cut back beside them.
const under = (quays, x, z, gap) => {
  let top = Infinity;
  for (const q of quays ?? []) {
    const f = survey(q),
      off = f.off(x, z);
    if (off < 4) top = min(top, f.y(x, z) - gap + 3 * max(0, off - 0.3));
  }
  return top;
};
export const levelled = (quays, x, z, y) =>
  quays?.length ? min(y, under(quays, x, z, 0.12)) : y;
export const overQuays = (quays, x, z) => under(quays, x, z, 0.16);
export const onQuays = (quays) =>
  quays?.length
    ? (x, z, r = 0) => quays.some((q) => survey(q).off(x, z) < r)
    : () => false;
export function deck(quays, x, z) {
  let y = -Infinity;
  for (const q of quays ?? []) {
    const f = survey(q);
    if (f.off(x, z) < 0.05) y = max(y, f.y(x, z));
  }
  return y;
}

// Every wall that shows, for what grows on it: where it starts, its way along, the
// way it faces, its foot and the lower of its two ends.
export const faces = (quays) =>
  (quays ?? []).flatMap((q) =>
    (q.walls ?? []).flatMap((wall, i) => {
      if (!wall) return [];
      const side = survey(q).sides[i];
      return [
        {
          ...side,
          out: [-side.dz, side.dx],
          foot: wall.foot,
          top: min(q.at[i][1], q.at[(i + 1) % 4][1]),
          arches: wall.arches ?? [],
        },
      ];
    }),
  );

// Where a bulb hangs in each cellar under a quay, behind its arch: [x, y, z].
export const cellars = (quays) =>
  (quays ?? []).flatMap((q) =>
    (q.walls ?? []).flatMap((wall, i) => {
      // What opens on the water is a passage: nobody lights it.
      if (!wall?.arches?.length || wall.foot < 0) return [];
      const { x, z, dx, dz } = survey(q).sides[i],
        inside = min(1.3, 0.5 * (wall.deep ?? 4));
      return wall.arches.map(([u, half, spring]) => [
        x + dx * u + dz * inside,
        spring + 0.45 * half,
        z + dz * u - dx * inside,
      ]);
    }),
  );

function build(quay, seed) {
  const g = joinery(seed),
    f = survey(quay),
    p = quay.at,
    tile = quay.tile || 1.1;
  const spot = (s, t) => {
    const mix = (k) =>
      (p[0][k] * (1 - s) + p[1][k] * s) * (1 - t) +
      (p[3][k] * (1 - s) + p[2][k] * s) * t;
    const x = mix(0),
      z = mix(2);
    return [x, f.y(x, z), z];
  };
  const wide = max(f.sides[0].long, f.sides[2].long),
    deep = max(f.sides[1].long, f.sides[3].long),
    rows = max(1, round(deep / tile)),
    cols = max(1, round(wide / (tile * 1.25)));
  // What shows in the joints.
  const old = quay.rough === 2,
    bed = old ? 0x8b8268 : 0x6f695f,
    [a, b, c, d] = p.map(([x, y, z]) => [x, y - (old ? 0.027 : 0.035), z]);
  g.face(a, b, c, null, old ? MAT.masonry : MAT.boarded, bed);
  g.face(a, c, d, null, old ? MAT.masonry : MAT.boarded, bed);
  if (quay.rough === 2) {
    lane(g, spot, wide, deep, tile);
    quay.walls.forEach((wall, i) => {
      if (wall) raise(g, wall, f.sides[i], p[i], p[(i + 1) % 4], 50 + 23 * i);
    });
    return g.finish();
  }
  const jog = quay.rough ? 0.3 : 0;
  // Corners shared by neighbours, pushed about when the stones are rough.
  const knots = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i) => [
      (i + (i && i < cols ? jog * (g.random() - 0.5) * 2 : 0)) / cols,
      (j + (j && j < rows ? jog * (g.random() - 0.5) * 2 : 0)) / rows,
    ]),
  );
  const gap = 0.012 + 0.014 * (quay.rough ? 1 : 0);
  for (let j = 0; j < rows; j++) {
    const shift = quay.rough ? 0 : (j % 2) * 0.5;
    for (let i = -(shift ? 1 : 0); i < cols; i++) {
      let q;
      if (quay.rough)
        q = [
          knots[j][i],
          knots[j][i + 1],
          knots[j + 1][i + 1],
          knots[j + 1][i],
        ];
      else {
        const u = max(0, (i + shift) / cols),
          v = min(1, (i + shift + 1) / cols);
        if (v - u < 0.02) continue;
        q = [
          [u, j / rows],
          [v, j / rows],
          [v, (j + 1) / rows],
          [u, (j + 1) / rows],
        ];
      }
      const mid = [0, 1].map((k) => q.reduce((n, v) => n + v[k], 0) / 4),
        sink = 0.012 * g.random();
      g.face(
        ...q.map(([s, t]) => {
          const ds = mid[0] - s,
            dt = mid[1] - t;
          const v = spot(
            s + Math.sign(ds) * min(Math.abs(ds), gap / wide),
            t + Math.sign(dt) * min(Math.abs(dt), gap / deep),
          );
          return [v[0], v[1] - sink, v[2]];
        }),
        MAT.coping,
        paving,
        { shade: 0.8 + 0.3 * g.random(), u: 9 * g.random() },
      );
    }
  }
  quay.walls.forEach((wall, i) => {
    if (wall) raise(g, wall, f.sides[i], p[i], p[(i + 1) % 4], 50 + 23 * i);
  });
  return g.finish();
}

// Courses of sandstone across an old lane, with a gutter of stones on edge down
// its middle. Feet have rounded the corners and sunk some of them.
const greys = [0x8b867d, 0x969085, 0x7f7b74, 0x8f8778, 0x9b9487, 0x86827c];
function lane(g, spot, wide, deep, tile) {
  const stone = (s0, s1, t0, t1, gap, sink) => {
    const cut = min(
        0.008 + 0.03 * g.random() ** 2,
        (s1 - s0) * wide * 0.2,
        (t1 - t0) * deep * 0.2,
      ),
      a = s0 + gap / wide,
      b = s1 - gap / wide,
      c = t0 + gap / deep,
      d = t1 - gap / deep,
      tip = () => 0.004 * g.random(),
      at = (s, t) => {
        const v = spot(s, t);
        return [v[0], v[1] - sink - tip(), v[2]];
      },
      u = cut / wide,
      w = cut / deep,
      tint = {
        shade: 0.74 + 0.4 * g.random(),
        u: 9 * g.random(),
      },
      col = greys[Math.floor(greys.length * g.random())],
      // Eight corners: a slab and its two clipped ends.
      q = [
        at(a + u * g.random(), c),
        at(b - u * g.random(), c),
        at(b, c + w),
        at(b, d - w),
        at(b - u * g.random(), d),
        at(a + u * g.random(), d),
        at(a, d - w),
        at(a, c + w),
      ];
    g.face(q[7], q[2], q[3], q[6], MAT.coping, col, tint);
    g.face(q[0], q[1], q[2], q[7], MAT.coping, col, tint);
    g.face(q[6], q[3], q[4], q[5], MAT.coping, col, tint);
  };
  const middle = 0.5,
    drain = 0.17 / wide;
  for (const [from, to] of [
    [0, middle - drain],
    [middle + drain, 1],
  ])
    for (let t = 0; t < 0.999;) {
      const row = (tile * (0.75 + 0.5 * g.random())) / deep,
        next = 1 - t - row < (0.5 * tile) / deep ? 1 : t + row;
      for (let s = from; s < to - 1e-4;) {
        const long = (tile * (0.9 + 1.1 * g.random())) / wide,
          end = to - s - long < (0.6 * tile) / wide ? to : s + long;
        stone(s, end, t, next, 0.006 + 0.008 * g.random(), 0.01 * g.random());
        s = end;
      }
      t = next;
    }
  const bits = max(1, round(deep / 0.12));
  for (let i = 0; i < bits; i++)
    stone(
      middle - drain,
      middle + drain,
      i / bits,
      (i + 1) / bits,
      0.007,
      0.012 + 0.008 * g.random(),
    );
}

// A wall under one side, and what stands on it.
function raise(g, wall, side, a, b, shift) {
  const { dx, dz, long } = side,
    { foot, arches = [], top = 0, rail = 0 } = wall,
    nx = -dz,
    nz = dx,
    y = (u) => a[1] + ((b[1] - a[1]) * u) / long,
    at = (u, h, out) => [a[0] + dx * u + nx * out, h, a[2] + dz * u + nz * out],
    lower = min(a[1], b[1]) - 0.06;
  arcade(g, at, {
    from: 0,
    to: long,
    foot,
    top: lower,
    arches,
    deep: wall.deep ?? 4,
    tint: stone,
  });
  // A slab of wall between two heights that follow the slope.
  const strip = (u, v, h0, h1, out, back, m, col, shade = 1) => {
    const q = (s, h, o) => at(s, y(s) + h, o),
      put = (list, along) =>
        g.face(...list, m, col, {
          shade,
          id: 1,
          mapAt: along,
        }),
      tall = h1 - h0,
      map = [
        [shift + u, 2 + h0],
        [shift + v, 2 + h0],
        [shift + v, 2 + h0 + tall],
        [shift + u, 2 + h0 + tall],
      ];
    put([q(u, h0, out), q(v, h0, out), q(v, h1, out), q(u, h1, out)], map);
    put([q(v, h0, back), q(u, h0, back), q(u, h1, back), q(v, h1, back)], map);
    put(
      [q(u, h1, out), q(v, h1, out), q(v, h1, back), q(u, h1, back)],
      [
        [shift + u, 0],
        [shift + v, 0],
        [shift + v, out - back],
        [shift + u, out - back],
      ],
    );
    put([q(v, h0, out), q(v, h0, back), q(v, h1, back), q(v, h1, out)], map);
    put([q(u, h0, back), q(u, h0, out), q(u, h1, out), q(u, h1, back)], map);
  };
  if (Math.abs(a[1] - b[1]) > 0.03)
    g.face(
      at(0, lower, 0),
      at(long, lower, 0),
      at(long, b[1], 0),
      at(0, a[1], 0),
      MAT.masonry,
      stone,
      {
        id: 1,
        mapAt: [
          [shift, lower - foot],
          [shift + long, lower - foot],
          [shift + long, b[1] - foot],
          [shift, a[1] - foot],
        ],
      },
    );
  const high = [0.06, 0.42, 0.92][top],
    thick = [0.34, 0.42, 0.44][top];
  if (top) strip(0, long, -0.1, high, 0.0, -thick, MAT.masonry, stone);
  if (top === 2) {
    // Bricks on edge, one by one, none quite like the next.
    const n = max(1, round(long / 0.088)),
      run = long / n;
    for (let i = 0; i < n; i++) {
      const s = 0.01 + 0.02 * g.random(),
        h = high + 0.085 + 0.022 * (g.random() - 0.5);
      strip(
        i * run + s * 0.4,
        (i + 1) * run - s * 0.5,
        high - 0.02,
        h,
        0.045 + 0.018 * g.random(),
        -thick - 0.03,
        MAT.masonry,
        brick,
        0.74 + 0.5 * g.random(),
      );
    }
  } else {
    const n = max(1, round(long / 1.15));
    for (let i = 0; i < n; i++)
      strip(
        (long * i) / n + 0.005,
        (long * (i + 1)) / n - 0.005,
        high - 0.1,
        high + 0.05,
        0.05,
        -thick,
        MAT.coping,
        cast,
        0.84 + 0.24 * g.random(),
      );
  }
  if (rail) {
    const back = -thick - (top ? 0.12 : -0.2),
      tall = 1.02,
      n = max(1, ceil(long / 1.5)),
      q = (u, h) => at(u, y(u) + h, back);
    for (let i = 0; i <= n; i++) {
      const u = min(long - 0.03, max(0.03, (long * i) / n));
      g.rod(q(u, -0.05), q(u, tall), 0.034, MAT.metal, iron, 6);
    }
    for (const h of [tall, 0.72, 0.42])
      g.rod(
        q(0, h),
        q(long, h),
        h === tall ? 0.048 : 0.026,
        MAT.steel,
        iron,
        h === tall ? 8 : 6,
      );
  }
}

export function castQuays(quays, known, shade) {
  return (quays ?? []).map((quay, i) => {
    const id = "banchina-" + i,
      key = JSON.stringify(quay);
    for (const { x, z, dx, dz, long } of survey(quay).sides)
      shade?.(
        x + (dx * long) / 2,
        z + (dz * long) / 2,
        long / 2,
        0.35,
        0.35,
        Math.atan2(-dz, dx),
      );
    return {
      h: { id, x: 0, z: 0, angle: 0, w: 1, d: 1, stair: true },
      y: 0,
      key,
      mesh: known?.[id] === key ? null : build(quay, 7013 + 37 * i),
    };
  });
}
