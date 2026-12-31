// The two walls of a canal and what stands on them: coursed blocks with a
// slight batter, a coping, the railing, lanterns, weep holes and ivy. They
// follow the course of the canal, not a street, so a road can end or cross.
import { plate } from "../land/plate.mjs";
import { MAT } from "../buildings/joinery.mjs";
import { beside, canal } from "../land/canal.mjs";
import { chain, roadArea } from "./ways.mjs";
import { hashCell } from "../land/landform.mjs";
import { festoon } from "./bonbori.mjs";
import { culvert, headwall, wallAt } from "./culvert.mjs";
const { max, min, abs, ceil, floor, round, sin, atan2, hypot } = Math;

const blocks = [0xaeaba0, 0x9f9a8e, 0xb9b3a6, 0x928f86, 0xa89f8a, 0xc0bbaf];
// Uprights and handrail: cobalt on one bank, as on the bridges of the Meguro,
// dark bronze on the other.
const rails = { [-1]: [0x1d4486, 0x2a5fb0], 1: [0x47342f, 0x7a3a30] };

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
        g.rod(
          place(p, side, 0, y),
          place(p, side, out + 0.13, y),
          0.17,
          MAT.castIron,
          0x5c4a3e,
          10,
        );
        g.rod(
          place(p, side, out + 0.13, y),
          place(p, side, out + 0.132, y),
          0.125,
          MAT.concrete,
          0x0d0b0a,
          10,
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
  for (let at = 0, j = 0; at < length; at += 1.18, j++)
    piece(
      at,
      min(length, at + 1.18),
      top - 0.045,
      0.23,
      0.075,
      0.52,
      MAT.cutStone,
      blocks[(j * 5) % 6],
      1.13,
    );
}

function fence(g, run, side, top, foot) {
  if (run.length < 2) return;
  const [steel, handrail] = rails[side];
  const inset = -0.19;
  const pt = (p, y, w = inset) => place(p, side, w, top + y);
  let last = null;
  const strand = [];
  for (const [i, p] of run.entries()) {
    const tall = i % 4 === 0;
    g.rod(
      pt(p, 0.02),
      pt(p, tall ? 2.2 : 1.06),
      tall ? 0.074 : 0.062,
      MAT.metal,
      steel,
      6,
    );
    g.rod(pt(p, 0.05), pt(p, 0.11), 0.15, MAT.castIron, 0x34302f, 8);
    const [x, , z] = pt(p, 0);
    foot(x, z, 0.14, 0.55, 0.12);
    if (i) {
      const a = run[i - 1];
      for (const [h, w, c] of [
        [0.18, 0.034, steel],
        [1.05, 0.078, handrail],
      ])
        g.rod(pt(a, h), pt(p, h), w, MAT.metal, c, 6);
      const n = 9;
      for (let k = 1; k < n; k++) {
        const u = pt(a, 0.18),
          v = pt(p, 0.18),
          t = k / n;
        const b = u.map((c, l) => c + (v[l] - c) * t);
        g.rod(b, [b[0], b[1] + 0.85, b[2]], 0.019, MAT.metal, steel);
      }
    }
    if (tall && i) floodlight(g, run[i - 2], side, top);
    if (tall) {
      if (last) strand.push([pt(last, 2.16), pt(p, 2.16)]);
      last = p;
    }
  }
  for (const [a, b] of strand) festoon(g, a, b, 5);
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
      length = q.at(-1).at;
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
          const covered = d < 0.45 && underBridge(station(at + across * width));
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
      const pace = round(1.46 / q[1].at);
      let run = [];
      for (let i = round(pace / 2); i < q.length; i += pace) {
        const [x, , z] = place(q[i], side, -0.19, 0);
        if (
          crossing(x, z, 0.3) ||
          abs(z) > face - 0.1 ||
          abs(
            bed(...(([a, , b]) => [a, b])(place(q[i], side, -1.2, 0))) - top,
          ) > 0.06
        ) {
          fence(g, run, side, top, foot);
          run = [];
        } else run.push(q[i]);
      }
      fence(g, run, side, top, foot);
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
