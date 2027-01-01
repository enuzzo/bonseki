// A small train that goes to and fro between the two open stretches of a line.
// Everything here is arithmetic: where the line runs, in the open and inside the
// hill, and where the train is at a given second. `src/props/train.js` draws it.
import { fromLine, middle, sizeOf } from "./railway.mjs";
const { atan2, hypot, max, min } = Math;

// Shorter than a real car for its height: a toy, and it has to fit a village.
export const stock = { cars: 3, long: 14.6, gap: 0.35, tall: 4.35, wide: 1.42 };
// Seconds at each end, metres a second, and how briskly it starts and stops.
export const pace = { wait: 11, speed: 7.2, push: 0.75 };

// The line from one end to the other, measured in metres along it.
export function course(line) {
  const { far } = line,
    a = middle(line),
    b = middle(far),
    put = (part, u, v) => {
      const [x, z] = fromLine(part, u, v);
      return [x, part.y, z];
    },
    points = [put(line, line.from, a)];
  const P = put(line, line.to + line.bore[1], a),
    // The end it comes out of, and the one it heads for.
    [hidden, last] = far.on
      ? [far.from - 2, far.to]
      : [far.to + far.bore[1], far.from],
    Q = put(far, hidden, b),
    // Which way it heads at the two points where the curve begins and ends.
    way = (from, to) => {
      const l = hypot(to[0] - from[0], to[2] - from[2]);
      return [(to[0] - from[0]) / l, (to[2] - from[2]) / l];
    },
    [px, pz] = way(points[0], P),
    [qx, qz] = way(Q, put(far, last, b)),
    // It dips on the way, to stay under the lanes: nobody sees how steeply.
    dip = far.on ? 17 : 2,
    reach = 1.15 * hypot(Q[0] - P[0], Q[2] - P[2]),
    n = 48;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      t2 = t * t,
      t3 = t2 * t,
      h1 = 2 * t3 - 3 * t2 + 1,
      h2 = t3 - 2 * t2 + t,
      h3 = 3 * t2 - 2 * t3,
      h4 = t3 - t2,
      ease = t2 * (3 - 2 * t);
    points.push([
      h1 * P[0] + reach * (h2 * px + h4 * qx) + h3 * Q[0],
      P[1] + (Q[1] - P[1]) * ease - dip * (4 * t * (1 - t)) ** 2,
      h1 * P[2] + reach * (h2 * pz + h4 * qz) + h3 * Q[2],
    ]);
  }
  points.push(put(far, last, b));
  const mile = [0];
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    mile.push(mile[i - 1] + hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
  }
  const length = mile.at(-1);
  function at(s) {
    s = min(length, max(0, s));
    let i = 1;
    while (i < mile.length - 1 && mile[i] < s) i++;
    const k = (s - mile[i - 1]) / (mile[i] - mile[i - 1] || 1);
    return points[i].map(
      (v, j) => points[i - 1][j] + (v - points[i - 1][j]) * k,
    );
  }
  const k = sizeOf(line),
    train = (stock.cars * (stock.long + stock.gap) - stock.gap) * k,
    near = line.to - line.from,
    there = far.to - far.from;
  return {
    at,
    length,
    train,
    // Where its head stands at the two stops; the head is the end towards `far`.
    // In the middle of a stretch that is longer than the train.
    stops: [
      max(train + 1.2, (near + train) / 2),
      length - (far.on ? max(2.1, (there - train) / 2) : 2.1),
    ],
    // The parts of it that lie in the open.
    open: [
      [0, near],
      [length - there, length],
    ],
  };
}

// Seconds from one stop to the other.
export const ride = ({ stops: [a, b] }) =>
  (b - a) / pace.speed + pace.speed / pace.push;
// Where the head is after `t` seconds, and whether the train moves. It starts
// from the first stop, about to leave.
export function headAt(line, t) {
  const [a, b] = line.stops,
    d = b - a,
    run = ride(line),
    turn = 2 * (run + pace.wait);
  t = (((t + 0.5 * pace.wait) % turn) + turn) % turn;
  const back = t >= turn / 2,
    u = (back ? t - turn / 2 : t) - pace.wait;
  if (u <= 0) return [back ? b : a, false];
  const ramp = pace.speed / pace.push,
    gone =
      u < ramp
        ? 0.5 * pace.push * u * u
        : u > run - ramp
          ? d - 0.5 * pace.push * (run - u) ** 2
          : pace.speed * (u - ramp / 2);
  return [back ? b - gone : a + gone, true];
}

// Each car rides on two points of the line: [x, y, z, yaw], from the head back.
export function carsAt(line, head, k) {
  const list = [];
  for (let i = 0; i < stock.cars; i++) {
    const c = head - (stock.long / 2 + i * (stock.long + stock.gap)) * k,
      r = 0.34 * stock.long * k,
      p = line.at(c - r),
      q = line.at(c + r);
    list.push([
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      (p[2] + q[2]) / 2,
      atan2(q[0] - p[0], q[2] - p[2]),
    ]);
  }
  return list;
}
