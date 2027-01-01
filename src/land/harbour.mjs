// The ground of a fishing village in a cleft of the cliffs, after Riomaggiore:
// a cove where the railway comes into the open, a headland with low rocks at its
// foot, a stream that is now a lane, a harbour a few boats wide, and a ramp of
// rock on its right that ends over the sea. Metres, the sea towards +z.
import { alongLine, fromLine } from "../streets/railway.mjs";

const { abs, hypot, max, min } = Math;

const ease = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// A line through points, softened at each of them.
function course(points) {
  const at = (v) => {
    if (v <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++)
      if (v <= points[i][0]) {
        const [a, p] = points[i - 1],
          [b, q] = points[i];
        return p + ((q - p) * (v - a)) / (b - a);
      }
    return points.at(-1)[1];
  };
  return (v) => (at(v - 0.9) + 2 * at(v) + at(v + 0.9)) / 4;
}
// The lane, going inland: its two sides and how high it is.
const left = course([
  [-42, 25],
  [-22, 22],
  [-13, 20.3],
  [1, 17],
  [12, 14.5],
]);
const right = course([
  [-42, 29],
  [-22, 29],
  [-13, 29.5],
  [1, 30],
  [6.5, 30.6],
  [20, 32],
]);
const lane = course([
  [-42, 25],
  [-30, 18],
  [-21, 10],
  [-15, 6.6],
  [-13, 6.4],
  [-2, 4],
  // Under the lane the stream comes out of its arch.
  [-0.6, -1.3],
  [8, -1.6],
  [16, -2.6],
  [30, -5],
]);
// Where the high cliff meets the water, and the low rocks in front of it.
const cliff = course([
  [-45, 5],
  [-38, 3],
  [-36.5, -2],
  [-14, -2],
  [-11.5, 7.5],
  [-6, 10],
  [0, 9.5],
  [5, 9],
  [18, 9],
]);
// A wall, a ledge where things grow, and a second wall.
const bluff = (d) =>
  d < 4.8 ? 2.5 * d : d < 8 ? 12 + 0.62 * (d - 4.8) : 14 + 2.9 * (d - 8);
// How high the hill may be.
const crest = course([
  [-45, 23],
  [-38, 24],
  [-30, 27],
  [-12, 33],
]);
const reef = course([
  [-9, 8],
  [-5, 12],
  [-1, 17],
  [4, 21.5],
  [9, 22.5],
  [13, 20],
  [15.5, 14],
  [18, 8],
]);
const brink = course([
  [27, 12],
  [30, 21],
  [33, 26],
  [37, 31.5],
  [41, 33.5],
  [45, 32.5],
]);

// Rocks that waves and bathers keep bare.
export const bathing = (x, z) => x > -8 && z > (x > 24 ? 11 : 8.5);

// Flat stones to lie on, as wide as a room: each leans its own way and stands
// a step above or below the next.
function slabs(x, z, sea) {
  const u = 0.92 * x + 0.4 * z,
    v = 0.92 * z - 0.4 * x,
    i = Math.floor(u / 3.1),
    j = Math.floor(v / 4.3 + 0.37 * i),
    luck = (k) => {
      const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
      return t - Math.floor(t);
    },
    a = u / 3.1 - i - 0.5,
    b = v / 4.3 + 0.37 * i - j - 0.5;
  return (
    min(0.75 * sea, 1.3 + 0.24 * sea) +
    1.5 * (luck(1) - 0.5) +
    1.3 * a * (luck(2) - 0.2) -
    1.1 * b * luck(3)
  );
}

// On the right of the harbour the beds are thicker and make broad slabs.
export const thickness = (x, z) => (x > 30.5 && z > 11.6 ? 1.6 : 1);

// Steps two metres high, each with its own edge.
function terraced(y, from, drift) {
  if (y < from) return y;
  const tall = 2.2,
    t = (y - from) / tall + 0.35 * drift,
    k = Math.floor(t);
  return (
    y + ease(from, from + 3, y) * tall * 0.85 * (k + ease(0.68, 1, t - k) - t)
  );
}

export function harbour(s, x, z, noise) {
  const floor = -s.depth + 0.5 * noise(x * 0.11, z * 0.11, s.seed + 3),
    rough =
      0.9 * noise(x * 0.14, z * 0.14, s.seed + 5) +
      0.4 * noise(x * 0.42, z * 0.38, s.seed + 6),
    wander = 1.1 * noise(x * 0.21, z * 0.21, s.seed + 9);
  // Left of the lane the village climbs: `deep` counts from the fronts of the
  // houses on the harbour.
  const deep = (13.3 - x) * 0.94 + (3.7 - z) * 0.34,
    hill =
      8 +
      15 * ease(5, 21, deep) +
      0.3 * max(0, deep - 15) +
      0.16 * max(0, -z - 12);
  let y = min(
    min(hill, crest(x)) + rough * ease(8, 14, deep),
    bluff(cliff(x) + wander - z),
  );
  // Behind the arches, a beach at the head of the cove. The cove opens straight
  // to the sea, whichever way the line over it turns.
  const line = s.railway;
  if (line) {
    const [u, v] = alongLine(line, x, z),
      back = line.front - v,
      [west] = fromLine(line, line.from, line.front),
      [east] = fromLine(line, line.to, line.front);
    if (
      back > 0
        ? u > line.from - 0.1 && u < line.to + 0.4
        : x > west - 0.1 && x < east + 0.4
    )
      y = min(
        y,
        back < line.front - line.back - 1.5
          ? -2.2 + 0.55 * max(0, back - 4)
          : line.y +
              1 +
              1.05 *
                max(0, back - (line.front - line.back) - 8.5) *
                (1 + 0.3 * noise(x * 0.2, 4, s.seed)),
      );
  }
  // Above the cliffs the hill was cut into steps for the vines.
  y = terraced(y, 15.5, noise(x * 0.16, z * 0.16, s.seed + 12));
  // Low rocks, good to lie on.
  const shore = reef(x) + wander - z;
  if (x > -11 && x < 19)
    y = max(
      y,
      min(
        // Ribs of upright beds, higher towards the wall, with gullies between.
        0.7 +
          0.23 * shore +
          1.5 * noise(x * 0.62 + z * 0.13, z * 0.13, s.seed) +
          0.5 * noise(x * 1.3, z * 0.4, s.seed + 2),
        shore * 1.5,
      ),
    );
  // The lane and its banks.
  const l = left(z),
    r = right(z),
    low = lane(z),
    off = max(l - x, x - r);
  if (x < 24) y = min(y, off <= 0 ? low : max(low + 1.9 * off, z > 8 ? y : -9));
  else {
    // The other side goes up steeply, and carries a ramp towards the sea.
    const ramp =
        low * ease(4, -4, z) + (1 - ease(4, -4, z)) * 9.6 * ease(0, 13, z + 1),
      bank =
        max(low, ramp * ease(0.2, 1.6, off)) +
        1.25 * max(0, off - 2.2) * ease(13, 2, z) +
        0.5 * max(0, off - 9) * ease(4, 16, z) +
        rough * ease(3, 9, off),
      sea = brink(x) + wander - z;
    y = terraced(
      min(off <= 0 ? low : bank, 32),
      13,
      noise(x * 0.16, z * 0.16, s.seed + 12),
    );
    // Slabs that lean towards the water under the belvedere.
    y = min(y, slabs(x, z, sea) + 0.25 * noise(x * 0.7, z * 0.5, s.seed + 22));
  }
  // The sea bed shelves away.
  const y0 = max(y, floor);
  return y < -2 ? max(floor, -2 + (y + 2) * 0.5) : y0;
}
