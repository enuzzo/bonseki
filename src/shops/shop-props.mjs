import { MAT } from "../buildings/joinery.mjs";
import {
  FASCIA,
  ICON,
  awning,
  banner,
  blade,
  board,
  condenser,
  crate,
  cycle,
  dairy,
  disc,
  vending,
  machineFor,
  emblem,
  fascia,
  gasMeter,
  hasBoards,
  meters,
  noren,
  passage,
  closing,
  shutter,
} from "./wall-things.mjs";
const { min, max, floor, round, sin, cos, PI } = Math;
const { wood, metal, lining, moss, sign, print, paper } = MAT;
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
  FASCIA,
  ICON,
  awning,
  banner,
  emblem,
  fascia,
  gasMeter,
  hasBoards,
  meters,
  noren,
  passage,
  closing,
  shutter,
  blade,
  disc,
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
  balconyCat,
  vending,
  machineFor,
  crate,
  board,
  condenser,
  cycle,
  dairy,
  clockFace,
};

export { barSeat as stool } from "../buildings/turned.mjs";
