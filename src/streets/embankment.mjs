// The two walls of a canal and what stands on them: coursed blocks with a
// slight batter, a coping, the railing, lanterns, weep holes and ivy. They
// follow the course of the canal, not a street, so a road can end or cross.
import { plantBed, runsOf } from "./canal-bed.mjs";
import { plate } from "../land/plate.mjs";
import { MAT } from "../buildings/joinery.mjs";
import { beside, canal } from "../land/canal.mjs";
import { chain, roadArea } from "./ways.mjs";
import { hashCell } from "../land/landform.mjs";
import { festoon } from "./bonbori.mjs";
import { culvert, headwall, wallAt } from "./culvert.mjs";
const { max, min, abs, ceil, floor, round, sin, atan2, hypot } = Math;

const blocks = [0xaeaba0, 0x9f9a8e, 0xb9b3a6, 0x928f86, 0xa89f8a, 0xc0bbaf];
// Things modelled in src/props/railings. Made two metres long, front to the
// street: cobalt on one bank, as on the bridges of the Meguro, dark bronze on
// the other.
const BAY = 2,
  LIP = 0.07; // the coping over the street
const railing = {
  [-1]: { bay: "rail_blue", post: "rail_end" },
  1: { bay: "rail_brown", post: "rail_end_stone" },
};
// Offset towards the water is positive.
const place = (p, side, w, y) => [
  p.x - side * p.dz * w,
  y,
  p.z + side * p.dx * w,
];

// The line of one wall, and how high the street behind it is.
const bank = (side, plane) =>
  chain(
    { points: beside(side * canal.half, plane), width: 0.4, paving: 3 },
    undefined,
    plane,
  );
// Turned so that the back of a thing is to the water.
const facing = (p, side) => atan2(side * p.dz, -side * p.dx);
const crest = (q, side, bed) => {
  const [x, , z] = place(q[round(q.length / 2)], side, -1.2, 0);
  return bed(x, z);
};

function masonry(g, q, side, top, sea) {
  const height = top - (sea + canal.bed) + 0.25,
    course = 0.352,
    rows = ceil(height / course);
  const length = q.at(-1).at;
  const station = (at) => q[max(0, min(q.length - 1, round(at / q[1].at)))];
  const piece = (from, to, y, h, face, depth, m, c, shade) => {
    const a = station(from),
      b = station(to),
      p = place(a, side, face, y),
      r = place(b, side, face, y);
    const len = hypot(r[0] - p[0], r[2] - p[2]);
    if (len < 0.06) return;
    g.at(
      (p[0] + r[0]) / 2,
      y,
      (p[2] + r[2]) / 2,
      atan2(r[0] - p[0], r[2] - p[2]),
      () =>
        g.box(
          side * depth * 0.5,
          0,
          0,
          depth,
          h,
          len - 0.012,
          m,
          c,
          shade,
          // Metres along the wall; from the coping, 0, to the water, 1.
          m === MAT.quay
            ? ([, v, w]) => [(from + to) / 2 + w, (top - y - v) / (top - sea)]
            : null,
        ),
    );
  };
  for (let at = 0; at < length; at += 1.4)
    piece(
      at,
      min(length, at + 1.42),
      top - height / 2 - 0.12,
      height,
      -0.06,
      0.5,
      MAT.concrete,
      0x3f3d38,
      0.8,
    );
  for (let row = 0; row < rows; row++) {
    const y = top - 0.16 - (row + 0.5) * course,
      out = 0.021 * row;
    for (let at = row % 2 ? -0.36 : 0, j = 0; at < length; at += 0.72, j++) {
      const n = (row * 7 + j * 5 + floor(at * 0.31)) % blocks.length;
      const proud = 0.014 * sin(j * 9.17 + row * 2.7);
      piece(
        max(0, at),
        min(length, at + 0.72),
        y,
        course - 0.012,
        out + proud,
        0.34,
        MAT.quay,
        blocks[n],
        1.02 - 0.014 * row,
      );
      if (row === 4 && j % 9 === 4) {
        const p = station(at + 0.36);
        g.object(
          "pipe_mouth",
          ...place(p, side, out + 0.03, y),
          facing(p, side),
        );
      }
    }
  }
  // Flagstones behind the coping cover the slope of the ground underneath.
  for (let at = 0, j = 0; at < length; at += 0.86, j++)
    piece(
      at,
      min(length, at + 0.86),
      top - 0.07,
      0.19,
      -0.42,
      0.66,
      MAT.cutStone,
      blocks[(j * 7 + 2) % 6],
      0.94,
    );
  bays(length, (from, to) => {
    const [a, b] = [from, to].map((at) =>
      place(station(at), side, -0.15, top + LIP - 0.22),
    );
    // Its nose looks at the water.
    g.bay("coping", ...(side > 0 ? [a, b] : [b, a]), BAY);
  });
}

// Whole bays over a length, each a little longer or shorter than it was made.
function bays(length, lay) {
  const n = max(1, round(length / BAY));
  for (let i = 0; i < n; i++)
    lay((length * i) / n, (length * (i + 1)) / n, i, n);
}

