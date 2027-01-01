// A railway squeezed between two tunnels, as at Riomaggiore: a few dozen metres
// in the open, on stone arches over a cove, with a platform on each side. The
// line runs along x. Where it leaves the open it goes into the hill, through a
// vault wide enough for both tracks.
//   y        the top of the bed the tracks lie on
//   from, to the ends of the open stretch: a portal stands at each
//   front, back  its two sides, the sea one first
//   tracks   the middle of each track
//   arches   in the front wall, [middle, half width, height of the springing]
//   foot     how deep the front wall goes
//   bore     how far the tunnels go on, left and right, before the dark; without
//            it they reach the edges of the plate
//   turn     degrees the whole line is turned by, about the middle of its open
//            stretch: above zero its right end goes inland. All the numbers
//            here stay those of the line before it is turned
//   size     how big everything is beside a full-grown railway, 1 when left out
//   halt     1 when the line ends at `from`: a wall and a buffer, no tunnel
//   far      a second open stretch, with its own numbers: the same line comes out
//            of the hill there, and a small train goes to and fro (shuttle.mjs)
//   on       1 on a far stretch that the train enters at `from` and follows towards
//            `to`; without it the train comes in at `to`
//   coat     which paint that small train wears (props/train.js)
//   train    without `far`, one that stands still: [which track, where its first car ends, 1 when it heads for -x]
import { joinery, MAT } from "../buildings/joinery.mjs";
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;

export const archLimit = 8;
const stone = 0x9a9284,
  ring = 0xa39a88,
  brick = 0x9c6350,
  lime = 0xdcd8ce,
  cast = 0xa39d92,
  paving = 0xaaa49a,
  soot = 0x2c2a28,
  night = 0x070707;
// Everything a train needs: height and half width of the vault, the step up to
// a car, and how far a platform stays from the middle of its track.
export const gauge = { rise: 3.9, spring: 3.1, step: 0.55, clear: 1.72 };
export const middle = ({ tracks }) => (min(...tracks) + max(...tracks)) / 2;
export const sizeOf = (line) => line.size ?? 1;
// The stretches of a line that lie in the open.
export const stretches = (line) =>
  line ? [line, ...(line.far ? [line.far] : [])] : [];
const rad = (line) => ((line.turn ?? 0) * PI) / 180;
const hub = (line) => [(line.from + line.to) / 2, middle(line)];
// From a point of the plate to the numbers of the line, and back.
export function alongLine(line, x, z) {
  if (!line.turn) return [x, z];
  const [u, v] = hub(line),
    c = cos(rad(line)),
    s = sin(rad(line));
  return [u + (x - u) * c - (z - v) * s, v + (x - u) * s + (z - v) * c];
}
export function fromLine(line, a, b) {
  if (!line.turn) return [a, b];
  const [u, v] = hub(line),
    c = cos(rad(line)),
    s = sin(rad(line));
  return [u + (a - u) * c + (b - v) * s, v - (a - u) * s + (b - v) * c];
}
export const vault = (line) =>
  (max(...line.tracks) - min(...line.tracks)) / 2 +
  (gauge.clear + 1.9) * sizeOf(line);

// A point of an arch, t from 0 at one foot to 1 at the other.
const bow = ([u, half, spring, rise = half], t) => [
  u - half * cos(PI * t),
  spring + rise * sin(PI * t),
];

const LID = 1.6;
export const crown = (line) =>
  line.y + (gauge.spring + gauge.rise + LID) * sizeOf(line);
const outside = ({ from, to }, x) => max(from - 0.5 - x, x - to - 0.5);

