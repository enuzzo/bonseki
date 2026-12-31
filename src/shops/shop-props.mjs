import { MAT } from "../buildings/joinery.mjs";
const { min, max, floor, round, sin, cos, PI } = Math;
const {
  wood,
  metal,
  concrete,
  stone,
  deck,
  lining,
  clear,
  plaster,
  moss,
  sign,
  print,
  paper,
  tube,
  filament,
} = MAT;
const zinc = 0x969da4,
  black = 0x232125,
  iron = 0x3e4449,
  brass = 0xc5934a,
  lacquer = 0x9f281c,
  ivory = 0xffedc4,
  white = 0xf5f2e7,
  timber = 0x754533;
const goods = [
  0x963c1e, 0x337c80, 0xe93123, 0xee8d34, 0x758281, 0xddb64d, 0x385389,
  0x5c8254, 0xf2d791,
];
const choose = (g, a = goods) => a[Math.floor(g.random() * a.length)];

function label(
  g,
  x,
  y,
  z,
  w,
  h,
  id,
  m = sign,
  tint = white,
  from = 0,
  span = 1,
) {
  g.face(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    m,
    tint,
    typeof id === "object" ? id : { id, width: span, height: 1, u: from },
  );
}
export function panel(
  g,
  x,
  y,
  z,
  w,
  h,
  id,
  back = false,
  lit = true,
  trim = iron,
) {
  const f = min(0.038, 0.085 * w, 0.085 * h);
  g.box(x, y, z, w, h, 0.106, lit ? MAT.signCase : metal, trim);
  const width = w - 2 * f,
    height = h - 2 * f;
  // Divide the printed face along its long axis. Keep the end caps
  // (screws and hairline border) and the central glyphs at page scale.
  // Only a narrow strip of blank enamel on each side grows with the box.
  const tall = typeof id === "number" && id >= 16 && id < 32;
  const named = typeof id === "number" && (id < 16 || (id >= 80 && id < 87));
  const length = tall ? height : width;
  const page = tall ? 4.65 * width : 5.12 * height;
  const m = lit ? sign : print;
  function paint(cx, cy, cz) {
    if (!(named || tall) || length <= page)
      return label(g, cx, cy, cz, width, height, id, m);
    const inside = page * 0.418,
      half = length * 0.5,
      cap = page * 0.063;
    const stops = [-half, cap - half, -inside, inside, half - cap, half];
    const texels = [0, 0.063, 0.082, 0.918, 0.937, 1];
    for (let j = 0; j < 5; j++) {
      const centre = 0.5 * (stops[j] + stops[j + 1]);
      const size = stops[j + 1] - stops[j];
      const start = texels[j],
        span = texels[j + 1] - start;
      if (tall)
        label(
          g,
          cx,
          cy + centre,
          cz,
          width,
          size,
          { id, v: start, width: 1, height: span },
          m,
        );
      else
        label(g, cx + centre, cy, cz, size, height, id, m, white, start, span);
    }
  }
  paint(x, y, z + 0.055);
  if (back) g.at(x, y, z, PI, () => paint(0, 0, 0.055));
}
function cylinder(g, x, y, z, d, h, m, col, n = 8, taper = 1) {
  g.rod([x, y, z], [x, y + h, z], d, m, col, n, taper);
}
// Paper stretched over bamboo ribs. x on the print is the azimuth,
// y its height between the two curving shoulders.
export function lantern(g, x, y, z, r, col, word = 0) {
  const count = 20;
  const stack = [
    [-1.34, 0.414],
    [-1.28, 0.615],
    [-1.18, 0.754],
    [-1.025, 0.88],
    [-0.844, 0.946],
    [-0.59, 0.98],
    [0, 1.005],
    [0.59, 0.98],
    [0.844, 0.946],
    [1.025, 0.88],
    [1.18, 0.754],
    [1.28, 0.615],
    [1.34, 0.414],
  ];
  // Keep the downstream seed of the original 10 x 5 panels, including
  // the three panels that carried a fixed atlas index.
  g.isolated(word ? 49 : 52, () => {
    let ring;
    for (let k = 0; k < stack.length; k++) {
      const [dy, w] = stack[k];
      const prev = stack[Math.max(0, k - 1)],
        next = stack[Math.min(stack.length - 1, k + 1)];
      const slope = (prev[1] - next[1]) / (next[0] - prev[0]);
      const len = Math.hypot(slope, 1);
      const points = Array.from({ length: count }, (_, i) => {
        const a = i * ((2 * PI) / count),
          c = cos(a),
          s = sin(a);
        return {
          p: [x + w * r * c, y + dy * r, z + w * r * s],
          normal: [c / len, slope / len, s / len],
        };
      });
      if (ring)
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          const lo = stack[k - 1][0];
          g.face(ring[i].p, points[i].p, points[j].p, ring[j].p, paper, col, {
            id: word ? 64 + word : 0.5,
            u: (lo + 1.34) / 2.68,
            width: (dy - lo) / 2.68,
            v: i / count,
            height: 1 / count,
            normals: [
              ring[i].normal,
              points[i].normal,
              points[j].normal,
              ring[j].normal,
            ],
          });
        }
      ring = points;
    }
    for (const s of [-1, 1]) {
      cylinder(
        g,
        x,
        y + (s * 1.418 - 0.111) * r,
        z,
        r * 1.045,
        r * 0.222,
        metal,
        0x231813,
        14,
      );
      cylinder(
        g,
        x,
        y + (s * 1.341 - 0.024) * r,
        z,
        r * 1.106,
        r * 0.048,
        metal,
        0x4c3422,
        14,
      );
      for (const q of [-1, 1])
        g.rod(
          [x + q * 0.34 * r, y + s * 1.399 * r, z + 0.357 * r],
          [x + q * 0.34 * r, y + s * 1.399 * r, z + 0.424 * r],
          r * 0.094,
          metal,
          brass,
          5,
        );
    }
    for (const q of [-1, 1])
      g.rod(
        [x + q * 0.297 * r, y + 1.48 * r, z],
        [x, y + 1.72 * r, z],
        0.05 * r,
        metal,
        iron,
        5,
      );
  });
  g.source(x, y, z, col, 1.05, 1.95);
}

