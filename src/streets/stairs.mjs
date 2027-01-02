// Stairs that go down a slope: flights cast in place between landings, cut into
// the ground where it stands higher; over a drop they are a thin slab, and a fin
// under each landing carries them.
// A stair is a list of landings, [x, y, z] in the world, and its width; a flight
// runs between two of them, or a level walk when they are equally high.
import { joinery, MAT } from "../buildings/joinery.mjs";
const { hypot, atan2, max, min, abs, round, floor, ceil, PI, cos, sin } = Math;

export const stairLimit = 16;
const RISE = 0.17,
  // How thick a slab is, and how far down a flank still stands on the ground.
  SLAB = 0.26,
  NEAR = 1;
const cast = 0xa89d8b,
  grey = 0x9a8f80,
  pale = 0xbbb09d,
  dark = 0x23211f,
  amber = 0xffa14e;

// Oriented rectangles with a height at each end, in walking order.
const laid = new WeakMap();
export function pieces(stair) {
  let list = laid.get(stair);
  if (list) return list;
  list = [];
  const { points, width: w } = stair;
  const way = (i) => {
    const [a, , b] = points[i],
      [c, , d] = points[i + 1];
    const l = hypot(c - a, d - b);
    return [(c - a) / l, (d - b) / l, l];
  };
  points.forEach(([x, y, z], i) => {
    const [ux, uz] = way(min(i, points.length - 2));
    // The last landing is a place to stay.
    const side = i === points.length - 1 ? (stair.foot ?? w) : w;
    const push = (side - w) / 2;
    list.push({
      x: x + ux * push,
      z: z + uz * push,
      ux,
      uz,
      half: side / 2,
      wide: side / 2,
      y0: y,
      y1: y,
      steps: 0,
      rest: i,
    });
    if (i === points.length - 1) return;
    const [, y1] = points[i + 1],
      [, , l] = way(i),
      long = l - w;
    if (long < 0.05) return;
    list.push({
      x: x + (ux * l) / 2,
      z: z + (uz * l) / 2,
      ux,
      uz,
      half: long / 2,
      wide: w / 2,
      y0: y,
      y1,
      steps: abs(y - y1) < 0.03 ? 0 : max(1, round(abs(y - y1) / RISE)),
    });
  });
  laid.set(stair, list);
  return list;
}

// How high the ground, or a rock lying on it, may come at a point.
function under(stairs, x, z, gap, grade) {
  let top = Infinity;
  for (const stair of stairs)
    for (const p of pieces(stair)) {
      const dx = x - p.x,
        dz = z - p.z,
        a = dx * p.ux + dz * p.uz,
        b = dx * p.uz - dz * p.ux;
      const away = hypot(max(0, abs(a) - p.half), max(0, abs(b) - p.wide));
      if (away > 6) continue;
      const t = min(1, max(0, (a / p.half + 1) / 2));
      top = min(
        top,
        p.y0 + (p.y1 - p.y0) * t - gap + grade * max(0, away - 0.25),
      );
    }
  return top;
}
export const cutting = (s, x, z) =>
  s.stairs?.length ? under(s.stairs, x, z, 0.45, 3) : Infinity;
export const clearance = (s, x, z) =>
  s.stairs?.length ? under(s.stairs, x, z, 0.24, 3) : Infinity;
export function onStairs(stairs) {
  if (!stairs?.length) return () => false;
  const all = stairs.flatMap(pieces);
  return (x, z, r = 0) =>
    all.some((p) => {
      const dx = x - p.x,
        dz = z - p.z;
      return (
        abs(dx * p.ux + dz * p.uz) < p.half + r &&
        abs(dx * p.uz - dz * p.ux) < p.wide + r
      );
    });
}

