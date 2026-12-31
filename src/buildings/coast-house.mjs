// The house on the brink: an octagon of glass over the sea, after the one that
// stands on the granite of Partington Point, Big Sur. Below, tall panes between
// tapering piers of board-marked concrete, on a cast footing that follows the
// rock. Above, a wider storey behind a parapet of ribbed copper, ribbon windows,
// a low copper roof with a glass lantern, redwood beams that run out into the
// air. Behind, a wing of fieldstone. The front, towards +Z, looks at the sea.
import { MAT } from "./joinery.mjs";
import { dimensionsOf } from "../streets/lot.mjs";
import { rooms, scatter } from "./rooms.mjs";
const { PI, tan, sin, cos, min, max, round, ceil, abs, hypot } = Math;
const { concrete, wood, metal, stone, glass, clear, steel } = MAT;

const redwood = 0x603a2b,
  cedar = 0x9c6540,
  plum = 0x46302e,
  patina = 0x4b4643,
  dark = 0x2c2624,
  cast = 0xb9b2a4;
const HALF = tan(PI / 8);
const corner = (i, r) => {
  const a = ((i - 0.5) * PI) / 4,
    k = r / cos(PI / 8);
  return [sin(a) * k, cos(a) * k];
};

// Calls back for each of the eight sides: x runs along it, z = 0 is its face,
// `long` is how wide it is. Side 0 is the front, then counterclockwise.
function eight(g, r, fn) {
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    g.at(sin(a) * r, 0, cos(a) * r, a, () => fn(i, 2 * r * HALF));
  }
}
// A horizontal octagon seen from above, or from below.
function plane(g, r, y, m, col, up = true) {
  for (let i = 0; i < 8; i++) {
    const [x, z] = corner(i, r),
      [u, v] = corner(i + 1, r);
    if (up) g.face([x, y, z], [u, y, v], [0, y, 0], null, m, col);
    else g.face([u, y, v], [x, y, z], [0, y, 0], null, m, col);
  }
}
function skirt(g, r, lo, hi, m, col, foot = r) {
  for (let i = 0; i < 8; i++) {
    const [x, z] = corner(i, r),
      [u, v] = corner(i + 1, r),
      [a, b] = corner(i, foot),
      [c, d] = corner(i + 1, foot);
    g.face([a, lo, b], [c, lo, d], [u, hi, v], [x, hi, z], m, col);
  }
}

// Panes between uprights, one room behind each stretch of them.
function glazed(g, key, long, y, tall, bay, sill = y) {
  const n = max(1, round(long / bay)),
    step = long / n;
  rooms(
    n,
    step,
    "home",
    // Somebody is at home, and nobody draws a curtain on the ocean.
    (k, j) => {
      const v = scatter(g.house, key, k, j);
      return j === 3 ? 0.36 + 0.44 * v : v;
    },
    (first, span, room) => {
      for (let i = first; i < first + span; i++) {
        const x = (i + 0.5) * step - long / 2,
          w = step - 0.07;
        g.face(
          [x - w / 2, y, -0.03],
          [x + w / 2, y, -0.03],
          [x + w / 2, y + tall, -0.03],
          [x - w / 2, y + tall, -0.03],
          glass,
          0xffffff,
          {
            id: room.seed,
            room: {
              ...room,
              x: x + long / 2 - (first + span / 2) * step,
              y: y - sill + 0.05,
            },
          },
        );
      }
    },
    5.2,
  );
  for (let i = 0; i <= n; i++) {
    const x = i * step - long / 2;
    g.box(x, y + tall / 2, 0.02, 0.075, tall, 0.15, wood, redwood);
  }
  g.box(0, y + 0.03, 0.03, long, 0.07, 0.17, wood, redwood);
  g.box(0, y + tall - 0.03, 0.03, long, 0.07, 0.17, wood, redwood);
}

// Concrete keeps the print of the boards it was poured against.
function pier(g, long, lo, hi) {
  const wide = long * 0.94,
    n = round(wide / 0.135),
    step = wide / n;
  const at = (y) => 0.16 + (0.34 * (hi - y)) / hi;
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + i * step,
      e = 0.018 * (g.random() - 0.5),
      shade = 0.88 + 0.2 * g.random();
    g.face(
      [x, lo, at(lo) + e],
      [x + step, lo, at(lo) + e],
      [x + step, hi, at(hi) + e],
      [x, hi, at(hi) + e],
      concrete,
      cast,
      { shade },
    );
  }
  for (const s of [-1, 1]) {
    const x = (s * wide) / 2,
      a = [x, lo, -0.3],
      b = [x, lo, at(lo)],
      c = [x, hi, at(hi)],
      d = [x, hi, -0.3];
    if (s > 0) g.face(b, a, d, c, concrete, cast);
    else g.face(a, b, c, d, concrete, cast);
  }
  g.box(0, (lo + hi) / 2, -0.1, wide - 0.02, hi - lo, 0.2, concrete, cast, 0.7);
}