// One of the paper lanterns of src/props/lanterns, r as above: the hook is
// overhead and the light is the same. The seed runs on as if it were drawn here.
export function chochin(g, x, y, z, r, col, name, chance = 0.5) {
  const tall = { chochin_round: 0.45, chochin_red_small: 0.35 }[name] ?? 0.6,
    size = (3.05 * r) / tall;
  g.isolated(52, () =>
    g.object(name, x, y + 1.62 * r, z, 0.5 * (chance - 0.5), size, chance),
  );
  g.source(x, y, z, col, 1.05, 1.95);
}

const leaves = [0x304c22, 0x829e41, 0x61772b, 0x367148, 0x96a241, 0x415b1d];
function leaf(g, x, y, z, theta, r, rise, wide, col) {
  const c = cos(theta) * r,
    s = sin(theta) * r;
  const a = [x, y, z],
    b = [x + 0.38 * c, y + rise * 0.64 + r * 0.188, z + 0.38 * s];
  const tip = [x + c, y + rise, z + s];
  const l = [
    b[0] + sin(theta) * wide,
    b[1] - 0.64 * wide,
    b[2] - cos(theta) * wide,
  ];
  const h = [
    b[0] - sin(theta) * wide,
    b[1] - 0.45 * wide,
    b[2] + cos(theta) * wide,
  ];
  // The crease catches a lamp moving past the edge of a leaf.
  g.face(a, l, tip, b, moss, col);
  g.face(a, b, tip, h, moss, col);
  g.face(a, b, tip, l, moss, col);
  g.face(a, h, tip, b, moss, col);
}
function ivy(g, x, y, z, length) {
  const n = round(length / 0.114);
  if (!n) return;
  let prev = [x, y, z];
  for (let i = 1; i <= n; i++) {
    const point = [
      prev[0] + 0.071 * (g.random() - 0.45),
      y - (i * length) / n,
      z + 0.028 * sin(i * 1.538),
    ];
    g.rod(prev, point, 0.014, wood, 0x4c4a24, 4, 0.86);
    leaf(
      g,
      ...point,
      i % 2 ? 0.34 : 2.86,
      0.091 + g.random() * 0.067,
      -0.072,
      0.043,
      choose(g, leaves),
    );
    leaf(
      g,
      ...point,
      i % 2 ? 2.36 : 0.77,
      0.088,
      -0.134,
      0.034,
      choose(g, leaves),
    );
    prev = point;
  }
}
function flower(g, x, y, z, r, cols) {
  for (let i = 0; i < 17; i++) {
    const a = 2.399 * i,
      t = i / 17,
      rho = r * Math.sqrt(1 - t * t);
    const p = [x + rho * cos(a), y + t * r * 0.94, z + rho * sin(a)],
      d = r * (0.218 + 0.2 * g.random());
    const A = [p[0] - d, p[1], p[2]],
      B = [p[0], p[1] + d, p[2] + d],
      C = [p[0] + d, p[1], p[2]],
      D = [p[0], p[1] + d * 0.794, p[2] - d];
    const col = choose(g, cols);
    g.face(A, B, C, D, moss, col);
    g.face(D, C, B, A, moss, col);
  }
}
function planter(g, x, y, z, r = 0.22, h = 0.59, flowers = false) {
  g.pad(x, y, z, 1.77 * r, 1.92 * r, 0.88, r * 1.81);
  const pot = choose(g, [0x614836, 0x944531, 0x71646b, 0xd1b793, 0x396776]);
  cylinder(g, x, y, z, 1.33 * r, r * 1.77, stone, pot, 10, 1.38);
  cylinder(g, x, y + 1.67 * r, z, 1.99 * r, 0.21 * r, stone, pot, 10);
  const level = y + 1.839 * r;
  cylinder(g, x, level, z, r * 1.753, 0.016, stone, 0x322c25);
  if (h > 0.77)
    cylinder(g, x, level, z, 0.059, h * 0.68, wood, timber, 5, 0.36);
  const palette = flowers ? [0x9379c2, 0xdf79a7, 0xb05568, 0x7d427f] : null;
  const branches = h > 0.77 ? 5 : 3;
  for (let j = 0; j < branches; j++) {
    const t = j / branches,
      a = j * 2.399;
    const R = 0.686 * r * (1 - t),
      u = R * cos(a),
      v = R * sin(a);
    const b = [x, level + (h > 0.77 ? 0.346 * h : 0), z];
    const c = [x + u, level + h * (0.509 + 0.332 * t), z + v];
    g.rod(b, c, 0.023, wood, 0x584121, 4, 0.34);
    const n = h > 0.77 ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.45) / n;
      const X = x + u * f,
        Y = b[1] + (c[1] - b[1]) * f,
        Z = z + v * f;
      const w = r * (0.641 + 0.456 * g.random()) * (1 - 0.44 * f);
      leaf(
        g,
        X,
        Y,
        Z,
        a + i * 2.4,
        w,
        r * (1.88 * f - 1.1),
        0.3 * w,
        choose(g, leaves),
      );
    }
    if (flowers) flower(g, ...c, r * 0.58, palette);
  }
}
// A shop cat, asleep on the ledge. Paws, curled tail and pointed ears
// are separate so the silhouette survives a turn around the balcony.
function balconyCat(g, x, y, z, face) {
  g.at(x, y, z, face, () => {
    const shell = 0xd6ac6c,
      cream = 0xe6d4b8;
    function bead(x, y, z, r, h, d, col) {
      let prev;
      for (let j = 0; j <= 5; j++) {
        const a = (j * PI) / 5 - PI * 0.5;
        const ring = Array.from({ length: 10 }, (_, i) => [
          x + r * cos(a) * cos(i * PI * 0.2),
          y + h * sin(a),
          z + d * cos(a) * sin(i * PI * 0.2),
        ]);
        if (prev)
          for (let i = 0; i < 10; i++) {
            const k = (i + 1) % 10;
            if (j === 1) g.face(prev[i], ring[i], ring[k], null, moss, col);
            else if (j === 5)
              g.face(prev[i], ring[i], prev[k], null, moss, col);
            else g.face(prev[i], ring[i], ring[k], prev[k], moss, col);
          }
        prev = ring;
      }
    }
    bead(-0.042, 0.118, 0, 0.219, 0.106, 0.157, shell);
    bead(0.092, 0.205, 0.048, 0.118, 0.112, 0.102, cream);
    for (const s of [-1, 1]) {
      bead(0.094 + s * 0.059, 0.042, 0.149, 0.046, 0.039, 0.096, cream);
      g.rod(
        [0.092 + s * 0.066, 0.267, 0.043],
        [0.094 + s * 0.103, 0.371, 0.038],
        0.098,
        moss,
        shell,
        5,
        0.08,
      );
      g.rod(
        [0.09 + s * 0.033, 0.207, 0.142],
        [0.09 + s * 0.069, 0.212, 0.128],
        0.012,
        metal,
        black,
        4,
      );
    }
    bead(0.09, 0.185, 0.148, 0.014, 0.011, 0.014, 0x9e543d);
    let p = [-0.215, 0.119, 0.024];
    for (let i = 0; i <= 6; i++) {
      const a = (PI * i) / 10;
      const q = [-0.227 * cos(a), 0.067, 0.183 * sin(a)];
      g.rod(p, q, 0.072, moss, i % 2 ? shell : 0xa9653a, 6, i === 6 ? 0.54 : 1);
      p = q;
    }
  });
}
import { sodaCabinet as drinks } from "./vending.mjs";
function crate(g, x, y, z, width, col, filled = true) {
  g.pad(x, y, z, width, 0.439, 0.91);
  const w = width / 2;
  g.box(x, y + 0.027, z, width, 0.054, 0.4, wood, col);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      g.box(
        x + s * (w - 0.036),
        y + 0.136,
        z + t * 0.165,
        0.048,
        0.27,
        0.046,
        wood,
        col,
      );
    for (let j = 0; j < 2; j++) {
      g.box(
        x,
        y + 0.097 + j * 0.12,
        z + s * 0.195,
        width,
        0.087,
        0.022,
        wood,
        col,
      );
      g.box(
        x + s * (w - 0.012),
        y + 0.097 + j * 0.12,
        z,
        0.023,
        0.088,
        0.374,
        wood,
        col,
      );
    }
  }
  if (filled)
    for (let i = 0; i < 5; i++) {
      const h = 0.14 + 0.148 * g.random(),
        v = choose(g);
      g.box(
        x + (i - 2) * width * 0.152,
        y + 0.12 + h / 2,
        z,
        0.085,
        h,
        0.184,
        lining,
        v,
      );
    }
}
function board(g, x, y, z, type, angle = 0) {
  g.at(x, y, z, angle, () => {
    g.pad(0, 0, 0, 0.496, 0.418, 0.46);
    for (const s of [-1, 1])
      for (const i of [-1, 1])
        g.pad(s * 0.234, 0, 0.18 * i, 0.121, 0.121, 0.78, 0.293);
    for (const s of [-1, 1])
      for (const i of [-1, 1])
        g.rod(
          [s * 0.234, 0, 0.18 * i],
          [s * 0.234, 1.044, 0],
          0.042,
          wood,
          timber,
        );
    g.box(0, 1.028, 0, 0.554, 0.061, 0.092, wood, timber);
    for (const i of [-1, 1])
      g.at(0, 0, 0, i === 1 ? 0 : PI, () => {
        const plane = (l, r, b, t, m, c, id) =>
          g.face(
            [l, b, 0.214 - b * 0.169],
            [r, b, 0.214 - b * 0.169],
            [r, t, 0.214 - t * 0.169],
            [l, t, 0.214 - t * 0.169],
            m,
            c,
            { id, width: 1, height: 1 },
          );
        plane(-0.241, 0.241, 0.124, 0.984, wood, timber, 0);
        g.face(
          [-0.205, 0.16, 0.193],
          [0.205, 0.16, 0.193],
          [0.205, 0.947, 0.059],
          [-0.205, 0.947, 0.059],
          sign,
          0xb99772,
          { id: 40 + type, width: 1, height: 1 },
        );
      });
  });
}
function condenser(g, x, y, z, w = 0.89) {
  const h = w * 0.658;
  g.box(x, y, z, w, h, 0.37, metal, 0xb6b8af);
  label(g, x - w * 0.126, y, z + 0.19, h * 0.92, h * 0.92, 57, print);
  for (let j = 0; j < 4; j++)
    g.box(
      x + w * 0.328,
      y + (j - 1.5) * 0.063,
      z + 0.188,
      0.173,
      0.027,
      0.009,
      metal,
      0x485251,
    );
  for (const s of [-1, 1])
    g.box(
      x + w * 0.34 * s,
      y - h / 2 - 0.033,
      z,
      w * 0.082,
      0.075,
      0.417,
      metal,
      iron,
    );
}
function cycle(g, x, y, z, angle) {
  g.at(x, y, z, angle, () => {
    const c = choose(g),
      h = 0.322;
    const bar = (a, b, w = 0.031, col = c) =>
      g.rod([a[0], a[1], 0], [b[0], b[1], 0], w, metal, col, 5);
    for (const x0 of [-0.529, 0.529]) {
      let last = [x0 + h, h];
      for (let j = 1; j <= 16; j++) {
        const a = (PI * j) / 8,
          q = [x0 + h * cos(a), h + h * sin(a)];
        bar(last, q, 0.038, black);
        if (!(j % 2)) bar(q, [x0, h], 0.008, 0xa5a7a4);
        last = q;
      }
      bar([x0, h], [-0.05, 0.31]);
    }
    const hub = [-0.05, 0.31],
      seat = [-0.21, 0.82],
      front = [0.34, 0.86];
    bar([-0.529, h], seat);
    bar(hub, seat);
    bar(hub, front);
    bar([-0.16, 0.681], front);
    bar([0.529, h], [0.33, 0.977]);
    g.box(-0.192, 0.845, 0, 0.255, 0.059, 0.14, metal, 0x412c26);
    g.rod(
      [0.326, 0.987, -0.208],
      [0.326, 0.987, 0.208],
      0.026,
      metal,
      0xb8bab9,
    );
    g.box(0.56, 0.73, 0, 0.34, 0.026, 0.29, metal, iron);
    for (const s of [-1, 1]) {
      for (let i = -1; i < 2; i++)
        g.box(
          0.56,
          0.86 + i * 0.114,
          s * 0.156,
          0.36,
          0.018,
          0.019,
          metal,
          iron,
        );
      for (let j = -1; j < 2; j++)
        g.box(
          0.56 + 0.149 * j,
          0.86,
          s * 0.155,
          0.018,
          0.23,
          0.02,
          metal,
          iron,
        );
      g.box(0.56 + s * 0.172, 0.967, 0, 0.02, 0.02, 0.312, metal, iron);
      g.box(0.57 + s * 0.172, 0.856, 0, 0.02, 0.024, 0.312, metal, iron);
    }
    g.rod([-0.14, 0.289, 0], [-0.27, 0, 0.127], 0.02, metal, black);
  });
}
// All positions below use the threshold as z=0 and the interior at z<0.
// Face hanging from a rod. Pivoted hands share the same local origin.
function clockFace(g, x, y, z, r) {
  g.rod([x, y, z], [x, y, z + 0.077], r * 2, metal, black, 20);
  g.rod([x, y, z + 0.076], [x, y, z + 0.089], r * 1.78, lining, ivory, 20);
  const spot = (i, s, Z = z + 0.092) => [
    x + r * s * sin((i * PI) / 6),
    y + r * s * cos((i * PI) / 6),
    Z,
  ];
  for (let j = 0; j < 12; j++)
    g.rod(spot(j, 0.674), spot(j, 0.797), 0.012, metal, black);
  g.rod(spot(0, 0), spot(10.24, 0.473), 0.017, metal, black);
  g.rod(spot(0, 0), spot(2.94, 0.72), 0.012, metal, lacquer);
}

export {
  zinc,
  black,
  iron,
  brass,
  lacquer,
  ivory,
  white,
  timber,
  goods,
  choose,
  label,
  cylinder,
  leaves,
  leaf,
  ivy,
  flower,
  planter,
  balconyCat,
  drinks,
  crate,
  board,
  condenser,
  cycle,
  clockFace,
};

export { barSeat as stool } from "../buildings/turned.mjs";
