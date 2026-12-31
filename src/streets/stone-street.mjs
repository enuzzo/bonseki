import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { MAT } from "../buildings/joinery.mjs";
import { frame, collide } from "./lot.mjs";
import { pathAt, roadArea } from "./ways.mjs";
import { hollyFern, azalea } from "../plants/tea-planting.mjs";
import { plankWall, stoneLight, stepStone } from "../buildings/gate.mjs";
const { abs, sin, cos, atan2, round, max, min, hypot, PI } = Math;

// Project the sill onto the actual road, including its half width. Reject
// side streets, houses facing away, and landings with too little clearance.
export function gardenGates(houses, paths, rear = false, plane = plate()) {
  if (!paths.some((p) => p.paving === 4)) return [];
  const hits = [];
  for (const h of houses) {
    if (h.shop || (h.style !== 1 && h.style !== 2)) continue;
    const f = frame(rear ? { ...h, angle: h.angle + 180 } : h),
      front = f.world(0, f.b);
    const p = pathAt(paths, front, rear ? 3.16 : 2.025, plane);
    if (!p || p.way.paving !== 4) continue;
    const [offset, z] = f.local(...p.point);
    const gap = z - f.b - p.way.width * 0.5;
    if (
      gap < 0.944 ||
      gap > (rear ? 3.09 : 1.91) ||
      abs(offset) > (rear ? 0.325 : 0.15) * gap
    )
      continue;
    hits.push({ h, f, gap, point: front, variant: h.variant, rear });
  }
  return hits;
}

export function varyGates(s) {
  const ids = new Set(
    gardenGates(s.houses, s.paths, false, plate(s)).map(({ h }) => h.id),
  );
  return s.houses.map((h) =>
    ids.has(h.id)
      ? {
          ...h,
          variant:
            1 +
            ((h.variant - 1 + 37 + (Math.abs(h.id * 13 + s.seed) % 29)) % 99),
        }
      : h,
  );
}

export function teaLanes(g, s, bed, foot, stage) {
  if (!g) return;
  const list = thresholdPlan(s, bed, stage);
  for (const { u, w, y, f, a, b, shape, occlusion } of list) {
    g.at(u, y, w, f.phi, () => shape(g));
    foot(u, w, a + 0.185, occlusion, b + 0.18, f.phi);
  }
  return list.map(({ h, type, x, z }) => ({ id: h.id, type, x, z }));
}