// The ground gives way to the line: cut down to the bed in the open, and heaped
// over the vault where the line goes underground.
export function bedded(line, x, z, y) {
  for (const part of stretches(line)) y = cutFor(part, x, z, y);
  return y;
}
function cutFor(line, px, pz, y) {
  const [x, z] = alongLine(line, px, pz);
  const into = outside(line, x);
  if (line.halt && x < line.from) return y;
  if (into <= 0) {
    const off = max(line.back - z, z - line.front);
    return off < 0 ? min(y, line.y - 0.4) : y;
  }
  const off = max(
    abs(z - middle(line)) - vault(line) - 1.5,
    into - (line.bore?.[x < line.from ? 0 : 1] ?? Infinity),
  );
  // Above a mouth the hill leans back from the wall that holds it.
  // Beside it the slope goes on upwards, or the hill would end in a blade.
  const brow =
    crown(line) +
    0.5 +
    1.3 * into +
    1.5 * max(0, z - middle(line) - vault(line) - 1.6, line.back - 8 - z);
  return min(brow, max(y, crown(line) - 2.4 * max(0, off)));
}
// How high rock may stand at a point, and whether it stands in a mouth.
export function loading(line, px, pz) {
  let top = Infinity;
  for (const part of stretches(line)) {
    const [x, z] = alongLine(part, px, pz);
    if (outside(part, x) <= 0.2 && z > part.back - 0.3 && z < part.front + 0.1)
      top = min(top, part.y - 0.35);
  }
  return top;
}
export function inMouth(line, px, pz, more = 0) {
  return stretches(line).some((part) => {
    const [x, z] = alongLine(part, px, pz);
    return (
      !(part.halt && x < part.to - 3) &&
      abs(outside(part, x) - more / 2) < 1.1 + more / 2 &&
      abs(z - middle(part)) < vault(part) + 0.4 * min(1, more)
    );
  });
}
export const onRailway =
  (line) =>
  (px, pz, r = 0) =>
    stretches(line).some((part) => {
      const [x, z] = alongLine(part, px, pz);
      return (
        x > part.from - 1 - r &&
        x < part.to + 1 + r &&
        z > part.back - r &&
        z < part.front + r
      );
    });
// The cells of the ground that close a mouth are left out of its mesh: behind
// them, in the hollow of the model, runs the tunnel. Null when nothing changes.
export function mouths(line, p, height, whole) {
  if (!line) return null;
  const list = [];
  for (let i = 0; i < whole.length; i += 6) {
    let high = -Infinity,
      low = Infinity,
      closed = false;
    for (let k = 0; k < 6; k++) {
      const n = whole[i + k],
        y = height(n);
      high = max(high, y);
      low = min(low, y);
      closed ||= inMouth(line, p.x(n % p.nx), p.z(floor(n / p.nx)));
    }
    if (closed && high - low > 1.2) continue;
    for (let k = 0; k < 6; k++) list.push(whole[i + k]);
  }
  return new Uint32Array(list);
}

// A wall with arched openings. `at(u, y, out)` says where it stands: u along it,
// out in front of it.
export function arcade(g, at, { from, to, foot, top, arches, deep, tint }) {
  const shift = 50 + from * 1.7,
    face = (list, m, colour, out = 0, id = 1) =>
      g.face(...list.map(([u, y]) => at(u, y, out)), m, colour, {
        id,
        mapAt: list.map(([u, y]) => [shift + u, y - foot]),
      });
  const flat = (a, b, low, high) => {
    if (b - a < 0.02 || high - low < 0.02) return;
    const n = max(1, ceil((b - a) / 5));
    for (let i = 0; i < n; i++) {
      const c = a + ((b - a) * i) / n,
        d = a + ((b - a) * (i + 1)) / n;
      face(
        [
          [c, low],
          [d, low],
          [d, high],
          [c, high],
        ],
        MAT.masonry,
        tint ?? stone,
      );
    }
  };
  let u = from;
  for (const arch of [...arches].sort((a, b) => a[0] - b[0])) {
    const [c, half, spring, rise = half] = arch,
      n = max(10, 2 * ceil(half * 2.2));
    flat(u, c - half, foot, top);
    u = c + half;
    for (let i = 0; i < n; i++) {
      const a = bow(arch, i / n),
        b = bow(arch, (i + 1) / n);
      face([a, b, [b[0], top], [a[0], top]], MAT.masonry, tint ?? stone);
      // The barrel, seen from below.
      const run = hypot(b[0] - a[0], b[1] - a[1]),
        along = i * run;
      g.face(
        at(...b, 0),
        at(...a, 0),
        at(...a, -deep),
        at(...b, -deep),
        MAT.masonry,
        tint ?? stone,
        {
          id: 1,
          shade: 0.72,
          mapAt: [
            [along + run, 0],
            [along, 0],
            [along, deep],
            [along + run, deep],
          ],
        },
      );
    }
    for (const side of [-1, 1]) {
      const x = c + side * half,
        q = [
          at(x, foot, 0),
          at(x, foot, -deep),
          at(x, spring, -deep),
          at(x, spring, 0),
        ];
      if (spring - foot > 0.02)
        g.face(
          ...(side < 0 ? q : [q[1], q[0], q[3], q[2]]),
          MAT.masonry,
          tint ?? stone,
          {
            id: 1,
            shade: 0.72,
            mapAt: [
              [20, 0],
              [20 + deep, 0],
              [20 + deep, spring - foot],
              [20, spring - foot],
            ],
          },
        );
    }
    // The ring: dressed stones, one by one, a hand proud of the wall.
    const long = (PI * (half + rise)) / 2,
      stones = max(9, 2 * round(long / 0.72) + 1),
      tall = min(0.85, 0.42 + 0.05 * half);
    for (let i = 0; i < stones; i++) {
      const gap = 0.0022,
        a = bow(arch, i / stones + gap),
        b = bow(arch, (i + 1) / stones - gap),
        out = 0.07 + 0.035 * g.random(),
        big = [c, half + tall, spring, rise + tall],
        p = bow(big, i / stones + gap),
        q = bow(big, (i + 1) / stones - gap),
        shade = 0.84 + 0.3 * g.random(),
        m = 30 * g.random(),
        put = (list) =>
          g.face(...list, MAT.coping, ring, {
            shade,
            id: 1,
            u: m,
          });
      if (min(p[1], q[1]) > top) continue;
      put([at(...a, out), at(...b, out), at(...q, out), at(...p, out)]);
      put([at(...p, out), at(...q, out), at(...q, 0), at(...p, 0)]);
      put([at(...b, out), at(...a, out), at(...a, -0.2), at(...b, -0.2)]);
      put([at(...a, out), at(...p, out), at(...p, 0), at(...a, 0)]);
      put([at(...q, out), at(...b, out), at(...b, 0), at(...q, 0)]);
    }
  }
  flat(u, to, foot, top);
}

