import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
import { iron, black, zinc, cylinder } from "./shop-props.mjs";
const { cos, sin, PI } = Math;
const { glaze, metal, steel, wood, filament, varnish } = MAT;
const tableSurface = 0.7995,
  centre = 0.399;

// A foot ring and a thin returning rim. The level of the tea stays
// below the lip even when viewed straight through the cup axis.
function tea(g, x, z, col) {
  g.pad(x, 0, z, 0.12, 0.128, 0.86);
  turned(
    g,
    x,
    0,
    z,
    [
      [0, 0.054],
      [0.003, 0.064],
      [0.014, 0.078],
      [0.018, 0.078],
      [0.019, 0.074],
      [0.011, 0.052],
      [0.01, 0.035],
    ],
    glaze,
    col,
    16,
  );
  turned(
    g,
    x,
    0.01,
    z,
    [
      [0, 0.023],
      [0.007, 0.023],
      [0.011, 0.03],
      [0.031, 0.04],
      [0.053, 0.043],
      [0.08, 0.044],
      [0.081, 0.041],
      [0.054, 0.039],
    ],
    glaze,
    col,
    16,
  );
  // The inner meniscus of the tea reaches further up the wall.
  turned(
    g,
    x,
    0.01,
    z,
    [
      [0.058, 0.039],
      [0.064, 0.04],
      [0.06, 0.037, 0x632a0d],
    ],
    glaze,
    0x2d0e08,
    16,
  );
  g.pad(x, 0.012, z, 0.06, 0.053, 0.69);
}
function lamp(g) {
  const x = centre,
    z = 0.033;
  g.pad(x, 0, z, 0.093, 0.106, 0.76, 0.283, 0.042, 0.686, 0xffbb60);
  turned(
    g,
    x,
    0,
    z,
    [
      [0.0, 0.068],
      [0.009, 0.07],
      [0.034, 0.07],
      [0.042, 0.059],
    ],
    metal,
    black,
    8,
  );
  cylinder(g, x, 0.039, z, 0.118, 0.218, filament, 0xffd998, 8);
  for (let i = 0; i < 8; i++) {
    const a = PI * 0.25 * i;
    cylinder(
      g,
      x + 0.059 * cos(a),
      0.04,
      z + 0.059 * sin(a),
      0.0054,
      0.218,
      metal,
      0x59322b,
      5,
    );
  }
  turned(
    g,
    x,
    0,
    z,
    [
      [0.252, 0.064],
      [0.261, 0.072],
      [0.281, 0.071],
      [0.29, 0.061],
      [0.291, 0.021],
      [0.307, 0.016],
    ],
    metal,
    black,
    8,
  );
  g.source(x, 0.155, z, 0xffb762, 2.77, 1.93, {
    centre: [0, -0.013, 0],
    halfWidth: 0.538,
    halfDepth: 0.3415,
  });
}
function bistroChair(g) {
  g.pad(0, 0, 0, 0.49, 0.484, 0.668);
  for (const a of [-1, 1]) {
    const x = a * 0.171;
    for (const b of [-1, 1]) {
      const z = b * 0.154;
      g.pad(x, 0, z, 0.095, 0.102, 0.91, 0.44);
      g.box(x, 0.01, z, 0.039, 0.023, 0.042, metal, black);
      g.rod([x, 0.005, z], [x, 0.44, z], 0.029, metal, iron);
    }
    g.box(x, 0.414, 0.001, 0.031, 0.034, 0.384, metal, iron);
    g.rod([x, 0.418, 0.15], [x, 0.876, 0.232], 0.027, metal, iron);
    g.box(x, 0.814, 0.224, 0.042, 0.111, 0.023, metal, iron);
    for (const j of [-1, 1]) {
      const y = 0.814 + 0.032 * j;
      g.rod([x, y, 0.231], [x, y, 0.242], 0.015, steel, zinc, 7);
      g.box(x, y, 0.242, 0.0105, 0.0029, 0.0019, metal, black);
    }
  }
  g.box(0, 0.15, 0.154, 0.336, 0.023, 0.025, metal, iron);
  for (let j = 0; j < 5; j++)
    g.box(
      0,
      0.453,
      (j - 2) * 0.08,
      0.424,
      0.044,
      0.077,
      varnish,
      j % 2 ? 0xa25836 : 0xad6147,
    );
  g.box(0, 0.814, 0.191, 0.421, 0.139, 0.04, varnish, 0xad5639);
}
export function roofTable(g, x, y, z, theta, k) {
  g.at(x, y, z, theta, () =>
    g.isolated(22, () => {
      g.pad(0, 0, 0, 0.976, 0.83, 0.88);
      for (const s of [-1, 1]) {
        g.pad(0.188 * s, 0, 0, 0.638, 0.63, 0.61);
        g.pad(0.433 * s, 0, 0, 0.204, 0.543, 0.92, 0.722);
        g.box(0.433 * s, 0.366, 0, 0.058, 0.736, 0.502, metal, iron);
        g.box(0.433 * s, 0.029, 0, 0.062, 0.059, 0.516, metal, black);
        g.at(0.143 * s, 0, 0.689 * s, s === 1 ? 0 : PI, () => bistroChair(g));
      }
      // Top surface divided in space so a very local lamp reaches the
      // table next to its foot. All pieces share the same wood grain.
      const W = 1.076,
        D = 0.683;
      g.box(0, 0.751, 0, W - 0.005, 0.061, D - 0.005, wood, k.pine);
      g.at(0, tableSurface, 0, 0, () => {
        const count = 14,
          boards = 4;
        for (let j = 0; j < boards; j++) {
          const z = D * (j / boards - 0.5),
            dz = D / boards - 0.0014;
          const e = W * 0.5;
          for (const s of [-1, 1]) {
            const a = z + (dz * (1 + s)) / 2;
            g.face(
              [-e * s, 0, a],
              [-e * s, -0.021, a],
              [e * s, -0.021, a],
              [e * s, 0, a],
              varnish,
              k.pine,
            );
            g.face(
              [s * e, 0, a],
              [s * e, -0.021, a],
              [s * e, -0.021, a - s * dz],
              [s * e, 0, a - s * dz],
              varnish,
              k.pine,
            );
          }
          const seed = g.random();
          for (let i = 0; i < count; i++) {
            const x = W * (i / count - 0.5),
              dx = W / count;
            g.face(
              [x, 0, z],
              [x, 0, z + dz],
              [x + dx, 0, z + dz],
              [x + dx, 0, z],
              varnish,
              k.pine,
              { u: x, v: z, id: seed },
            );
          }
        }
        tea(g, 0.181, 0.094, 0xd7d8cb);
        tea(g, -0.181, -0.094, 0xc0cbbb);
        lamp(g);
      });
    }),
  );
}