// A plan can also be inspected without generating the mesh. The five
// small objects retain their owner and axes through an edit to the street.
export function thresholdPlan(s, bed = () => s.level + 1, stage) {
  if (!s.paths?.some((p) => p.paving === 4)) return [];
  const plan = [];
  const homes = s.houses ?? [],
    plots = homes.map((h) => frame(h)),
    p = plate(s),
    inside = roadArea(s.paths, p);
  const occupied = [];
  for (const { h, f, gap, point, variant: v, rear } of [
    ...gardenGates(homes, s.paths, false, p),
    ...gardenGates(homes, s.paths, true, p),
  ]) {
    const floor = bed(...point);
    if (floor <= s.level + 0.14) continue;
    // Work on ground that can carry the whole plinth. The path mesh is
    // reconstructed when either the foundation, bed or the way changes.
    const place = (type, x, z, a, b, shape, occlusion = 0.62) => {
      const r = hypot(a, b);
      const [u, w] = f.world(x, f.b + z),
        y = bed(u, w);
      if (
        p.margin(u, w) < r + 0.01 ||
        y <= s.level + (stage?.(u, w) ?? 0) + 0.138 ||
        abs(y - floor) > 0.041
      )
        return;
      const reject = (X, Z) =>
        inside(X, Z, 0.111) ||
        plots.some((t) => t.covers(X, Z, 0.015)) ||
        abs(bed(X, Z) - y) > 0.035;
      if (reject(u, w)) return;
      for (const i of [-1, 0, 1])
        for (const j of [-1, 1]) {
          const [p, q] = f.world(x + i * a, f.b + z + j * b);
          if (reject(p, q)) return;
        }
      const rect = frame({ x: u, z: w, angle: h.angle, w: 2 * a, d: 2 * b });
      if (
        occupied.some(
          ([p, q, l, t]) =>
            hypot(u - p, w - q) < r + l && (!rear || collide(rect, t)),
        )
      )
        return;
      occupied.push([u, w, r, rect]);
      plan.push({ h, f, type, x, z, a, b, u, w, y, shape, occlusion, rect });
      return true;
    };
    const side = v % 2 ? 1 : -1;
    if (rear) {
      // A second public frontage on the canal side. Leave a gap that
      // opens onto the verandah, pairing dark timber with low planting.
      // The rear plantings always follow the active path and lot.
      const edge = min(2.48, gap - 0.394 - 0.046 * f.a),
        post = 0.613;
      const length = min(2.31, f.a - post - 0.11);
      const fence = (dir, rise) => {
        const end = post + length;
        if (
          !place(
            "side",
            dir * (post + 0.5 * length),
            edge,
            length * 0.5 + 0.057,
            0.215,
            (g) => plankWall(g, length, rise, v),
          )
        )
          return;
        // Turn the last bay back towards the house. Leave two eaves'
        // thickness at the hip and keep every post inside the parcel.
        const l = edge - 0.458;
        if (l > 0.41)
          place(
            "return",
            dir * (end - 0.13),
            edge - 0.216 - 0.5 * l,
            0.21,
            0.5 * l,
            (g) =>
              g.at(0, 0, 0, PI / 2, () =>
                plankWall(g, l - 0.074, rise * 0.89, v),
              ),
          );
      };
      fence(side, 0.745 + 0.102 * (v % 4));
      if (v % 3 === 0) fence(-side, 0.589 + 0.092 * (v % 4));
      if (v % 3 !== 0) {
        if (v % 3 === 1)
          place(
            "shrub",
            -side * (f.a - 0.667),
            edge - 0.065,
            0.392,
            0.312,
            (g) => azalea(g, 1.392, v % 7 === 0),
            0.794,
          );
        else
          place(
            "lantern",
            -side * (f.a - 0.779),
            edge - 0.055,
            0.339,
            0.329,
            (g) => stoneLight(g, 1.076),
            0.814,
          );
      }
      place("landing", 0, edge, 0.49, 0.221, (g) =>
        stepStone(g, 1.05, 0.47, 0.057, 0x948f82),
      );
      for (let j = 1; edge - 0.471 * j > 0.265; j++) {
        const z = edge - 0.471 * j;
        place("second", 0.061 * side * (j % 2 ? 1 : -1), z, 0.418, 0.191, (g) =>
          stepStone(
            g,
            0.85,
            0.39,
            0.042 + j * 0.004,
            j % 2 ? 0x8c8173 : 0xa9a08c,
          ),
        );
      }
      continue;
    }
    // Two flat stones in front of the existing step, laid with the grain.
    const z = h.style === 1 ? min(gap - 0.319, 0.757) : (gap + 0.164) * 0.47;
    place(
      "step",
      0,
      z,
      0.75,
      0.206,
      (g) => {
        for (const dir of [-1, 1])
          g.at(dir * 0.362, 0, dir * 0.018 * side, 0.045 * side, () =>
            stepStone(
              g,
              0.702,
              0.379,
              0.048 + dir * 0.004,
              dir > 0 ? 0x989182 : 0xa9a092,
            ),
          );
      },
      0.54,
    );
    const w = min(1.92, f.a - 0.949);
    if (f.a >= 2.44 && (h.style === 1 || v % 3 === 0))
      place(
        "wall",
        side * (f.a - w * 0.5 - 0.01),
        gap - 0.348,
        w / 2 + 0.065,
        0.221,
        (g) => plankWall(g, w, 0.55 + 0.114 * (v % 4), v),
      );
    if (v % 3 === 0 || v % 7 === 1)
      place("toro", -side * (f.a - 0.548), gap * 0.5, 0.31, 0.309, (g) =>
        stoneLight(g, 0.82 + 0.045 * (v % 4)),
      );
    const fern = (x) =>
      place(
        "fern",
        x,
        0.451,
        0.223,
        0.227,
        (g) => hollyFern(g, 0.86 + (v % 4) * 0.06),
        0.76,
      );
    const flowers = (x) =>
      place(
        "azalea",
        x,
        gap * 0.51,
        0.295,
        0.213,
        (g) => azalea(g, 1.035 + (v % 5) * 0.084, v % 5 === 1),
        0.83,
      );
    // Try both sides, respecting the step, the lamp and other lots.
    if (v % 3 === 1) fern(-side * (f.a - 0.354));
    flowers(side * (f.a - 0.439));
    if (v % 3 !== 1) flowers(-side * (f.a - 0.459));
    if (v % 4 !== 2) fern(-side * (f.a - 0.328));
    if (f.a >= 2.6 && v % 2 === 0) fern(-side * 1.23);
  }
  return plan;
}