// A low wall with a coping, along x or along z.
function parapet(g, from, to, y, z, high) {
  g.wall(
    (from + to) / 2,
    y + high / 2,
    z,
    to - from,
    high,
    0.42,
    MAT.masonry,
    stone,
    {
      foot: y,
      top: y + high,
    },
  );
  const n = max(1, round((to - from) / 1.25));
  for (let i = 0; i < n; i++)
    g.box(
      from + ((to - from) * (i + 0.5)) / n,
      y + high + 0.05,
      z,
      (to - from) / n - 0.012,
      0.1,
      0.54,
      MAT.coping,
      cast,
      0.88 + 0.2 * g.random(),
    );
}

function portal(g, line, side, edge, over) {
  const { y, front, back } = line,
    k = sizeOf(line),
    spring = y + gauge.spring * k,
    rise = gauge.rise * k,
    x = side < 0 ? line.from : line.to,
    c = middle(line),
    half = vault(line),
    top = spring + rise + 1.5 * k,
    // u runs to the right of whoever looks into the tunnel.
    at = (u, h, out) => [x - side * out, h, c + side * u],
    near = side > 0 ? back - c : c - front,
    far = side > 0 ? front - c : c - back,
    deep = max(2, abs(edge - x) - 0.35);
  arcade(g, at, {
    from: near,
    to: far,
    foot: y - 1,
    top,
    arches: [[0, half, spring, rise]],
    deep,
  });
  // The last of it is only dark.
  const fill = (d) => [
    at(-half, y - 1, -d),
    at(half, y - 1, -d),
    at(half, spring + rise, -d),
    at(-half, spring + rise, -d),
  ];
  g.face(...fill(deep - 0.02), MAT.lining, night);
  g.face(
    at(-half, y - 0.02, 0),
    at(half, y - 0.02, 0),
    at(half, y - 0.02, -deep),
    at(-half, y - 0.02, -deep),
    MAT.boarded,
    soot,
  );
  // Courses of brick, a cornice and a wall above it that holds the hill.
  const strip = (h, tall, out, m, colour) => {
    const a = at(near, h, out),
      b = at(far, h, out);
    g.box(
      x - (side * out) / 2,
      h + tall / 2,
      (a[2] + b[2]) / 2,
      out,
      tall,
      abs(a[2] - b[2]),
      m,
      colour,
    );
  };
  strip(top - 0.62 * k, 0.3 * k, 0.12, MAT.masonry, brick);
  strip(top - 0.32 * k, 0.32 * k, 0.34 * k, MAT.coping, brick);
  g.wall(
    x + side * 0.24,
    top + 0.75 * k,
    (front + back) / 2,
    0.48,
    1.5 * k,
    front - back,
    MAT.masonry,
    stone,
    { foot: top, top: top + 1.5 * k },
  );
  strip(top + 1.5 * k, 0.12, 0.1, MAT.coping, brick);
  // A bank of stone behind that wall, where the ground is open over the mouth.
  const bank = [
    [-0.4, crown(line) + 0.62 * k],
    [-3.6, max(crown(line) + 0.5, min(crown(line) + 4.7, over + 0.1))],
  ];
  // It goes on a little where the hill is, never over the sea.
  const left = half + (side > 0 ? 2.6 : 1.2),
    wide = left + half + (side < 0 ? 2.6 : 1.2);
  for (let i = 0; i < 6; i++) {
    const a = -left + (wide * i) / 6,
      b = a + wide / 6;
    g.face(
      at(a, bank[0][1], bank[0][0]),
      at(b, bank[0][1], bank[0][0]),
      at(b, bank[1][1], bank[1][0]),
      at(a, bank[1][1], bank[1][0]),
      MAT.masonry,
      stone,
      {
        id: 1,
        mapAt: [
          [a + 70, 0],
          [b + 70, 0],
          [b + 70, 5.2],
          [a + 70, 5.2],
        ],
      },
    );
  }
  // Two plastered shafts beside the mouth.
  for (const s of [-1, 1]) {
    const z = c + s * (half + 1.35 * k);
    if (z > front - 0.6 || z < back + 0.6) continue;
    const high = top - y + 3.1 * k,
      wide = 1.7 * k;
    g.wall(
      x - side * 0.44 * wide,
      y + high / 2,
      z,
      wide,
      high,
      wide,
      MAT.riviera,
      lime,
      {
        foot: y,
        top: y + high,
      },
    );
    g.box(
      x - side * 0.44 * wide,
      y + high + 0.07,
      z,
      wide + 0.25,
      0.14,
      wide + 0.25,
      MAT.coping,
      cast,
    );
  }
}

