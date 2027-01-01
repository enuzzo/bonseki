// Schools of fish in open water, after the shoals of the sister project Ignota:
// nobody steers the group. One leader goes round a bay, and everybody else swims
// where it swam a little earlier, each at its own distance, so a turn runs through
// the school like news. Most keep close to the middle, one in eight strays.
// Everything follows from the clock: no fish looks at another, and hundreds cost
// as much as they are many.
//   schools   [[species, how many, x, z, reach in x, reach in z, height], ...]
import { hashCell } from "../land/landform.mjs";
const { PI, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const whole = 2 * PI;

// Sizes are those of a toy: a real sardine would be a grain of dust on a plate
// over a hundred metres wide.
//   body    species of fish-shape.mjs and of the skin in waterlife.js
//   long    metres, pace: lengths a second, wide: how loose the school is
export const species = {
  sardine: { body: 3, long: 1.25, pace: 1.1, wide: 0.55, beat: 2.3 },
  mackerel: { body: 3, long: 2, pace: 0.9, wide: 0.7, beat: 1.7 },
  bream: { body: 4, long: 2.1, pace: 0.42, wide: 0.8, beat: 1 },
  damsel: { body: 5, long: 1.2, pace: 0.36, wide: 0.85, beat: 1.2 },
};
export const schoolLimit = 240;

// The round of a leader: an ellipse that wanders, never the same twice in a row.
const way = ([, , x, z, a, b], n, t) => {
  const k = 1 + 0.13 * sin(0.37 * t + 2 * n) + 0.08 * sin(1.71 * t + n);
  return [x + a * k * cos(t), z + b * k * sin(t)];
};

export function schools(list, seed, bed, level, clock, out = []) {
  let total = 0;
  list.forEach((school, n) => {
    const [name, count, , , a, b, height] = school,
      kind = species[name],
      size = sqrt(count) * kind.long * kind.wide,
      // Radians a second, from the length of the round.
      turn =
        ((kind.pace * kind.long) / sqrt((a * a + b * b) / 2)) *
        (n % 2 ? -1 : 1),
      start = (whole * (hashCell(n, 3, seed) % 1000)) / 1000,
      at = (along, across, time) => {
        const t = start + turn * (time + 0.9 * sin(0.21 * time + n)),
          u =
            t -
            (Math.sign(turn) * along) / max(1, hypot(a * sin(t), b * cos(t))),
          [x, z] = way(school, n, u),
          [p, q] = way(school, n, u + 0.01 * Math.sign(turn)),
          l = hypot(p - x, q - z) || 1;
        return [x - ((q - z) / l) * across, z + ((p - x) / l) * across];
      };
    for (let i = 0; i < count && total < schoolLimit; i++, total++) {
      const r = (k) => (hashCell(i + 977 * n, k, seed + 5) % 4096) / 4096,
        stray = r(0) < 0.125 ? 1.7 : 1,
        far = size * stray * sqrt(r(1)) * (0.35 + 0.65 * r(2)),
        turned = whole * r(3),
        // The school opens and closes as it goes.
        breath = 1 + 0.16 * sin(0.33 * clock + n),
        place = (time) =>
          at(
            1.25 * far * cos(turned) +
              0.5 * kind.long * sin((0.3 + 0.35 * r(4)) * time + 9 * r(5)),
            (min(0.62 * far, 0.62 * b + 1) * sin(turned) +
              0.4 * kind.long * sin((0.25 + 0.4 * r(6)) * time + 9 * r(7))) *
              breath,
            time,
          );
      const [x, z] = place(clock),
        [u, v] = place(clock + 0.12),
        [p, q] = place(clock + 0.5),
        dir = atan2(v - z, u - x),
        then = atan2(q - v, p - u),
        bend = atan2(sin(then - dir), cos(then - dir)),
        length = kind.long * (0.78 + 0.44 * r(8)),
        floor = bed(x, z),
        lift =
          0.42 * size * (r(9) - 0.5) * 1.1 +
          0.3 * kind.long * sin((0.4 + 0.3 * r(10)) * clock + 7 * r(11)),
        y = min(
          level - 0.6 - 0.3 * length,
          max(floor + 0.45 * length + 0.25, height + lift),
        ),
        // A few strokes, then a glide.
        effort = 0.34 + 0.4 * max(0, sin(0.9 * clock + 20 * r(12)));
      const f = (out[total] ??= {});
      f.kind = kind.body;
      f.x = x;
      f.y = y;
      f.z = z;
      f.dir = dir;
      f.pitch =
        0.12 *
        cos((0.4 + 0.3 * r(10)) * clock + 7 * r(11)) *
        (0.5 + 0.5 * r(13));
      f.length = length;
      f.floor = floor;
      f.bend = effort;
      f.turn = max(-1, min(1, 1.4 * bend));
      f.phase =
        (whole * (kind.beat * (0.9 + 0.2 * r(14)) * clock + r(12))) % whole;
      f.fins = (whole * (1.2 * clock + r(4))) % whole;
      f.seed = r(15);
      f.shade = r(16);
    }
  });
  out.length = total;
  return out;
}