function build(stair, ground, seed) {
  const g = joinery(seed),
    list = pieces(stair),
    lit = stair.lit !== 0;
  const { metal, glow, steel } = MAT,
    concrete = stair.stone ? MAT.masonry : MAT.boarded,
    step = stair.stone ? MAT.coping : MAT.step,
    boardwalk = stair.stone ? MAT.coping : MAT.boardwalk;
  // A wall down to the ground, in boards; it stands on what it finds.
  // a and b are places along the flight, side which of its two flanks.
  const drop = (p, a, b) => {
    const at = (u, v) =>
      ground(p.x + p.ux * u - p.uz * v, p.z + p.uz * u + p.ux * v);
    return at(a, b);
  };
  const boards = (p, u0, u1, v, out, top0, top1, under = null) => {
    const n = max(1, round((u1 - u0) / 0.3));
    for (let i = 0; i < n; i++) {
      const a = u0 + ((u1 - u0) * i) / n,
        b = u0 + ((u1 - u0) * (i + 1)) / n,
        s = top0 + ((top1 - top0) * i) / n,
        t = top0 + ((top1 - top0) * (i + 1)) / n,
        soil = min(drop(p, a, v), drop(p, b, v)),
        hung = under == null || min(s, t) - soil < NEAR ? null : under;
      if (soil - 0.5 > min(s, t) - 0.02) continue;
      const low = hung == null ? soil - 0.5 : hung(a),
        far = hung == null ? soil - 0.5 : hung(b);
      const e = v + out * 0.012 * g.random(),
        q = [
          [a, low, e],
          [b, far, e],
          [b, t, e],
          [a, s, e],
        ];
      g.face(...(out > 0 ? q : [q[1], q[0], q[3], q[2]]), concrete, cast, {
        shade: 0.86 + 0.2 * g.random(),
      });
    }
  };
  // Across the way, at one end of a piece.
  const end = (p, u, out, top) => {
    const n = max(1, round((2 * p.wide) / 0.3));
    for (let i = 0; i < n; i++) {
      const a = p.wide * ((2 * i) / n - 1),
        b = p.wide * ((2 * (i + 1)) / n - 1),
        soil = min(drop(p, u, a), drop(p, u, b)),
        foot = top - soil < NEAR ? soil - 0.5 : top - SLAB;
      if (soil - 0.5 > top - 0.02) continue;
      const q = [
        [u, foot, b],
        [u, foot, a],
        [u, top, a],
        [u, top, b],
      ];
      g.face(...(out > 0 ? q : [q[1], q[0], q[3], q[2]]), concrete, cast, {
        shade: 0.86 + 0.2 * g.random(),
      });
    }
  };
  // A kerb with a rail above it, along the edge that looks into the drop.
  const guard = (from, to) => {
    const long = hypot(to[0] - from[0], to[2] - from[2]),
      mix = (t, h) => [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t + h,
        from[2] + (to[2] - from[2]) * t,
      ];
    if (long < 0.3) return;
    const n = max(1, ceil(long / 1.5));
    for (let i = 0; i <= n; i++) {
      const t = min(0.985, max(0.015, i / n));
      g.rod(mix(t, -0.1), mix(t, 0.95), 0.028, metal, dark, 6);
    }
    g.rod(mix(0, 0.95), mix(1, 0.95), 0.045, steel, 0x6f6a62, 8);
    for (const h of [0.27, 0.5, 0.73])
      g.rod(mix(0, h), mix(1, h), 0.011, steel, 0x9a9894, 5);
  };

  const rests = list.filter((p) => p.rest != null);
  list.forEach((p, order) => {
    const yaw = atan2(-p.uz, p.ux);
    // A deep drop on one side asks for a rail there.
    const deep = (v, u = 0) =>
      min(p.y0, p.y1) - drop(p, u, v + 0.7 * Math.sign(v)) > 0.7;
    g.at(p.x, 0, p.z, yaw, () => {
      const { half, wide, y0, y1, steps } = p;
      if (!steps) {
        const lip = 0.03;
        g.box(
          0,
          y0 - 0.09,
          0,
          2 * (half + (p.rest == null ? 0.01 : lip)),
          0.18,
          2 * (wide + lip),
          concrete,
          pale,
        );
        g.face(
          [-half, y0 + 0.004, wide],
          [half, y0 + 0.004, wide],
          [half, y0 + 0.004, -wide],
          [-half, y0 + 0.004, -wide],
          boardwalk,
          grey,
        );
        const flat = () => y0 - 0.17 - SLAB;
        g.face(
          [-half, flat(), -wide],
          [half, flat(), -wide],
          [half, flat(), wide],
          [-half, flat(), wide],
          concrete,
          cast,
        );
        // The fin that carries it, wider at the foot; of stone, it is a pier.
        const soil = min(drop(p, 0, 0), drop(p, -half, 0), drop(p, half, 0));
        if (p.rest != null && flat() - soil > NEAR - 0.6) {
          const T = stair.stone ? 0.72 * half : 0.16,
            a = 0.62 * wide,
            b = min(1.25 * wide, a + 0.12 * (flat() - soil)),
            lo = soil - 0.6,
            hi = flat();
          const c = (x, y, z) => [x, y, z];
          g.face(
            c(T, lo, b),
            c(T, lo, -b),
            c(T, hi, -a),
            c(T, hi, a),
            concrete,
            cast,
          );
          g.face(
            c(-T, lo, -b),
            c(-T, lo, b),
            c(-T, hi, a),
            c(-T, hi, -a),
            concrete,
            cast,
          );
          g.face(
            c(-T, lo, b),
            c(T, lo, b),
            c(T, hi, a),
            c(-T, hi, a),
            concrete,
            cast,
          );
          g.face(
            c(T, lo, -b),
            c(-T, lo, -b),
            c(-T, hi, -a),
            c(T, hi, -a),
            concrete,
            cast,
          );
        }
        for (const s of [-1, 1])
          boards(p, -half, half, s * wide, s, y0 - 0.17, y0 - 0.17, flat);
        for (const s of [-1, 1]) end(p, s * half, s, y0 - 0.17);
      } else {
        const n = steps,
          rise = (y0 - y1) / n,
          run = (2 * half) / max(1, n - 1);
        // The belly of the slab follows the flight.
        const belly = (u) =>
          y0 - rise - ((u + half) / run) * rise - SLAB - 0.02;
        g.face(
          [-half, belly(-half), -wide],
          [half, belly(half), -wide],
          [half, belly(half), wide],
          [-half, belly(-half), wide],
          concrete,
          cast,
        );
        for (let i = 0; i < n; i++) {
          const a = -half + i * run,
            top = y0 - (i + 1) * rise,
            chip = 0.94 + 0.1 * g.random();
          // The riser, washed by the strip under the nosing above it: v is how
          // far the light has come.
          g.face(
            [a, top, wide],
            [a, top, -wide],
            [a, top + rise, -wide],
            [a, top + rise, wide],
            step,
            pale,
            { shade: chip, v: -rise, height: rise },
          );
          if (lit)
            g.box(
              a + 0.012,
              top + rise - 0.035,
              0,
              0.018,
              0.014,
              2 * wide - 0.16,
              glow,
              amber,
            );
          if (i === n - 1) break;
          g.face(
            [a, top, wide],
            [a + run + 0.025, top, wide],
            [a + run + 0.025, top, -wide],
            [a, top, -wide],
            step,
            pale,
            {
              shade: chip,
              mapAt: [
                [0, -rise],
                [0, -rise - run],
                [2 * wide, -rise - run],
                [2 * wide, -rise],
              ],
            },
          );
          g.face(
            [a + run + 0.025, top - 0.045, wide],
            [a + run + 0.025, top - 0.045, -wide],
            [a + run + 0.025, top, -wide],
            [a + run + 0.025, top, wide],
            concrete,
            pale,
            { shade: 0.92 * chip },
          );
          for (const s of [-1, 1])
            boards(p, a, a + run, s * wide, s, top, top, belly);
        }
      }
      // Rails, but never across the way in or out.
      if (steps || p.rest == null) {
        for (const s of [-1, 1])
          if (deep(s * wide, 0.3 * half) || deep(s * wide, -0.3 * half))
            guard(
              [-half, y0, s * (wide - 0.06)],
              [half, y1, s * (wide - 0.06)],
            );
      } else {
        const inset = 0.06,
          open = [];
        for (const q of [
          list[order - 1],
          list[order + 1],
          rests[p.rest - 1],
          rests[p.rest + 1],
        ]) {
          if (!q) continue;
          const dx = q.x - p.x,
            dz = q.z - p.z,
            u = dx * p.ux + dz * p.uz,
            v = -dx * p.uz + dz * p.ux;
          open.push(
            abs(u) > abs(v) ? (u > 0 ? "+u" : "-u") : v > 0 ? "+v" : "-v",
          );
        }
        const h = half - inset,
          k = wide - inset;
        for (const [name, a, b, u, v] of [
          ["+u", [h, y0, -k], [h, y0, k], half + 0.7, 0],
          ["-u", [-h, y0, -k], [-h, y0, k], -half - 0.7, 0],
          ["+v", [-h, y0, k], [h, y0, k], 0, wide + 0.7],
          ["-v", [-h, y0, -k], [h, y0, -k], 0, -wide - 0.7],
        ])
          if (!open.includes(name) && y0 - drop(p, u, v) > 0.7) guard(a, b);
      }
    });
  });
  return g.finish();
}

// Entries of the same shape as a house's, so that one mesh and one material
// serve both.
export function castStairs(stairs, ground, shade, known) {
  return (stairs ?? []).map((stair, i) => {
    const id = "scala-" + i,
      feet = [];
    for (const p of pieces(stair)) {
      for (const u of [-0.8, 0, 0.8])
        for (const v of [-1, 0, 1])
          feet.push(
            round(
              50 *
                ground(
                  p.x + p.ux * u * p.half - p.uz * v * p.wide,
                  p.z + p.uz * u * p.half + p.ux * v * p.wide,
                ),
            ),
          );
      const turn = atan2(-p.uz, p.ux);
      shade?.(p.x, p.z, p.half + 0.45, 0.55, p.wide + 0.45, turn);
    }
    const key = JSON.stringify([stair, feet]);
    return {
      h: { id, x: 0, z: 0, angle: 0, stair: true },
      y: 0,
      key,
      mesh: known?.[id] === key ? null : build(stair, ground, 977 + 31 * i),
    };
  });
}