function platform(g, line, z, outer, way) {
  // `way` is the side its track lies on, +1 towards the sea.
  const { y, from, to } = line,
    k = sizeOf(line),
    high = (gauge.step + 0.4) * k,
    edge = z - way * gauge.clear * k,
    wide = abs(outer - edge),
    c = (edge + outer) / 2,
    long = to - from;
  g.box(
    (from + to) / 2,
    y + high / 2 - 0.02,
    c,
    long,
    high - 0.04,
    wide,
    MAT.boarded,
    cast,
  );
  const n = max(1, ceil(long / 2)),
    // The stones of the edge are an object of their own, 1.2 m wide.
    rest = max(0.02, wide - 1.2 * k),
    m = max(1, round(rest / 1.3));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      g.box(
        from + (long * (i + 0.5)) / n,
        y + high - 0.02,
        outer + way * rest * ((j + 0.5) / m),
        long / n - 0.012,
        0.05,
        rest / m - 0.012,
        MAT.coping,
        paving,
        0.86 + 0.22 * g.random(),
      );
  return { top: y + high + 0.005, edge, wide, c };
}

function lay(g, line, ends) {
  const { y, from, to, tracks } = line,
    [lo, hi] = ends,
    k = sizeOf(line),
    step = 6 * k,
    half = PI / 2;
  // Six metres at a time, whole lengths only, and never past the plate.
  const pieces = floor((hi - lo) / step),
    start = (lo + hi) / 2 - (pieces * step) / 2;
  tracks.forEach((z, n) => {
    for (let i = 0; i < pieces; i++)
      g.object(
        (i * 7 + n * 3) % 5 === 1 ? "track_old" : "track",
        start + step * (i + 0.5),
        y - 0.02,
        z,
        half + ((i + n) % 2) * PI,
        k,
      );
  });
  // A small line runs on oil: no wires over it.
  if (k < 0.9) return { masts: 3, first: from + 4, gap: (to - from - 8) / 2 };
  // Each track has its own masts, on the far side of its platform edge.
  const gap = 12,
    masts = max(2, floor((to - from - 4) / gap) + 1),
    first = (from + to) / 2 - ((masts - 1) * gap) / 2;
  for (const [z, way] of [
    [min(...tracks), -1],
    [max(...tracks), 1],
  ])
    for (let i = 0; i < masts; i++)
      g.object(
        "mast",
        first + i * gap,
        y,
        z + way * (gauge.clear + 1.4),
        way < 0 ? -half : half,
      );
  for (const z of tracks)
    for (let x = (from + to) / 2 - 12 * floor((to - from) / 24 + 0.5); ;) {
      g.object("wires", x, y, z, half);
      x += 24;
      if (x + 12 > hi || x - 12 > to) break;
    }
  return { masts, first, gap };
}

