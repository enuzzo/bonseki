// The house over the sea: three storeys of glass between thin slabs that reach
// out one over the other, a terrace, and a pool that leaves the rock and hangs
// above the waves. Built as the real ones are: board-marked concrete, a basin
// with a chamfered belly on tapering fins, timber below every slab. The front,
// towards +Z, looks at the sea; the basin lies along the -X side.
import { MAT } from "./joinery.mjs";
import { dimensionsOf } from "../streets/lot.mjs";
import { rooms, scatter } from "./rooms.mjs";
const { PI, min, max, round, hypot } = Math;
const { concrete, wood, metal, stone, glass, clear, steel, deck } = MAT;
const { flagstone, cushion, soffit, glow, fire } = MAT;

const cast = 0xbdb5a6,
  pale = 0xcfc7b6,
  dark = 0x23211f,
  cedar = 0xa5683d,
  ipe = 0x7d5b45,
  linen = 0xe6e0d4,
  sand = 0xc9b79a,
  amber = 0xffa14e;

// The water, in metres from the middle of the house: x, z, and its depth. The
// sides at x0 and z1 are clear acrylic. pool.js reads the same numbers.
export const basin = {
  x0: -8.3,
  x1: -4.2,
  z0: -0.4,
  z1: 11.4,
  y: -0.03,
  deep: 1.4,
};
const LEVEL = 3.1;
// x0, x1, z0, z1 of the glass on each floor, and of the slab above it.
const glazing = [
  [-3.1, 3.7, -6.5, 0.7],
  [-5, 3.7, -6.5, -0.3],
  [-1.3, 3.7, -6.5, -0.9],
];
const slabs = [
  [-6.4, 6.6, -7, 2.6],
  [-5.6, 7.5, -7, 1.5],
  [-3.7, 7.1, -7.3, 2.5],
];
const core = [3.7, 6.5, -6.9, -1.4];
// What the pool mirrors and what shades it: boxes, each with what it is made of
// (0 slab, 1 glass, 2 concrete).
export const masses = [
  ...slabs.map(([a, b, c, d], i) => [
    a,
    b,
    LEVEL * (i + 1) - 0.32,
    LEVEL * (i + 1),
    c,
    d,
    0,
  ]),
  ...glazing.map(([a, b, c, d], i) => [
    a,
    b,
    LEVEL * i,
    LEVEL * (i + 1) - 0.32,
    c,
    d,
    1,
  ]),
  [core[0], core[1], 0, 3 * LEVEL + 0.9, core[2], core[3], 2],
];
// Ground that the house covers beyond its lot: nothing tall grows there.
export const reach = [basin.x0 - 0.9, basin.x1, basin.z0 - 0.8, basin.z1 + 0.9];

// Panes from floor to ceiling between hair-thin posts, one room behind each
// stretch of them. x runs along the wall, z = 0 is its face.
function glazed(g, key, long, y, tall) {
  const n = max(1, round(long / 1.7)),
    step = long / n;
  rooms(
    n,
    step,
    "villa",
    // Somebody is at home, and nobody draws a curtain on the ocean.
    (k, j) => {
      const v = scatter(g.house, key, k, j);
      return j === 3 ? 0.3 + 0.5 * v : v;
    },
    (first, span, room) => {
      for (let i = first; i < first + span; i++) {
        const x = (i + 0.5) * step - long / 2,
          w = step - 0.045;
        g.face(
          [x - w / 2, y, -0.04],
          [x + w / 2, y, -0.04],
          [x + w / 2, y + tall, -0.04],
          [x - w / 2, y + tall, -0.04],
          glass,
          0xffffff,
          {
            id: room.seed,
            room: {
              ...room,
              x: x + long / 2 - (first + span / 2) * step,
              y: 0.03,
            },
          },
        );
      }
    },
    6.4,
  );
  for (let i = 0; i <= n; i++)
    g.box(
      i * step - long / 2,
      y + tall / 2,
      -0.01,
      0.045,
      tall,
      0.11,
      metal,
      dark,
    );
  g.box(0, y + 0.025, 0, long, 0.05, 0.13, metal, dark);
  g.box(0, y + tall - 0.03, 0, long, 0.06, 0.13, metal, dark);
}

