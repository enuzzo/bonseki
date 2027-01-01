// Fields cut into a steep hill, as the vineyards above the Ligurian sea: the slope
// becomes steps, and a wall of stones laid without mortar holds each of them.
//   fields   { from, tall, share }: the height of the first step, and of each one,
//            and how much of the hill is still worked, 1 for all of it; the rest
//            went back to scrub and is a slope again
// `stepped` shapes the ground; `castDrystone` follows the edge of every step and
// builds its wall there, leaving it out where a house, a lane or a line stands.
import { joinery, MAT } from "../buildings/joinery.mjs";
import { groundNoise } from "../land/landform.mjs";
const { abs, floor, hypot, max, min, round } = Math;

const ease = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const drift = (x, z, seed) => 0.35 * groundNoise(x * 0.16, z * 0.16, seed + 12);
// The part of a step that is level, and what is left of its slope.
const LEVEL = 0.74,
  TILT = 0.42;

// 1 where somebody still keeps the steps, 0 where the hill took them back.
export function kept({ share = 1 }, x, z, seed) {
  if (share >= 1) return 1;
  const n =
    groundNoise(x * 0.045 + 3, z * 0.06, seed + 29) +
    0.25 * groundNoise(x * 0.17, z * 0.17, seed + 30);
  return ease(-0.06, 0.06, n - 0.95 * (0.5 - share));
}

export function stepped({ from, tall, share }, x, z, y, seed) {
  if (y < from) return y;
  const whole = kept({ share }, x, z, seed);
  if (!whole) return y;
  const t = (y - from) / tall + drift(x, z, seed),
    k = floor(t);
  return (
    y +
    whole *
      ease(from, from + 1.5, y) *
      tall *
      (1 - TILT) *
      (k + ease(LEVEL, 1, t - k) - t)
  );
}
// Which wall a height belongs to: a whole number half way up each of them.
const rung = ({ from, tall }, x, z, y, seed) => {
  const d = drift(x, z, seed),
    half = (1 + LEVEL) / 2;
  // stepped() turned round, at the middle of a riser.
  return (
    (y - from) / tall +
    d * TILT +
    d * (1 - TILT) -
    TILT * half -
    0.5 * (1 - TILT)
  );
};

// The lines where a field of numbers on a grid is whole, each walked with the
// higher ground on its left.
function contours(value, nx, nz) {
  const next = new Map(),
    fed = new Set(),
    points = [],
    names = new Map();
  const cross = (i, j, k, l, level) => {
    const a = value[j * nx + i],
      b = value[l * nx + k];
    if (a >= level === b >= level) return -1;
    const flip = j * nx + i > l * nx + k,
      key = (flip ? [k, l, i, j] : [i, j, k, l]).join() + "/" + level;
    let n = names.get(key);
    if (n === undefined) {
      const t = (level - a) / (b - a);
      names.set(key, (n = points.length));
      points.push([i + (k - i) * t, j + (l - j) * t, level]);
    }
    return n;
  };
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++)
      for (const t of [
        [i, j, i, j + 1, i + 1, j],
        [i + 1, j + 1, i + 1, j, i, j + 1],
      ]) {
        const v = [0, 2, 4].map((n) => value[t[n + 1] * nx + t[n]]);
        if (v.some((n) => !(n > -0.6))) continue;
        for (
          let level = max(0, floor(min(...v)) + 1);
          level <= max(...v);
          level++
        ) {
          let start = -1,
            end = -1;
          for (let n = 0; n < 3; n++) {
            const m = (n + 1) % 3,
              p = cross(t[2 * n], t[2 * n + 1], t[2 * m], t[2 * m + 1], level);
            if (p < 0) continue;
            if (v[n] >= level) start = p;
            else end = p;
          }
          if (start < 0 || end < 0 || start === end) continue;
          next.set(start, end);
          fed.add(end);
        }
      }
  const lines = [],
    seen = new Set();
  const walk = (n) => {
    const line = [];
    while (n !== undefined && !seen.has(n)) {
      seen.add(n);
      line.push(points[n]);
      n = next.get(n);
    }
    if (line.length > 3) lines.push(line);
  };
  for (const n of next.keys()) if (!fed.has(n)) walk(n);
  for (const n of next.keys()) walk(n);
  return lines;
}

