// The ground of a fishing village in a cleft of the cliffs, after Riomaggiore:
// a wild headland with low rocks at its foot, a stream that is now a lane, a
// harbour a few boats wide, a ramp of rock on its right that ends over the sea,
// and beyond it the cove where the railway comes into the open. Behind, the hill
// is cut into green terraces. Metres, the sea towards +z.
import { alongLine, fromLine } from "../streets/railway.mjs";
import { stepped } from "../streets/drystone.mjs";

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
  [-48, 24.5],
  [-36, 23.4],
  [-17, 23],
  [-13.6, 20.6],
  [1, 17],
  [12, 14.5],
]);
const right = course([
  [-48, 27],
  [-36, 27.3],
  [-17, 27.5],
  [-13, 28],
  [1, 30.3],
  [6.5, 30.6],
  [20, 32],
]);
const lane = course([
  // Behind the last houses the valley closes, green.
  [-48, 25],
  [-43, 18],
  [-38, 12],
  [-32, 9.8],
  [-22, 7.8],
  [-15, 6.7],
  [-13, 6.4],
  [-2, 4],
  // Under the lane the stream comes out of its arch.
  [-0.6, -1.3],
  [8, -1.6],
  [16, -2.6],
  [30, -10],
  [48, -34],
]);
// Where the high cliff meets the water, and the low rocks in front of it.
const cliff = course([
  [-38, 1],
  [-31, 6.5],
  [-25, 8],
  [-20, 1.5],
  [-15, 0.5],
  [-10.5, 7],
  [-6, 10],
  [0, 9.5],
  [5, 9],
  [18, 9],
]);
// A wall of rock; above it the fields begin. Beside the houses the wall goes on.
const bluff = (d, steep = 0.78) =>
  d < 4.8 ? 2.5 * d : d < 8 ? 12 + 0.62 * (d - 4.8) : 14 + steep * (d - 8);
// How high the hill may be.
const crest = course([
  [-38, 15],
  [-29, 18.5],
  [-20, 23],
  [-9, 31],
  [-6, 33],
]);
const reef = course([
  [-38, 5],
  [-31, 13],
  [-26, 18.5],
  [-21.5, 13],
  [-18, 6],
  [-13, 7],
  [-9, 11],
  [-5, 13],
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
export const bathing = (s, x, z) => {
  x -= s.offset ?? 0;
  return z > (x > 24 ? 11 : 8.5);
};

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
    min(0.75 * sea, 1.3 + 0.24 * sea) -
    2.2 * max(0, -3 - sea) +
    1.5 * (luck(1) - 0.5) +
    1.3 * a * (luck(2) - 0.2) -
    1.1 * b * luck(3)
  );
}

// On the right of the harbour the beds are thicker and make broad slabs.
export const thickness = (s, x, z) =>
  x - (s.offset ?? 0) > 30.5 && z > 11.6 ? 1.6 : 1;

// The two ends of the open line on the sea side, in the metres of the village.
const ends = new WeakMap();
function endsOf(line, offset) {
  let e = ends.get(line);
  if (!e || e.offset !== offset) {
    const at = (u) => {
      const [x, z] = fromLine(line, u, line.front);
      return [x - offset, z];
    };
    ends.set(line, (e = { offset, west: at(line.from), east: at(line.to) }));
  }
  return e;
}
// Behind the arch, a beach at the head of a cove. The cove opens straight to
// the sea, whichever way the line over it turns. Behind the platform the hill was
// cut back for the station: a bank that closes again after a few metres.
function cove(line, offset, x, z, y, seed, fields, noise) {
  const [u, v] = alongLine(line, x + offset, z),
    back = line.front - v,
    deep = back - (line.front - line.back),
    wide = max(line.from - 0.55 - u, u - line.to - 0.55, 0),
    { west, east } = endsOf(line, offset);
  if (deep >= -1.5) {
    if (deep < 7 && wide > 0) return y;
    const bank =
      0.95 * max(0, deep - 7) * (1 + 0.3 * noise(x * 0.2, 4, seed)) +
      1.1 * max(0, deep - 15) +
      1.5 * wide;
    return min(
      y,
      wide > 0 || deep > 7 ? fields(line.y + 1 + bank) : line.y + 1,
    );
  }
  if (back > 0 ? !wide : x > west[0] - 0.1 && x < east[0] + 0.4)
    return min(y, min(0.9, -1.7 + 0.75 * back));
  return y;
}