// What the city has fixed to a wall: ladders for whoever falls in, with a ring
// beside them, and the mouths of the drains. The ivy is cut back around them.
function fittings(s, side, q, plane) {
  const crossing = roadArea(s.paths ?? [], plane),
    { face } = culvert(plane),
    out = [];
  for (let i = 0, at = side > 0 ? 13 : 21; at < q.at(-1).at - 4; i++) {
    const p = q[round(at / q[1].at)],
      [x, , z] = place(p, side, -0.19, 0);
    if (!crossing(x, z, 1.4) && abs(z) < face - 2)
      out.push({ at, p, kind: i % 3 === 1 ? "ladder" : "culvert" });
    at += 11 + (hashCell(i, side + 2, s.seed + 19) % 70) / 10;
  }
  return out;
}

// A railing along a run of stations. `ends` says where a street cuts it off:
// there it leans on a post of stone.
function fence(g, run, side, top, foot, ends = [false, false], rings = []) {
  if (run.length < 2) return;
  const { bay, post } = railing[side],
    inset = -0.19,
    y = top + LIP;
  const line = run.map((p) => place(p, side, inset, y)),
    far = [0];
  for (let i = 1; i < line.length; i++)
    far.push(
      far[i - 1] +
        hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]),
    );
  const at = (d) => {
    let i = 1;
    while (i < far.length - 1 && far[i] < d) i++;
    const t = max(0, min(1, (d - far[i - 1]) / (far[i] - far[i - 1])));
    return {
      p: run[t < 0.5 ? i - 1 : i],
      point: line[i - 1].map((v, k) => v + (line[i][k] - v) * t),
    };
  };
  const POST = 0.6,
    from = ends[0] ? POST : 0,
    length = far.at(-1) - from - (ends[1] ? POST : 0);
  if (length < 0.7) return;
  ends.forEach((on, k) => {
    if (!on) return;
    const { p, point } = at(k ? far.at(-1) - POST / 2 : POST / 2);
    g.object(post, ...point, facing(p, side));
    foot(point[0], point[2], 0.3, 0.7, 0.2);
  });
  const poles = [];
  bays(length, (a, b, i, n) => {
    const [u, v] = [at(from + a), at(from + b)],
      n8 = hashCell(floor(u.point[0] * 8), floor(u.point[2] * 8), 23) % 7;
    // One in seven has had an accident.
    g.bay(
      n8 ? bay : bay + "_b",
      ...(side > 0 ? [v.point, u.point] : [u.point, v.point]),
      BAY,
    );
    foot(u.point[0], u.point[2], 0.14, 0.55, 0.12);
    if (i % 3 === 1 || (n < 3 && i === 0)) {
      const { p, point } = at(from + (a + b) / 2);
      g.object("lantern_pole", ...point, facing(p, side));
      poles.push({ p, point, d: from + (a + b) / 2 });
    }
  });
  poles.forEach(({ point, d }, i) => {
    if (!i) return;
    const last = poles[i - 1],
      hook = ([x, h, z]) => [x, h + 2.2, z];
    festoon(g, hook(last.point), hook(point), 5);
    floodlight(g, at((last.d + d) / 2).p, side, top);
  });
  for (const ring of rings) {
    // Beside the ladder, in its box on the railing.
    const [x, h, z] = place(ring, side, inset - 0.1, y + 0.2);
    if (line.some(([u, , v]) => hypot(u - x, v - z) < 0.6))
      g.object("lifebuoy", x, h, z, facing(ring, side));
  }
}