// Cut a matched pair of long granite pieces along each open channel.
// This orientation follows the local tangent, including the back of a block.
export function channels(g, q, r, bed, valid, foot, cut) {
  const n = max(1, round(0.638 / q[1].at));
  for (let lo = 0; lo < q.length - 1; lo += n) {
    const hi = min(q.length - 1, lo + n);
    const a = q[lo],
      b = q[hi];
    if (
      !valid(a, r + 0.141, 0.052) ||
      !valid(b, r + 0.141, 0.052) ||
      a.dx * b.dx + a.dz * b.dz < 0.995 ||
      abs(b.floor - a.floor) > 0.031
    )
      continue;
    for (const side of [-1, 1]) {
      const width = (r - 0.04) * side;
      const [ax, az] = cut(a, width);
      const [bx, bz] = cut(b, width);
      const l = hypot(bx - ax, bz - az) - 0.009;
      if (l < 0.17) continue;
      const x = (ax + bx) * 0.5,
        z = (az + bz) * 0.5,
        y = bed(x, z),
        angle = atan2(bx - ax, bz - az);
      if (abs(y - bed(ax, az)) > 0.011 || abs(y - bed(bx, bz)) > 0.011)
        continue;
      const slats =
        plateOf(bed).margin(x, z) > 0.3 &&
        lo % (n * 8) === (side < 0 ? 2 : 6) * n;
      g.at(x, y, z, angle, () => {
        const tint = g.random() > 0.5 ? 0x9b978f : 0xaba79e;
        for (const d of [-1, 1]) {
          const line = (u, v) => [d * u, v];
          const profile = [
            line(0.051, -0.032),
            line(0.051, 0.022),
            line(0.062, 0.029),
            line(0.153, 0.029),
            line(0.166, 0.018),
            line(0.166, -0.032),
          ];
          function section(s, t) {
            if (plateOf(bed).margin(s.x, s.z) > 0.001)
              return profile.map(([u, v]) => [u, v, t]);
            return profile.map(([u, v]) => {
              const [X, Z] = cut(s, width + u);
              return [
                u,
                v,
                (X - x) * Math.sin(angle) + (Z - z) * Math.cos(angle),
              ];
            });
          }
          const p = section(a, -l / 2),
            e = section(b, l / 2);
          const id = g.random();
          for (let j = 0; j < 5; j++) {
            const face = [p[j], e[j], e[j + 1], p[j + 1]];
            if (d < 0) face.reverse();
            g.face(...face, MAT.cutStone, tint, {
              id,
              width: 1,
              height: 1,
              shade: j === 2 ? 1.12 : j === 0 ? 0.68 : 0.88,
            });
          }
          for (const [pts, orient] of [
            [p, d],
            [e, -d],
          ])
            for (let j = 2; j < 6; j++) {
              const tri = [pts[0], pts[j - 1], pts[j]];
              if (orient < 0) tri.reverse();
              g.face(...tri, null, MAT.cutStone, tint, {
                shade: 0.56,
                width: 1,
                height: 1,
                id,
              });
            }
        }
        if (slats) {
          const size = min(l - 0.015, 0.41);
          for (const dir of [-1, 1])
            g.box(
              0.045 * dir,
              0.014,
              0,
              0.026,
              0.027,
              size,
              MAT.metal,
              0x443f39,
            );
          for (let k = 0; k < 11; k++)
            g.box(
              0,
              0.021,
              (k / 10 - 0.5) * (size - 0.011),
              0.101,
              0.012,
              0.014,
              MAT.metal,
              0x555044,
            );
        }
      });
      foot(x, z, 0.264, 0.216, 0.74 * l, angle);
    }
  }
}