export const cars = { long: 25.35 };
// Where the cars of a train stand: whole ones, inside the plate.
export function rake({ tracks, train, far }, [lo, hi]) {
  if (!train || far) return [];
  const [k, head, flip = 0] = train,
    way = flip ? 1 : -1,
    list = [];
  for (let i = 0; i < 12; i++) {
    const x = head + way * (i + 0.5) * cars.long;
    if (x - 12.7 < lo || x + 12.7 > hi) break;
    list.push([i ? "car_mid" : "car_end", x, tracks[k], flip]);
  }
  return list;
}

export const castRailway = (line, p, ground, known, shade) =>
  stretches(line).map((part, i) =>
    castStretch(part, "ferrovia" + (i || ""), p, ground, known, shade),
  );
function castStretch(line, id, p, ground, known, shade) {
  const // What the hill does behind the line, every two metres.
    n = max(1, round((line.to - line.from) / 2)),
    hill = Array.from(
      { length: n + 1 },
      (_, i) =>
        round(
          10 *
            ground(
              ...fromLine(
                line,
                line.from + ((line.to - line.from) * i) / n,
                line.back - 1.4,
              ),
            ),
        ) / 10,
    ),
    // And how high it stands just behind each mouth.
    over = [line.from - 4.1, line.to + 4.1].map(
      (x) =>
        round(
          10 *
            min(
              ...[-4, 0, 4].map((d) =>
                ground(...fromLine(line, x, middle(line) + d)),
              ),
            ),
        ) / 10,
    ),
    key = JSON.stringify([line, p.width, hill, over]);
  shade?.(
    ...fromLine(line, (line.from + line.to) / 2, (line.front + line.back) / 2),
    (line.to - line.from) / 2,
    0.3,
    (line.front - line.back) / 2,
    rad(line),
  );
  // The mesh keeps the numbers of the line; its place on the plate turns it.
  const [x, z] = fromLine(line, 0, 0);
  return {
    h: { id, x, z, angle: line.turn ?? 0, w: 1, d: 1, stair: true },
    y: 0,
    key,
    mesh: known?.[id] === key ? null : build(line, p, hill, over),
  };
}

// The wall that holds the hill behind the line, as high as it needs to be.
function hold(g, { from, to, y, back, size = 1 }, slope) {
  const n = slope.length - 1,
    at = (i) => from + ((to - from) * i) / n,
    // A small line that runs along a slope has no wall where the slope is lower.
    top = (i) =>
      size < 1 && slope[i] < y + 0.4
        ? y - 0.5
        : max(y + 1.9 * size, min(y + 9, slope[i] + 0.55)),
    face = (list, m, colour) =>
      g.face(...list, m, colour, {
        id: 1,
        mapAt: list.map((q) => [90 + q[0] + q[2], q[1] - y]),
      });
  for (let i = 0; i < n; i++) {
    const a = at(i),
      b = at(i + 1),
      s = top(i),
      t = top(i + 1);
    if (max(s, t) < y) continue;
    const // It leans on the hill: thinner as it rises.
      z = (h) => back + 0.16 - 0.09 * (h - y);
    face(
      [
        [a, y - 0.6, z(y - 0.6)],
        [b, y - 0.6, z(y - 0.6)],
        [b, t, z(t)],
        [a, s, z(s)],
      ],
      MAT.masonry,
      stone,
    );
    face(
      [
        [a, s, z(s) + 0.06],
        [b, t, z(t) + 0.06],
        [b, t, back - 1.3],
        [a, s, back - 1.3],
      ],
      MAT.coping,
      cast,
    );
  }
}