// Fieldstone: a core, and on it stones of every size laid roughly in courses.
function fieldstone(g, w, h, d) {
  g.box(0, h / 2, 0, w - 0.1, h, d - 0.1, stone, 0x8f8778, 0.72);
  const tones = [0xa0957f, 0x938a79, 0xab9f88, 0x8a8478, 0x9c8a74, 0x96917f];
  for (let side = 0; side < 4; side++) {
    const long = side % 2 ? d : w,
      out = (side % 2 ? w : d) / 2 - 0.09;
    g.at(
      sin((side * PI) / 2) * out,
      0,
      cos((side * PI) / 2) * out,
      (side * PI) / 2,
      () => {
        for (let y = 0; y < h - 0.05;) {
          const tall = min(h - y, 0.16 + 0.26 * g.random());
          for (let x = -long / 2; x < long / 2 - 0.05;) {
            const wide = min(long / 2 - x, 0.22 + 0.46 * g.random()),
              deep = 0.1 + 0.07 * g.random();
            boulder(
              g,
              x + wide / 2,
              y + tall / 2,
              0.02,
              wide,
              tall,
              deep,
              tones[(6 * g.random()) | 0],
            );
            x += wide;
          }
          y += tall;
        }
      },
    );
  }
}
// One stone of a wall: a face with its corners knocked off.
function boulder(g, x, y, z, w, h, d, col) {
  const q = 0.013,
    a = w / 2 - q,
    b = h / 2 - q,
    r = () => 0.72 + 0.24 * g.random();
  const rim = [
    [-a, -b],
    [a, -b],
    [a, b],
    [-a, b],
  ].map(([u, v]) => [x + u, y + v, z]);
  const top = rim.map(([u, v]) => [
    x + (u - x) * r(),
    y + (v - y) * r(),
    z + d,
  ]);
  const id = g.random();
  g.face(...top, stone, col, { id });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    g.face(rim[i], rim[j], top[j], top[i], stone, col, { id });
  }
}

function railing(g, a, b, y) {
  const long = hypot(b[0] - a[0], b[1] - a[1]),
    n = max(1, round(long / 1.15));
  const p = (t, h) => [
    a[0] + (b[0] - a[0]) * t,
    y + h,
    a[1] + (b[1] - a[1]) * t,
  ];
  for (let i = 0; i <= n; i++)
    g.rod(p(i / n, -0.12), p(i / n, 1), 0.05, metal, dark);
  g.rod(p(0, 1.02), p(1, 1.02), 0.06, metal, dark, 6);
  for (let k = 1; k < 7; k++)
    g.rod(p(0, 0.14 * k), p(1, 0.14 * k), 0.012, steel, 0x8b8d8d, 4);
}

// Copper in trays, each seam standing.
function roof(g, r, top, y, rise) {
  const slope = hypot(r - top, rise);
  for (let i = 0; i < 8; i++) {
    const [x, z] = corner(i, r),
      [u, v] = corner(i + 1, r),
      [a, b] = corner(i, top),
      [c, d] = corner(i + 1, top);
    g.face(
      [x, y, z],
      [u, y, v],
      [c, y + rise, d],
      [a, y + rise, b],
      metal,
      patina,
      {
        shade: 0.93 + 0.12 * g.random(),
      },
    );
    g.rod([x, y + 0.02, z], [a, y + rise + 0.02, b], 0.085, metal, patina);
  }
  eight(g, r, (i, long) => {
    const inner = 2 * top * HALF,
      n = round(long / 0.46);
    for (let k = 1; k < n; k++) {
      const x = (k / n - 0.5) * long;
      // Seams run straight up the slope and die at the hip.
      const share =
        abs(x) <= inner / 2 ? 1 : (long / 2 - abs(x)) / ((long - inner) / 2);
      if (share * slope < 0.25) continue;
      g.rod(
        [x, y + 0.018, -0.01],
        [x, y + 0.018 + rise * share, -(r - top) * share],
        0.034,
        metal,
        patina,
      );
    }
  });
}