// Concrete keeps the print of the boards it was poured against. A wall that may
// lean: `lo` and `hi` are how far its foot and its head stand out.
function boards(g, long, y0, y1, lo = 0, hi = 0, narrow = 1) {
  const n = max(1, round(long / 0.155));
  for (let i = 0; i < n; i++) {
    const a = (i / n - 0.5) * long - 0.006,
      b = ((i + 1) / n - 0.5) * long + 0.006,
      e = 0.012 * (g.random() - 0.5),
      shade = 0.88 + 0.2 * g.random();
    g.face(
      [a * narrow, y0, lo + e],
      [b * narrow, y0, lo + e],
      [b, y1, hi + e],
      [a, y1, hi + e],
      concrete,
      cast,
      { shade },
    );
  }
}
// Four walls of boards around a box given by its sides.
function poured(g, [x0, x1, z0, z1], y0, y1, spread = 0) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    w = x1 - x0,
    d = z1 - z0;
  for (let i = 0; i < 4; i++) {
    const long = i % 2 ? d : w,
      out = (i % 2 ? w : d) / 2;
    g.at(x, 0, z, (i * PI) / 2, () =>
      boards(g, long, y0, y1, out + spread, out, (long + 2 * spread) / long),
    );
  }
  g.face(
    [x0, y1, z1],
    [x1, y1, z1],
    [x1, y1, z0],
    [x0, y1, z0],
    concrete,
    cast,
  );
}

// A slab: a clean concrete edge with a drip, timber below, and what is walked on.
function plate(g, [x0, x1, z0, z1], top, floor, edge = 0.3) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    w = x1 - x0,
    d = z1 - z0,
    low = top - edge;
  g.box(x, top - edge / 2, z, w, edge, d, concrete, pale);
  g.box(x, low - 0.03, z, w - 0.16, 0.06, d - 0.16, metal, dark);
  const s = 0.14;
  g.face(
    [x0 + s, low - 0.065, z0 + s],
    [x1 - s, low - 0.065, z0 + s],
    [x1 - s, low - 0.065, z1 - s],
    [x0 + s, low - 0.065, z1 - s],
    soffit,
    cedar,
  );
  if (floor)
    g.face(
      [x0 + 0.2, top + 0.012, z1 - 0.2],
      [x1 - 0.2, top + 0.012, z1 - 0.2],
      [x1 - 0.2, top + 0.012, z0 + 0.2],
      [x0 + 0.2, top + 0.012, z0 + 0.2],
      deck,
      ipe,
    );
}

// Sheets of glass in a shoe, with a rail thin enough to forget.
function balustrade(g, a, b, y) {
  const long = hypot(b[0] - a[0], b[1] - a[1]),
    n = max(1, round(long / 1.6)),
    p = (t, h) => [a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.012) / n,
      v = (i + 0.988) / n;
    g.face(p(u, 0.03), p(v, 0.03), p(v, 1), p(u, 1), clear, 0xffffff);
  }
  g.rod(p(0, 0.03), p(1, 0.03), 0.07, metal, dark);
  g.rod(p(0, 1.02), p(1, 1.02), 0.034, steel, 0x9a9894, 6);
}

function sofa(g, x, z, yaw, long, arm = 0) {
  g.at(x, 0.02, z, yaw, () => {
    g.box(0, 0.09, 0, long, 0.1, 0.92, wood, ipe);
    const n = max(1, round(long / 0.85)),
      w = long / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w - long / 2;
      g.box(
        u,
        0.26,
        0.05,
        w - 0.025,
        0.22,
        0.86,
        cushion,
        linen,
        0.97 + 0.06 * g.random(),
      );
      g.at(u, 0.54, -0.33, 0, () => {
        g.face(
          [-w / 2 + 0.02, -0.16, 0.1],
          [w / 2 - 0.02, -0.16, 0.1],
          [w / 2 - 0.02, 0.2, 0],
          [-w / 2 + 0.02, 0.2, 0],
          cushion,
          linen,
        );
        g.box(0, 0.02, -0.05, w - 0.03, 0.36, 0.13, cushion, linen);
      });
      if (g.random() > 0.4)
        g.at(
          u + 0.15 * (g.random() - 0.5),
          0.5,
          -0.14,
          0.3 * (g.random() - 0.5),
          () =>
            g.box(
              0,
              0,
              0,
              0.42,
              0.34,
              0.13,
              cushion,
              [sand, 0x8a6a4c, 0x55606a][(3 * g.random()) | 0],
            ),
        );
    }
    if (arm)
      g.box((arm * (long - 0.2)) / 2, 0.4, 0, 0.2, 0.2, 0.9, cushion, linen);
  });
}
function lounger(g, x, z, yaw) {
  g.at(x, 0.02, z, yaw, () => {
    for (const s of [-1, 1]) {
      g.box(s * 0.31, 0.2, 0, 0.05, 0.06, 1.95, wood, cedar);
      for (const t of [-0.8, 0.75])
        g.box(s * 0.31, 0.1, t, 0.05, 0.2, 0.06, wood, cedar);
    }
    g.box(0, 0.28, 0.32, 0.66, 0.1, 1.28, cushion, linen);
    g.face(
      [-0.33, 0.33, -0.3],
      [0.33, 0.33, -0.3],
      [0.33, 0.78, -0.95],
      [-0.33, 0.78, -0.95],
      cushion,
      linen,
    );
    g.face(
      [0.33, 0.23, -0.34],
      [-0.33, 0.23, -0.34],
      [-0.33, 0.7, -1.02],
      [0.33, 0.7, -1.02],
      cushion,
      linen,
      { shade: 0.8 },
    );
    for (const s of [-1, 1]) {
      const q = [
        [s * 0.33, 0.23, -0.34],
        [s * 0.33, 0.33, -0.3],
        [s * 0.33, 0.78, -0.95],
        [s * 0.33, 0.7, -1.02],
      ];
      g.face(...(s > 0 ? q.reverse() : q), cushion, linen);
    }
    g.box(0, 0.36, 0.55, 0.4, 0.05, 0.3, cushion, sand);
  });
}

