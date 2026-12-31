// The timetable of a poled boat on a canal: out along the middle, a slow turn
// on the spot, back again. It reads like any other guide in movement.mjs.
import { canalCourse } from "../land/canal.mjs";
const { atan2, hypot, min, max, PI } = Math;

export function ferry(plane, { margin = 7, lever = 1.7 } = {}) {
  const course = canalCourse(plane);
  // Equal steps along the course, trimmed so the prow stays on the plate.
  const points = [];
  for (let i = 1; i < course.length; i++) {
    const [a, b] = course[i - 1],
      [c, d] = course[i],
      n = max(1, Math.round(hypot(c - a, d - b) / 0.2));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const p = [a + ((c - a) * k) / n, b + ((d - b) * k) / n];
      if (plane.margin(p[0], p[1]) > margin) points.push(p);
    }
  }
  const at = [0];
  for (let i = 1; i < points.length; i++)
    at.push(
      at[i - 1] +
        hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  const reach = at.at(-1),
    turn = PI * lever,
    lap = 2 * (reach + turn);
  const spot = (d) => {
    d = max(0, min(reach, d));
    let lo = 0,
      hi = at.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (at[m] <= d) lo = m;
      else hi = m;
    }
    const t = (d - at[lo]) / (at[hi] - at[lo] || 1);
    return points[lo].map((v, i) => v + (points[hi][i] - v) * t);
  };
  // Heading over the length of the hull, so bends turn the bow gradually.
  const bearing = (d) => {
    const a = spot(max(0, d - 2.2)),
      b = spot(min(reach, d + 2.2));
    return atan2(b[1] - a[1], b[0] - a[0]);
  };
  const guide = (distance) => {
    const d = distance % lap;
    if (d < reach) {
      const [x, z] = spot(d);
      return { x, z, a: bearing(d), k: 0, gear: 1, stop: reach - d };
    }
    if (d < reach + turn) {
      const [x, z] = spot(reach);
      const t = (d - reach) / turn;
      return {
        x,
        z,
        a: bearing(reach) + PI * t,
        k: 0,
        gear: 1,
        limit: 0.5,
        stop: reach + turn - d,
      };
    }
    if (d < 2 * reach + turn) {
      const e = reach - (d - reach - turn),
        [x, z] = spot(e);
      return {
        x,
        z,
        a: bearing(e) + PI,
        k: 0,
        gear: 1,
        stop: 2 * reach + turn - d,
      };
    }
    const [x, z] = spot(0),
      t = (d - 2 * reach - turn) / turn;
    return {
      x,
      z,
      a: bearing(0) + PI + PI * t,
      k: 0,
      gear: 1,
      limit: 0.5,
      stop: lap - d,
    };
  };
  guide.lap = lap;
  guide.nearest = (x, z) => {
    let best = 0,
      gap = Infinity;
    points.forEach((p, i) => {
      const g = hypot(p[0] - x, p[1] - z);
      if (g < gap) [gap, best] = [g, at[i]];
    });
    return best;
  };
  return guide;
}