// Curtains of ivy over the coping, in the rows of scrub.mjs: strands that start
// higher lie over the ones below, and the sides are shorter than the middle.
export function hangingIvy(s, bed) {
  if (s.landform !== 5) return null;
  const plane = plate(s),
    out = [];
  // Where a bridge lands nothing comes over the edge.
  const underBridge = ({ x, z }) =>
    (s.paths ?? []).some(({ points, width }) =>
      points.some(([u, v], i) => {
        if (!i) return false;
        const [a, b] = points[i - 1],
          l = (u - a) ** 2 + (v - b) ** 2,
          t = max(0, min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / l));
        return (
          hypot(x - a - t * (u - a), z - b - t * (v - b)) < width / 2 + 0.2
        );
      }),
    );
  for (const side of [-1, 1]) {
    const q = bank(side, plane),
      top = crest(q, side, bed),
      length = q.at(-1).at,
      fixed = fittings(s, side, q, plane);
    if (top < s.level + 0.6) continue;
    let k = 0;
    const r = () => (hashCell(++k, side + 2, s.seed + 71) % 4096) / 4096,
      station = (at) => q[max(0, min(q.length - 1, round(at / q[1].at)))];
    for (let at = 1.2; at < length - 1.2; at += 1 + 3.4 * r() ** 2) {
      const width = 0.9 + 2.6 * r(),
        fall = (0.45 + 0.55 * r()) * (top - s.level - 0.3),
        // One plant to a curtain, with a stranger here and there.
        own = floor(4 * r()),
        columns = ceil(width / 0.19);
      for (let c = 0; c < columns; c++) {
        const across = (c + r()) / columns - 0.5,
          drop = fall * (1 - 1.9 * across * across) * (0.6 + 0.4 * r());
        for (let d = 0; d < drop;) {
          const here = at + across * width,
            covered =
              (d < 0.45 && underBridge(station(here))) ||
              fixed.some(
                (f) =>
                  abs(f.at - here) < (f.kind === "ladder" ? 0.5 : 0.62) &&
                  (f.kind === "ladder" || d > 0.35),
              );
          const last = d > 0.62 * drop,
            tall = min(1.15, max(0.34, (0.62 + 0.5 * r()) * (last ? 0.8 : 1))),
            wide = (0.36 + 0.16 * r()) * (last ? 0.8 : 1),
            p = station(at + across * width + 0.09 * (r() - 0.5)),
            [x, y, z] = place(
              p,
              side,
              (d ? 0.1 : 0.05) + 0.03 * r() + 0.02 * d,
              top + (d ? 0.02 : 0.1) - d,
            ),
            kind =
              last && r() < 0.5
                ? 4 + floor(2 * r())
                : r() < 0.8
                  ? own
                  : floor(8 * r());
          // Drawn before it is left out, so that the rest of the wall keeps its ivy.
          const leaf = [
            x,
            y,
            z,
            atan2(-side * p.dz, side * p.dx) + 0.5 * (r() - 0.5),
            wide,
            tall,
            0,
            0,
            min(7, kind) + 0.05 + 0.9 * r(),
          ];
          if (!covered) out.push(...leaf);
          d += tall * (0.42 + 0.2 * r());
        }
      }
    }
  }
  return out.length ? new Float32Array(out) : null;
}

// A floodlight on the coping, aimed up into the branches over the water.
function floodlight(g, p, side, top) {
  const at = (w, y) => place(p, side, w, top + y);
  g.rod(at(0.1, 0.06), at(0.1, 0.15), 0.05, MAT.castIron, 0x26262a, 6);
  g.rod(at(0.06, 0.13), at(0.19, 0.27), 0.15, MAT.castIron, 0x2c2c31, 10);
  g.rod(at(0.19, 0.27), at(0.197, 0.278), 0.12, MAT.filament, 0xffd9cf, 10);
  g.source(...at(0.95, 1.5), 0xffc4bd, 7.5, 6.8);
}

export function embankment(g, s, bed, foot) {
  if (s.landform !== 5) return;
  const plane = plate(s),
    { face, end } = culvert(plane);
  const crossing = roadArea(s.paths ?? [], plane);
  for (const side of [-1, 1]) {
    // From the face of the wall, "side" points back into the street.
    const q = bank(side, plane),
      top = crest(q, side, bed);
    if (top < s.level + 0.6) continue;
    g.isolated(0, () => {
      masonry(g, q, side, top, s.level);
      const fixed = fittings(s, side, q, plane);
      for (const { p, kind } of fixed)
        if (kind === "ladder")
          g.object(
            "ladder",
            ...place(p, side, 0.06, top + LIP),
            facing(p, side),
          );
        else
          g.object(
            "culvert",
            ...place(p, side, 0.12, top - 1.72),
            facing(p, side),
          );
      // The lane along the canal begins 1.87 m from the wall: measured from the
      // coping, only a street that crosses comes nearer than that.
      const open = (p) => {
        const [u, , v] = place(p, side, -0.4, 0),
          [x, , z] = place(p, side, -1.3, 0);
        return (
          !crossing(u, v, 1) &&
          abs(z) < face - 0.6 &&
          abs(bed(x, z) - top) < 0.08
        );
      };
      for (const run of runsOf(q, open))
        plantBed(g, run, {
          side,
          at: (p, w, y) => place(p, side, -w, top + y),
          turn: (p) => facing(p, side),
          seed: s.seed + 57,
          foot,
        });
      const rings = fixed
        .filter(({ kind }) => kind === "ladder")
        .map(({ at }) => q[min(q.length - 1, round((at + 1.1) / q[1].at))]);
      // Why a railing cannot stand at a station: a street, or the ground.
      const barred = (p) => {
        const [x, , z] = place(p, side, -0.19, 0),
          [u, , v] = place(p, side, -1.2, 0);
        if (crossing(x, z, 0.12)) return "street";
        return abs(z) > face - 0.1 || abs(bed(u, v) - top) > 0.06;
      };
      let run = [],
        before = null;
      for (const p of [...q, null]) {
        const why = p ? barred(p) : true;
        if (!why) {
          run.push(p);
          continue;
        }
        fence(
          g,
          run,
          side,
          top,
          foot,
          [before === "street", why === "street"],
          rings,
        );
        run = [];
        before = why;
      }
    });
  }
  for (const way of [-1, 1]) {
    const z = way * end,
      x = wallAt(1, z, plane);
    const top = bed(x + (x > wallAt(-1, z, plane) ? 1.2 : -1.2), z);
    if (top < s.level + 1.9) continue;
    g.isolated(0, () => {
      const { run, side } = headwall(g, way, top, s.level, plane);
      fence(g, run, side, top, foot);
    });
  }
}