function pool(g, foot) {
  const { x0, x1, z0, z1, deep } = basin,
    lip = 0.42,
    bed = -deep - 0.02,
    under = bed - 0.34;
  const a = x0 - lip,
    b = x1 + 0.3,
    c = z0 - 0.3,
    d = z1 + lip,
    x = (a + b) / 2,
    z = (c + d) / 2;
  // The tray that carries the water, with the gutter that takes what spills.
  g.box(x, (bed + under) / 2, z, b - a, bed - under, d - c, concrete, pale);
  for (const [u, v, w, l] of [
    [a + 0.05, z, 0.1, d - c],
    [x, d - 0.05, b - a, 0.1],
  ])
    g.box(u, bed + 0.09, v, w, 0.18, l, concrete, pale);
  g.box(a + 0.26, bed + 0.012, z, 0.3, 0.02, d - c - 0.3, metal, 0x3a3733);
  g.box(x, bed + 0.012, d - 0.26, b - a - 0.3, 0.02, 0.3, metal, 0x3a3733);
  // Solid at the back and along the terrace.
  g.box(
    (x1 + b) / 2,
    bed / 2,
    z - lip / 2,
    b - x1 - 0.02,
    -bed,
    d - c - lip,
    concrete,
    cast,
  );
  g.box(x, bed / 2, (c + z0) / 2, b - a, -bed, z0 - c - 0.02, concrete, cast);
  g.box(
    (a + b) / 2,
    0.012,
    (c + z0) / 2,
    b - a,
    0.05,
    z0 - c + 0.04,
    flagstone,
    pale,
  );
  g.box(
    (x1 + b) / 2,
    0.012,
    z,
    b - x1 + 0.04,
    0.05,
    d - c - lip,
    flagstone,
    pale,
  );
  // Its belly: every side draws in towards the beam that holds it up.
  const low = under - 1.25,
    A = [a + 0.1, d - 0.1],
    B = [b - 0.1, d - 0.1],
    C = [b - 0.1, c + 0.1],
    D = [a + 0.1, c + 0.1];
  const e = [a + 1.25, d - 2.7],
    f = [b - 1.05, d - 2.7],
    h = [b - 1.05, c + 0.1],
    k = [a + 1.25, c + 0.1];
  const sides = [
    [A, B, f, e],
    [B, C, h, f],
    [D, A, e, k],
  ];
  for (const [p, q, r, s] of sides) {
    const long = hypot(q[0] - p[0], q[1] - p[1]),
      n = round(long / 0.19),
      mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    for (let i = 0; i < n; i++) {
      const [px, pz] = mix(p, q, i / n),
        [qx, qz] = mix(p, q, (i + 1) / n),
        [rx, rz] = mix(s, r, (i + 1) / n),
        [sx, sz] = mix(s, r, i / n);
      g.face(
        [sx, low, sz],
        [rx, low, rz],
        [qx, under, qz],
        [px, under, pz],
        concrete,
        cast,
        {
          shade: 0.88 + 0.18 * g.random(),
        },
      );
    }
  }
  g.face(
    [k[0], low, k[1]],
    [h[0], low, h[1]],
    [f[0], low, f[1]],
    [e[0], low, e[1]],
    concrete,
    cast,
  );
  // Fins, wider at the foot, that go down until they find rock.
  for (const [at, thick] of [
    [4.4, 0.8],
    [8.2, 0.9],
  ])
    poured(
      g,
      [k[0] + 0.25, h[0] - 0.2, at - thick / 2, at + thick / 2],
      max(foot, -13),
      low + 0.02,
      0.55,
    );
}

