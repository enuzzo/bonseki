// A city canal: two level banks and a sunken channel between vertical walls.
// The course is one polyline shared by the terrain, the streets on the banks
// and whatever floats on it, so no two of them can disagree about the edge.
import { plate } from "./plate.mjs";
const { hypot, max, min, abs, sign } = Math;

// Corners rounded twice, so walls, lanes, ground and boats share one curve.
function eased(points) {
  for (let pass = 0; pass < 3; pass++) {
    const next = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i];
      if (i > 1) next.push([a + (c - a) * 0.25, b + (d - b) * 0.25]);
      if (i < points.length - 1)
        next.push([a + (c - a) * 0.75, b + (d - b) * 0.75]);
    }
    next.push(points.at(-1));
    points = next;
  }
  return points;
}

// Two opposite bends: from any bridge the water turns out of sight. On a
// longer plate the canal goes on winding, it is not stretched.
const bends = [
  [-9, -36],
  [4.2, -16],
  [-3.4, 4],
  [4.4, 22],
  [-6, 38],
];
const courses = new Map();
export function canalCourse({ hz }) {
  if (!courses.has(hz)) {
    const line = bends.slice();
    for (let z = -36, k = 0; z > -hz - 4; k++)
      line.unshift([k % 2 ? -4.6 : 4.1, (z -= 19 + (k % 3))]);
    for (let z = 38, k = 0; z < hz + 4; k++)
      line.push([k % 2 ? -4.2 : 3.8, (z += 19 + ((k + 1) % 3))]);
    courses.set(hz, eased(line));
  }
  return courses.get(hz);
}
export const canal = {
  half: 4.3, // from the centre to the face of the wall
  bed: -1.35,
};

// Signed distance from the centre. Positive on the right of the course.
export function across(x, z, course = canalCourse(plate())) {
  let best = Infinity,
    side = 1;
  for (let i = 1; i < course.length; i++) {
    const [a, b] = course[i - 1],
      u = course[i][0] - a,
      v = course[i][1] - b;
    const t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    const dx = x - a - t * u,
      dz = z - b - t * v,
      d = hypot(dx, dz);
    if (d < best) {
      best = d;
      side = sign(dx * v - dz * u) || 1;
    }
  }
  return best * side;
}

// A line parallel to the course, mitred at the bends and cut at the board.
export function beside(offset, p = plate()) {
  const course = canalCourse(p),
    end = p.hz;
  const normal = (i) => {
    const u = course[i + 1][0] - course[i][0],
      v = course[i + 1][1] - course[i][1],
      l = hypot(u, v);
    return [v / l, -u / l];
  };
  const points = course.map(([x, z], i) => {
    const a = normal(max(0, i - 1)),
      b = normal(min(course.length - 2, i));
    const k = offset / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });
  // Keep what lies on the board, and end exactly on its two edges.
  const inside = [];
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      q = points[i - 1];
    if (q)
      for (const edge of z > q[1] ? [-end, end] : [end, -end])
        if ((q[1] - edge) * (z - edge) < 0) {
          const t = (edge - q[1]) / (z - q[1]);
          inside.push([q[0] + (x - q[0]) * t, edge]);
        }
    if (abs(z) < end) inside.push([x, z]);
  }
  return inside.map((p) => p.map((n) => +n.toFixed(3)));
}

// The ground falls behind the wall, under its flagstones. It starts far enough
// in that no triangle of the mesh, which cuts across the bends, comes out of the
// stones above the water.
export function canalGround(street, x, z, grain = 0, p = plate()) {
  const d = abs(across(x, z, canalCourse(p))) - canal.half;
  const t = max(0, min(1, (d - 0.2) / 0.5));
  const bed = canal.bed + grain * 0.13;
  return bed + (street - bed) * t;
}
