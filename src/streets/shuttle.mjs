// A small train that crosses the open stretch of a line: it comes out of one
// tunnel, stops at the station, goes into the other and after a while returns.
// Everything here is arithmetic: where the line runs, in the open and inside the
// hill, and where the train is at a given second. `src/props/train.js` draws it.
import { fromLine, middle, sizeOf } from "./railway.mjs";
const { atan2, cos, hypot, max, min, sin } = Math;

// Shorter than a real car for its height: a toy, and it has to fit a village.
export const stock = { cars: 3, long: 14.6, gap: 0.12, tall: 4.85, wide: 1.42 };
// Seconds at the station and in the hill, metres a second, and how briskly it
// starts and stops.
export const pace = { wait: 12, rest: 5, speed: 7.2, push: 0.75 };

// The line from one end to the other, measured in metres along it. Out of sight it
// turns inland and goes down a little, to stay under lanes and cellars.
export function course(line) {
  const k = sizeOf(line),
    train = (stock.cars * (stock.long + stock.gap) - stock.gap) * k,
    hidden = train + 4,
    straight = 5,
    dip = 12,
    v = middle(line),
    dark = (side, d) => {
      const r = line.bend[side < 0 ? 0 : 1],
        a = max(0, d - straight) / r,
        t = min(1, max(0, d - 3) / 16),
        [x, z] = fromLine(
          line,
          (side < 0 ? line.from : line.to) +
            side * (min(d, straight) + r * sin(a)),
          v - r * (1 - cos(a)),
        );
      return [x, line.y - dip * t * t * (3 - 2 * t), z];
    },
    points = [],
    n = 40;
  for (let i = n; i >= 0; i--) points.push(dark(-1, (hidden * i) / n));
  for (let i = 0; i <= n; i++) points.push(dark(1, (hidden * i) / n));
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
    const t = (s - mile[i - 1]) / (mile[i] - mile[i - 1] || 1);
    return points[i].map(
      (a, j) => points[i - 1][j] + (a - points[i - 1][j]) * t,
    );
  }
  const open = [mile[n], mile[n + 1]];
  return {
    at,
    length,
    train,
    // The part of it that lies in the open.
    open,
    // Where its head stands at the three stops; the head is the end towards `to`.
    stops: [
      open[0] - 1.5,
      (open[0] + open[1] + train) / 2,
      min(length, open[1] + train + 1.5),
    ],
  };
}

// Seconds over a distance, from standing to standing.
// A short stretch ends before the train has reached its full speed.
const top = (d) => min(pace.speed, Math.sqrt(pace.push * d));
export const ride = (d) => d / top(d) + top(d) / pace.push;
// One round, from the middle of a wait at the station: on to the right, back,
// on to the left, back.
const legs = ({ stops: [a, b, c] }) => [
  [b, c, pace.rest],
  [c, b, pace.wait],
  [b, a, pace.rest],
  [a, b, pace.wait],
];
export const round = (line) =>
  legs(line).reduce((t, [p, q, wait]) => t + ride(Math.abs(q - p)) + wait, 0);
// Where the head is after `t` seconds, and whether the train moves.
export function headAt(line, t) {
  const whole = round(line);
  t = (((t - pace.wait / 2) % whole) + whole) % whole;
  for (const [p, q, wait] of legs(line)) {
    const d = Math.abs(q - p),
      run = ride(d),
      speed = top(d),
      ramp = speed / pace.push;
    if (t < run) {
      const gone =
        t < ramp
          ? 0.5 * pace.push * t * t
          : t > run - ramp
            ? d - 0.5 * pace.push * (run - t) ** 2
            : speed * (t - ramp / 2);
      return [p + Math.sign(q - p) * gone, true];
    }
    t -= run;
    if (t < wait) return [q, false];
    t -= wait;
  }
  return [line.stops[1], false];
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