// The edge of every step, a metre at a time: where it is, which way is down, and
// the height of the ground below and above.
export function terraces(s, p, ground, blocked) {
  const { fields } = s;
  if (!fields) return [];
  const pitch = 0.6,
    nx = round(p.width / pitch) + 1,
    nz = round(p.length / pitch) + 1,
    X = (i) => (i / (nx - 1)) * p.width - p.hx,
    Z = (j) => (j / (nz - 1)) * p.length - p.hz,
    value = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = X(i),
        z = Z(j);
      const a = x - (s.offset ?? 0);
      value[j * nx + i] =
        kept(fields, a, z, s.seed) > 0.5
          ? rung(fields, a, z, ground(x, z), s.seed)
          : NaN;
    }
  const runs = [];
  for (const line of contours(value, nx, nz)) {
    let run = [];
    const close = () => {
      if (run.length > 3) runs.push(run);
      run = [];
    };
    // Rounded a little, and read every metre.
    const q = line.map((_, n) => {
      const at = (k) => line[min(line.length - 1, max(0, k))],
        mean = (c) =>
          (at(n - 2)[c] +
            2 * at(n - 1)[c] +
            3 * at(n)[c] +
            2 * at(n + 1)[c] +
            at(n + 2)[c]) /
          9;
      return [X(mean(0)), Z(mean(1))];
    });
    let gone = 1e9;
    for (let n = 1; n < q.length - 1; n++) {
      gone += hypot(q[n][0] - q[n - 1][0], q[n][1] - q[n - 1][1]);
      if (gone < 0.85) continue;
      gone = 0;
      const [x, z] = q[n],
        dx = q[n + 1][0] - q[n - 1][0],
        dz = q[n + 1][1] - q[n - 1][1],
        l = hypot(dx, dz) || 1,
        // Downhill.
        u = -dz / l,
        v = dx / l,
        side = ground(x + u, z + v) < ground(x - u, z - v) ? 1 : -1,
        a = side * u,
        b = side * v;
      const low = ground(x + 0.85 * a, z + 0.85 * b),
        high = ground(x - 0.75 * a, z - 0.75 * b);
      if (
        high - low < 0.55 ||
        high - low > 2.9 ||
        p.margin(x, z) < 0.5 ||
        blocked(x + 0.3 * a, z + 0.3 * b, 0.55)
      ) {
        close();
        continue;
      }
      // Here and there the wall has come down, and the bank has grown over.
      const fallen = groundNoise(x * 0.085, z * 0.085, s.seed + 77) > 0.1;
      run.push([x, z, a, b, low, high, fallen]);
    }
    close();
  }
  return runs;
}

const stone = 0x8d8472,
  cap = 0x9a917d;

export function castDrystone(s, p, runs, known, shade) {
  const { fields } = s;
  if (!runs.length) return [];
  const id = "muretti",
    key = JSON.stringify([
      fields,
      p.width,
      p.length,
      runs.length,
      runs
        .flat()
        .reduce(
          (t, r) => (t * 31 + round(100 * (r[0] + r[1] + r[4] + r[5]))) | 0,
          7,
        ),
    ]);
  if (known?.[id] === key)
    return [
      {
        h: { id, x: 0, z: 0, angle: 0, w: 1, d: 1, stair: true },
        y: 0,
        key,
        mesh: null,
      },
    ];
  const g = joinery(9311);
  for (const run of runs) {
    let along = 40 * g.random();
    const posts = run.map(([x, z, a, b, low, high]) => {
      const out = 0.42 + 0.06 * (g.random() - 0.5),
        top = high + 0.1 + 0.12 * g.random(),
        lean = 0.1 * (top - low);
      return {
        foot: [x + (out + lean) * a, low - 0.35, z + (out + lean) * b],
        top: [x + out * a, top, z + out * b],
        back: [x + (out - 0.42) * a, top - 0.02, z + (out - 0.42) * b],
      };
    });
    for (let n = 1; n < posts.length; n++) {
      if (run[n][6] && run[n - 1][6]) continue;
      // Whoever looks at the wall from below has its first post on the left.
      let i = posts[n - 1],
        j = posts[n];
      const ax = j.top[0] - i.top[0],
        az = j.top[2] - i.top[2],
        facing = -az * (i.top[0] - i.back[0]) + ax * (i.top[2] - i.back[2]);
      if (facing < 0) [i, j] = [j, i];
      const long = hypot(ax, az),
        from = facing < 0 ? -along - long : along;
      along += long;
      g.face(i.foot, j.foot, j.top, i.top, MAT.masonry, stone, {
        id: 1,
        shade: 0.9 + 0.16 * g.random(),
        mapAt: [
          [from, i.foot[1]],
          [from + long, j.foot[1]],
          [from + long, j.top[1]],
          [from, i.top[1]],
        ],
      });
      g.face(i.top, j.top, j.back, i.back, MAT.masonry, cap, {
        id: 1,
        mapAt: [
          [from, 0],
          [from + long, 0],
          [from + long, 0.42],
          [from, 0.42],
        ],
      });
      shade?.(
        (i.foot[0] + j.foot[0]) / 2,
        (i.foot[2] + j.foot[2]) / 2,
        long / 2 + 0.2,
        0.35,
        0.4,
        Math.atan2(-az, ax),
      );
    }
  }
  return [
    {
      h: { id, x: 0, z: 0, angle: 0, w: 1, d: 1, stair: true },
      y: 0,
      key,
      mesh: g.finish(),
    },
  ];
}