export function harbour(s, x, z, noise) {
  // The village keeps its own metres; the plate may have its middle elsewhere.
  const offset = s.offset ?? 0;
  x -= offset;
  // A shelf of stones along the shore, then the bed goes down to the deep.
  const floor =
      -s.depth * (0.36 + 0.64 * ease(15, 41, z + 2.5 * noise(x * 0.07, 1, 8))) +
      0.5 * noise(x * 0.11, z * 0.11, s.seed + 3) +
      1.7 * max(0, noise(x * 0.24, z * 0.24, s.seed + 14) - 0.12),
    rough =
      0.9 * noise(x * 0.14, z * 0.14, s.seed + 5) +
      0.4 * noise(x * 0.42, z * 0.38, s.seed + 6),
    wander = 1.1 * noise(x * 0.21, z * 0.21, s.seed + 9),
    // Shoulders and gullies of the open country, where no house stands close.
    folds =
      6.5 * noise(x * 0.052 + 11, z * 0.05, s.seed + 51) +
      2.2 * noise(x * 0.15, z * 0.13, s.seed + 52);
  // Left of the lane the village climbs: `deep` counts from the fronts of the
  // houses on the harbour.
  const deep = (13.3 - x) * 0.94 + (3.7 - z) * 0.34,
    hill =
      8 +
      15 * ease(4, 27, deep) +
      0.3 * max(0, deep - 15) +
      0.16 * max(0, -z - 12),
    // Behind the last houses the fields climb on.
    behind = 0.9 * max(0, -z - 37);
  const line = s.railway;
  let y = min(
    min(hill, crest(x)) +
      behind +
      rough * ease(8, 14, deep) +
      folds * ease(20, 30, deep),
    bluff(cliff(x) + wander - z, 0.78 + 2.1 * ease(-13, -7.5, x)),
  );
  // Above the cliffs the hill was cut into steps for the vines.
  const fields = (y) => (s.fields ? stepped(s.fields, x, z, y, s.seed) : y);
  y = fields(y);
  // Low rocks, good to lie on.
  const shore = reef(x) + wander - z;
  if (x < 19)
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
  if (x < 24) {
    y = min(y, off <= 0 ? low : max(low + 1.9 * off, z > 8 ? y : -9));
    // Behind the last houses the two sides of the valley meet.
    const end = fields(low - 0.35 * max(0, l - x));
    y += max(0, end - y) * ease(-17, -30, z);
  } else {
    // The other side goes up steeply, and carries a ramp towards the sea.
    const ramp =
        low * ease(4, -4, z) + (1 - ease(4, -4, z)) * 9.6 * ease(0, 13, z + 1),
      bank =
        max(low, ramp * ease(0.2, 1.6, off)) +
        0.95 * max(0, off - 2.2) * ease(13, 2, z) +
        0.5 * max(0, off - 9) * ease(4, 16, z) +
        rough * ease(3, 9, off),
      sea = brink(x) + wander - z;
    const top =
      behind +
      31 -
      3 * ease(36, 48, x) -
      5 * ease(48, 84, x) +
      folds * ease(38, 50, x);
    y = fields(min(off <= 0 ? low : bank, top));
    // Slabs that lean towards the water under the belvedere.
    const flat = slabs(x, z, sea) + 0.25 * noise(x * 0.7, z * 0.5, s.seed + 22);
    if (!line) y = min(y, flat);
    else {
      // Beyond them a second cove, and the headland where the line ends.
      const { west, east } = endsOf(line, offset),
        shore =
          west[1] +
          3 +
          (east[1] - west[1] + 9) * ease(east[0] - 1, east[0] + 2.5, x) +
          wander -
          z;
      // Towards the hill the slabs give way to the cliff the line comes out of.
      y = min(
        y,
        flat +
          30 *
            max(
              ease(west[0] - 7, west[0] + 2, x) *
                ease(west[1] + 3, west[1] - 7, z),
              ease(east[0] - 1, east[0] + 2.5, x),
              // Inland the valley climbs and closes behind the village.
              ease(-17, -30, z),
            ),
      );
      // Under water the bed goes over into that of the cove without a step.
      const face = max(-24, bluff(shore));
      if (face < y && (y < -1.2 || x > west[0] - 2.5))
        y += (face - y) * (y < -1.2 ? ease(west[0] - 9, west[0] - 1.5, x) : 1);
      y = cove(line, offset, x, z, y, s.seed, fields, noise);
    }
  }
  // The sea bed shelves away.
  const y0 = max(y, floor);
  return y < -2 ? max(floor, -2 + (y + 2) * 0.5) : y0;
}