function steps(g) {
  // Down from the gallery along the house to the path, a strip of light in each.
  const n = 5,
    rise = 0.17,
    run = 0.42;
  for (let i = 0; i < n; i++) {
    const x = -4.7 - i * run,
      y = -i * rise;
    g.box(x - run / 2, y - 0.62, -2.6, run + 0.04, 1.2, 2.3, concrete, pale);
    g.box(x - run - 0.03, y - 0.075, -2.6, 0.02, 0.025, 2.1, glow, amber);
  }
  for (const z of [-3.95, -1.25]) {
    g.box(-5.75, -0.55, z, 2.6, 1.5, 0.24, concrete, cast);
    g.box(-5.75, 0.21, z, 2.6, 0.03, 0.26, flagstone, pale);
  }
}

export function coastHouse(g, h, site) {
  const { walls } = dimensionsOf(h);
  g.house = 1 + (h.id ?? 0) + 31 * (h.variant ?? 0);
  const foot = max(-16, min(-1.6, site.lo - 0.35));

  // Terrace and gallery: one slab on a wall that draws back from the edge.
  poured(g, [-3.5, 3.2, -6.8, 3.4], max(foot, -4), -0.34, 0.3);
  const x0 = -3.9,
    x1 = 6.9,
    z0 = -7,
    z1 = 7;
  g.box(
    (x0 + x1) / 2,
    -0.17,
    (z0 + z1) / 2,
    x1 - x0,
    0.32,
    z1 - z0,
    concrete,
    pale,
  );
  g.box((x0 + x1) / 2, -0.355, z1 - 1.2, x1 - x0 - 0.3, 0.06, 2.1, metal, dark);
  const board = (a, b, c, d) =>
    g.face(
      [a, 0.006, d],
      [b, 0.006, d],
      [b, 0.006, c],
      [a, 0.006, c],
      deck,
      ipe,
    );
  board(x0, x1 - 0.12, 4.9, z1 - 0.12);
  const tile = 0.98;
  for (let z = 0.75; z < 4.85; z += tile)
    for (let x = x0; x < x1 - 0.2; x += tile * 1.35) {
      const w = min(tile * 1.35, x1 - 0.12 - x) - 0.012,
        d = min(tile, 4.9 - z) - 0.012;
      g.box(
        x + w / 2,
        0,
        z + d / 2,
        w,
        0.03,
        d,
        flagstone,
        pale,
        0.94 + 0.1 * g.random(),
      );
    }
  board(x0, glazing[0][0], z0 + 0.1, 0.75);
  balustrade(g, [x0 + 0.05, z1 - 0.07], [x1 - 0.07, z1 - 0.07], 0);
  balustrade(g, [x1 - 0.07, z1 - 0.07], [x1 - 0.07, 0.4], 0);

  // Three floors of glass. The far wall and the stair are poured.
  glazing.forEach(([a, b, c, d], i) => {
    const y = i * LEVEL + 0.02,
      tall = LEVEL - 0.4;
    g.at((a + b) / 2, 0, d, 0, () => glazed(g, 10 + i, b - a, y, tall));
    g.at(a, 0, (c + d) / 2, -PI / 2, () => glazed(g, 20 + i, d - c, y, tall));
    g.at((a + b) / 2, 0, c, PI, () => glazed(g, 30 + i, b - a, y, tall));
    g.box(
      b - 0.1,
      y + tall / 2,
      (core[3] + d) / 2,
      0.2,
      tall,
      d - core[3],
      concrete,
      cast,
    );
  });
  slabs.forEach((s, i) =>
    plate(g, s, LEVEL * (i + 1), i < 2, i < 2 ? 0.3 : 0.24),
  );
  for (const i of [0, 1]) {
    const [a, b, c, d] = slabs[i],
      y = LEVEL * (i + 1);
    balustrade(g, [a + 0.08, c + 0.3], [a + 0.08, d - 0.08], y);
    balustrade(g, [a + 0.08, d - 0.08], [b - 0.08, d - 0.08], y);
    balustrade(g, [b - 0.08, d - 0.08], [b - 0.08, core[3]], y);
  }
  // Two posts, no thicker than they must be.
  for (const [x, z] of [
    [-3.7, 1.7],
    [5.9, 1.7],
  ])
    for (let i = 0; i < 3; i++)
      g.rod(
        [x, i * LEVEL, z],
        [x, (i + 1) * LEVEL - 0.3, z],
        0.09,
        metal,
        dark,
        8,
      );
  poured(g, core, max(foot, -5), walls + 0.75);
  for (let i = 0; i < 3; i++)
    g.box(
      (core[0] + core[1]) / 2,
      i * LEVEL + 1.55,
      core[3] + 0.02,
      0.5,
      2.3,
      0.05,
      metal,
      dark,
    );
  // Roof: gravel in a rim of metal, a skylight, the flue of the fireplace.
  const [a, b, c, d] = slabs[2];
  g.box((a + b) / 2, walls + 0.05, c + 0.05, b - a, 0.12, 0.1, metal, dark);
  g.box((a + b) / 2, walls + 0.05, d - 0.05, b - a, 0.12, 0.1, metal, dark);
  g.box(a + 0.05, walls + 0.05, (c + d) / 2, 0.1, 0.12, d - c, metal, dark);
  g.box(b - 0.05, walls + 0.05, (c + d) / 2, 0.1, 0.12, d - c, metal, dark);
  g.box(0.4, walls + 0.12, -3.6, 2.2, 0.24, 1.3, metal, dark);
  g.box(0.4, walls + 0.25, -3.6, 2, 0.03, 1.1, metal, 0x7d949c);
  g.box(2.7, walls + 0.45, -5.2, 0.45, 0.9, 0.45, metal, dark);

  pool(g, foot);
  steps(g);

  // Life on the terrace: sofas around a long table of fire, beds in the sun.
  sofa(g, -0.9, 1.75, 0, 3.4);
  sofa(g, -3.05, 3.1, PI / 2, 2.5);
  sofa(g, -0.9, 4.45, PI, 2.5);
  g.box(-0.75, 0.2, 3.1, 2.1, 0.36, 0.56, stone, 0x8b8478);
  g.box(-0.75, 0.39, 3.1, 1.75, 0.03, 0.24, metal, dark);
  for (let i = 0; i < 26; i++) {
    const x = -1.55 + (1.6 * (i + g.random())) / 26,
      z = 3.1 + 0.12 * (g.random() - 0.5),
      t = 0.1 + 0.2 * g.random();
    g.rod(
      [x, 0.39, z],
      [x + 0.05 * (g.random() - 0.5), 0.39 + t, z],
      0.075,
      fire,
      i % 3 ? 0xff7a22 : 0xffc56a,
      5,
      0.08,
    );
  }
  for (const x of [-3.05, -1.75, 1.2]) lounger(g, x, 5.95, 0);
  g.box(-2.4, 0.22, 5.75, 0.36, 0.4, 0.36, wood, cedar);
  // A table for eight under the first slab.
  g.box(4.6, 0.74, 3, 0.95, 0.05, 2.6, wood, cedar);
  for (const s of [-1, 1]) {
    g.box(4.6, 0.36, 3 + s * 0.95, 0.7, 0.72, 0.07, metal, dark);
    for (const z of [-0.95, -0.3, 0.35, 1])
      g.at(4.6 + s * 0.8, 0.02, 3 + z, (-s * PI) / 2, () => {
        g.box(0, 0.44, 0, 0.44, 0.05, 0.44, wood, ipe);
        g.box(0, 0.68, -0.2, 0.44, 0.34, 0.03, wood, ipe);
        for (const u of [-0.19, 0.19])
          for (const v of [-0.19, 0.19])
            g.box(u, 0.21, v, 0.03, 0.42, 0.03, metal, dark);
      });
  }
  for (const [x, y, z, yaw] of [
    [-3.4, LEVEL, 1, 0.4],
    [-2.2, LEVEL, 1.2, -0.2],
    [2.4, 2 * LEVEL, 0.9, 0.1],
  ])
    g.at(x, y, z - 0.2, yaw, () => sofa(g, 0, 0, 0, 0.8));
}