export function coastHouse(g, h, site) {
  const { level, walls } = dimensionsOf(h);
  g.house = 1 + (h.id ?? 0) + 31 * (h.variant ?? 0);
  const out = 2.5,
    R = min(h.w / 2 - 0.75, h.d * 0.36),
    r = R - 0.95,
    centre = h.d / 2 - out - r;
  const foot = max(-3, min(-0.6, site.lo - 0.35));

  g.at(0, 0, centre, 0, () => {
    // Footing, poured to the rock.
    skirt(g, r + 0.5, foot, 0.06, concrete, cast, r + 0.62);
    plane(g, r + 0.5, 0.06, concrete, cast);
    skirt(g, r + 0.12, 0.05, 0.24, metal, plum);
    const head = level - 0.3;
    eight(g, r, (i, long) => {
      if (i === 1 || i === 7 || i === 3) pier(g, long, 0.06, head);
      else if (i === 4)
        g.box(0, head / 2, -0.1, long, head, 0.2, concrete, cast);
      else {
        glazed(g, 10 + i, long, 0.24, head - 0.24, 0.98, 0.24);
        g.box(0, 2.3, 0.02, long, 0.06, 0.13, wood, redwood);
      }
      g.rod([-long / 2, 0.06, 0], [-long / 2, head, 0], 0.15, wood, redwood, 6);
    });

    // The upper storey reaches out over the lower one.
    plane(g, R, head, wood, cedar, false);
    skirt(g, R, head, head + 1.1, metal, plum);
    eight(g, R, (i, long) => {
      const n = round(long / 0.155);
      for (let k = 0; k < n; k++)
        g.box(
          ((k + 0.5) / n - 0.5) * long,
          head + 0.53,
          0.02,
          0.06,
          0.94,
          0.05,
          metal,
          plum,
        );
      g.box(0, head + 0.05, 0.035, long + 0.05, 0.1, 0.09, metal, dark);
      g.box(0, head + 1.08, 0.05, long + 0.07, 0.09, 0.17, wood, redwood);
      // A row of holes under the coping, as the real one has.
      for (let k = 0; k < n; k += 2)
        g.box(
          ((k + 1) / n - 0.5) * long,
          head + 0.96,
          0.03,
          0.05,
          0.05,
          0.02,
          metal,
          0x171312,
        );
    });
    const sill = head + 1.12,
      eaves = walls - 0.5;
    eight(g, R - 0.12, (i, long) => {
      glazed(g, 30 + i, long, sill, eaves - sill, 0.72, level);
      g.rod(
        [-long / 2, sill, 0],
        [-long / 2, eaves, 0],
        0.17,
        wood,
        redwood,
        6,
      );
    });

    // Eaves: cedar below, three layers of redwood at the edge.
    const edge = R + 0.95;
    plane(g, edge - 0.05, eaves, wood, cedar, false);
    for (let k = 0; k < 3; k++)
      skirt(
        g,
        edge - 0.14 * (2 - k),
        eaves + 0.085 * k,
        eaves + 0.085 * (k + 1),
        wood,
        redwood,
      );
    eight(g, R - 0.12, (i, long) => {
      const n = round(long / 0.62);
      for (let k = 0; k <= n; k++) {
        const x = (k / n - 0.5) * long;
        g.box(x, eaves - 0.055, 0.5, 0.07, 0.11, 1.06, wood, redwood);
      }
    });
    const rise = 1.05,
      cap = 0.85;
    roof(g, edge, cap, eaves + 0.256, rise);
    // The lantern over the middle of the room.
    const top = eaves + 0.256 + rise;
    for (let i = 0; i < 8; i++) {
      const [x, z] = corner(i, cap),
        [u, v] = corner(i + 1, cap);
      g.face(
        [x, top, z],
        [u, top, v],
        [0, top + 0.95, 0],
        null,
        clear,
        0x8fc6d4,
      );
      g.rod([x, top, z], [0, top + 0.97, 0], 0.045, metal, dark, 5);
    }
    // Beams that leave the roof and go on over the water.
    for (const [x, y, long, wide] of [
      [-1.15, 0, 2.5, 0.16],
      [-0.55, 0.13, 3.1, 0.14],
      [0.05, 0.26, 3.5, 0.14],
      [0.65, 0.13, 3.1, 0.14],
      [1.25, 0, 2.5, 0.16],
    ])
      g.box(
        x,
        eaves + 0.08 + y,
        R + long / 2 - 0.6,
        wide,
        0.21,
        long,
        wood,
        redwood,
      );
    for (const [z, y] of [
      [1.35, 0.2],
      [2, 0.32],
    ])
      g.box(0.05, eaves + 0.1 + y, R + z, 3.3, 0.11, 0.13, wood, redwood);

    // The deck: a steel grate with nothing under it.
    const long = 2 * r * HALF,
      a = long / 2 + 0.9,
      b = long / 2 - 0.1,
      z0 = r + 0.05,
      z1 = r + out - 0.05;
    const slats = ceil((z1 - z0) / 0.075);
    for (let k = 0; k < slats; k++) {
      const t = (k + 0.5) / slats,
        half = t < 0.45 ? a : a + ((b - a) * (t - 0.45)) / 0.55;
      g.box(0, 0.05, z0 + t * (z1 - z0), 2 * half, 0.035, 0.03, metal, dark);
    }
    const mid = z0 + 0.45 * (z1 - z0);
    const ring = [
      [-a, z0],
      [-a, mid],
      [-b, z1],
      [b, z1],
      [a, mid],
      [a, z0],
    ];
    for (let k = 0; k < 5; k++) {
      const [x, z] = ring[k],
        [u, v] = ring[k + 1];
      g.rod([x, -0.04, z], [u, -0.04, v], 0.17, metal, plum);
      railing(g, ring[k], ring[k + 1], 0.06);
    }
    for (const s of [-1, 1]) {
      const x = s * long * 0.36;
      g.box(x, -0.12, (z0 + z1) / 2 - 0.5, 0.13, 0.2, z1 - z0 + 1, metal, plum);
      g.box(
        x,
        head / 2 + 0.05,
        z0 + 0.95,
        0.12,
        head - 0.1,
        0.12,
        wood,
        redwood,
      );
      g.box(s * (a - 0.32), 0.5, z0 + 0.62, 0.42, 0.06, 0.95, wood, cedar);
      for (const z of [0.25, 0.98])
        g.box(s * (a - 0.32), 0.27, z0 + z, 0.05, 0.42, 0.05, metal, dark);
    }
    // The chimney rises through the back of the roof.
    g.at(-R * 0.42, eaves + 0.2, -R * 0.52, 0, () => {
      fieldstone(g, 1.35, 1.95, 0.95);
      g.box(0, 2, 0, 1.5, 0.12, 1.1, concrete, 0x98917f);
      g.box(0, 2.12, 0, 0.8, 0.13, 0.45, metal, dark);
    });
  });

  // The wing: stone at both ends, glass between, one copper slope.
  const back = -h.d / 2 + 0.25,
    front = centre - r + 0.25,
    deep = front - back;
  if (deep > 1.6) {
    const half = h.w * 0.34,
      tall = 2.75;
    g.box(
      0,
      foot / 2 + 0.05,
      (back + front) / 2,
      2 * half + 0.5,
      -foot + 0.1,
      deep,
      concrete,
      cast,
    );
    for (const s of [-1, 1])
      g.at(s * half, 0.05, (back + front) / 2, 0, () =>
        fieldstone(g, 0.62, tall + (s < 0 ? 0.55 : 0.1), deep + 0.1),
      );
    g.at(0, 0, back + 0.2, PI, () =>
      glazed(g, 50, 2 * half - 0.6, 0.1, tall - 0.15, 1.1, 0.1),
    );
    const y = tall + 0.02,
      w = half + 0.55,
      A = [-w, y, back - 0.5],
      B = [w, y, back - 0.5],
      C = [w, y + 0.42, front + 0.4],
      D = [-w, y + 0.42, front + 0.4];
    g.face(B, A, D, C, metal, patina);
    g.face(A, B, C, D, wood, cedar);
    for (let x = -w; x <= w + 0.01; x += w / ceil(w / 0.46))
      g.rod(
        [x, y + 0.02, back - 0.5],
        [x, y + 0.44, front + 0.4],
        0.036,
        metal,
        patina,
      );
    g.box(0, y - 0.05, back - 0.5, 2 * w, 0.17, 0.07, wood, redwood);
    for (const s of [-1, 1])
      g.rod(
        [s * w, y - 0.03, back - 0.5],
        [s * w, y + 0.39, front + 0.4],
        0.13,
        wood,
        redwood,
      );
  }
}
