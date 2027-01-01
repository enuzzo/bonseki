// Green that pours over a brink: beside a stair on a cliff, wherever the rock
// drops, strands start on the edge and follow the wall down. Rows of scrub.mjs,
// drawn with the photographed strands of scrub.js.
import { hashCell } from "../land/landform.mjs";
import { rockOf } from "../land/lithology.mjs";
import { plate } from "../land/plate.mjs";
import { onStairs } from "../streets/stairs.mjs";
const { atan2, cos, floor, hypot, max, min, PI, sin } = Math;
const CELL = 0.42,
  FAR = 3.4;

export function curtains(s, stand, blocked = () => false) {
  const amount = (s.growth ?? 0) / 100;
  // The stairs of a village are kept bare by those who walk them.
  const stairs = s.stairs?.filter((t) => !t.stone);
  if (!rockOf(s)?.scan || !stairs?.length || amount < 0.02) return null;
  const p = plate(s),
    steps = onStairs(stairs),
    out = [],
    points = stairs.flatMap((t) => t.points),
    edge = (axis, way) => way * max(...points.map((q) => way * q[axis]));
  const brinks = [];
  let k = 0;
  const r = () => (hashCell(++k, 3, s.seed + 83) % 4096) / 4096;
  for (
    let i = floor((edge(0, -1) - FAR) / CELL);
    i * CELL < edge(0, 1) + FAR;
    i++
  )
    for (
      let j = floor((edge(2, -1) - FAR) / CELL);
      j * CELL < edge(2, 1) + FAR;
      j++
    ) {
      const x = (i + 0.5) * CELL,
        z = (j + 0.5) * CELL;
      if (!steps(x, z, FAR) || steps(x, z, 0.35) || p.margin(x, z) < 1)
        continue;
      if (blocked(x, z, 0.4)) continue;
      const y = stand(x, z);
      if (y < s.level + 2.6) continue;
      // The way down, and whether this is a brink: level behind, a wall before.
      let way = null;
      for (let a = 0; a < 12; a++) {
        const u = cos((a * PI) / 6),
          v = sin((a * PI) / 6),
          drop = y - stand(x + 0.8 * u, z + 0.8 * v);
        if (!way || drop > way.drop) way = { u, v, drop };
      }
      const { u, v, drop } = way,
        behind = stand(x - 0.5 * u, z - 0.5 * v) - y;
      if (drop < 1.5 || behind > 0.75) continue;
      // Some brinks are green from end to end, others were never reached.
      const crowd =
        hashCell(floor((x + z) / 2.3), floor((x - z) / 2.3), s.seed + 5) % 100;
      if (crowd > 62 * amount) continue;
      brinks.push({ x, z, u, v, crowd });
    }
  for (const { x, z, u, v, crowd } of brinks) {
    // One thread of green over bare stone looks like a rope: a curtain or nothing.
    if (brinks.filter((q) => hypot(q.x - x, q.z - z) < 1).length < 4) continue;
    const fall = 0.8 + (0.6 + 2.6 * r()) * (1.1 - crowd / 100),
      own = floor(4 * r()),
      n = 3 + floor(2 * r());
    for (let c = 0; c < n; c++) {
      const side = ((c + r()) / n - 0.5) * 0.75,
        x0 = x - side * v,
        z0 = z + side * u,
        y0 = stand(x0, z0),
        length = fall * (0.55 + 0.45 * r());
      let t = 0;
      for (let d = 0; d < length;) {
        const last = d > 0.6 * length,
          tall = min(1.1, 0.5 + 0.45 * r()) * (last ? 0.8 : 1),
          wide = (0.36 + 0.16 * r()) * (last ? 0.8 : 1),
          reach = (q, depth) => {
            while (q < 2.6 && stand(x0 + q * u, z0 + q * v) > y0 - depth)
              q += 0.06;
            return q;
          };
        t = reach(t, d);
        const end = reach(t, d + tall),
          a = x0 + (t + 0.06) * u,
          b = z0 + (t + 0.06) * v,
          run = min(1.2, max(0, end - t) / tall);
        // It ends where the wall does, and never crosses the walk.
        if (t >= 2.5 || t > 1.3 * d + 0.7 || steps(a, b, 0.25)) break;
        if (y0 - d < s.level + 1.8) break;
        out.push(
          a,
          y0 - d + (d ? 0.02 : 0.1),
          b,
          atan2(u, v) + 0.6 * (r() - 0.5),
          wide,
          tall * hypot(1, run),
          -run * u,
          -run * v,
          min(
            7,
            last && r() < 0.5
              ? 4 + floor(2 * r())
              : r() < 0.8
                ? own
                : floor(8 * r()),
          ) +
            0.05 +
            0.9 * r(),
        );
        d += tall * (0.45 + 0.2 * r());
      }
    }
  }
  return out.length ? new Float32Array(out) : null;
}