// Where a line ends: a wall that closes its deck, and two buffers on a beam.
function buffer(g, line) {
  const { from, y, front, back, foot } = line,
    k = sizeOf(line),
    c = middle(line);
  arcade(g, (u, h, out) => [from - out, h, c + u], {
    from: back - c,
    to: front - c,
    foot,
    top: y + 0.15,
    arches: [],
    deep: 1,
  });
  g.wall(
    from + 0.21,
    y + 0.4,
    (front + back) / 2,
    0.42,
    1.1,
    front - back,
    MAT.masonry,
    stone,
    { foot: y - 0.15, top: y + 0.95 },
  );
  g.box(
    from + 0.21,
    y + 1,
    (front + back) / 2,
    0.56,
    0.1,
    front - back,
    MAT.coping,
    cast,
  );
  g.box(from + 1.2, y + 0.95 * k, c, 0.3, 0.42 * k, 2.5 * k, MAT.wood, brick);
  for (const s of [-1, 1]) {
    g.box(
      from + 1.05,
      y + 0.5 * k,
      c + 0.8 * s * k,
      0.34,
      1 * k,
      0.24,
      MAT.wood,
      soot,
    );
    g.box(
      from + 1.45,
      y + 0.95 * k,
      c + 0.85 * s * k,
      0.24,
      0.34 * k,
      0.34 * k,
      MAT.coping,
      soot,
    );
  }
}

const reachOf = ({ from, to, bore, halt, turn }, p) => [
  halt
    ? from
    : max(turn ? -Infinity : -p.hx + 0.3, from - (bore?.[0] ?? Infinity)),
  min(turn ? Infinity : p.hx - 0.3, to + (bore?.[1] ?? Infinity)),
];

function build(line, p, slope, over) {
  const g = joinery(4177),
    { y, from, to, front, back, foot, arches } = line,
    k = sizeOf(line),
    single = line.tracks.length === 1,
    ends = reachOf(line, p),
    sea = max(...line.tracks),
    hill = min(...line.tracks),
    half = PI / 2;
  hold(g, line, slope);
  arcade(g, (u, h, out) => [u, h, front + out], {
    from,
    to,
    foot,
    top: y + 0.15,
    arches,
    deep: min(9, front - back - 1),
  });
  // The deck over the arches, and its edge.
  const inner = line.halt ? from + 0.3 : from;
  g.box(
    (inner + to) / 2,
    y - 0.3,
    (front + back) / 2,
    to - inner,
    0.5,
    front - back - 0.05,
    MAT.boarded,
    soot,
  );
  g.box(
    (from + to) / 2,
    y + 0.1,
    front + 0.06,
    to - from,
    0.24,
    0.4,
    MAT.coping,
    cast,
  );
  const square = platform(g, line, hill, back + 0.2, 1),
    quay = single ? null : platform(g, line, sea, front - 0.3, -1);
  parapet(
    g,
    from,
    to,
    quay ? quay.top - 0.9 : y - 0.1,
    front - 0.21,
    single ? 0.85 : 1.9,
  );
  for (const side of line.halt ? [1] : [-1, 1])
    portal(g, line, side, ends[side < 0 ? 0 : 1], over[side < 0 ? 0 : 1]);
  if (line.halt) buffer(g, line);
  const { masts, first, gap } = lay(g, line, ends);
  // Yellow lines, lamps between the masts, benches with their backs to the wall.
  for (const [q, way] of [
    [quay, -1],
    [square, 1],
  ]) {
    if (!q) continue;
    const n = floor((to - from) / (6 * k)),
      start = (from + to) / 2 - 3 * k * (n - 1);
    for (let i = 0; i < n; i++)
      g.object(
        "platform_edge",
        start + 6 * k * i,
        q.top - 0.95 * k,
        q.edge - way * 0.6 * k,
        way > 0 ? half : -half,
        k,
      );
    for (let i = 0; i < masts - 1; i++) {
      const x = first + gap * (i + 0.5);
      g.object(
        "platform_lamp",
        x,
        q.top,
        q.c - way * 0.32 * q.wide,
        way > 0 ? -half : half,
        k,
      );
      if (q.wide > 2)
        g.object(
          "platform_bench",
          x + 3.4,
          q.top,
          q.c - way * (q.wide / 2 - 0.75),
          way > 0 ? 0 : PI,
          (1 + k) / 2,
        );
    }
  }
  if (!single) g.object("signal", from + 2.6, y, (sea + hill) / 2, -half);
  for (const [name, x, z, flip] of rake(line, ends))
    g.object(name, x, y, z, flip ? -half : half);
  return g.finish();
}
