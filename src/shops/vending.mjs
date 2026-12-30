import { MAT } from "../buildings/joinery.mjs";
import { counterArt as art, samples, stamp } from "./editions.mjs";
import { turned } from "../buildings/turned.mjs";
const { metal, print, steel, glaze, filament, tube, exposedGlass } = MAT;
const black = 0x202633,
  rail = 0xb3b4b1,
  paper = 0xfff9e3;
function panel(g, x, y, z, w, h, m, o, col = paper) {
  g.face(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    m,
    col,
    o,
  );
}

// The samples stand on the actual ledges between the metal back and glass.
// Rotate the sleeve with its shoulders, distributing the ink over four
// facets in the forward half. Leave some exposed metal at both ends.
function sample(g, x, y, z, k, bottle, h) {
  const col = samples[k][1];
  const r = bottle ? 0.034 : 0.0355;
  const body = bottle ? h - 0.055 : h - 0.006;
  const profile = bottle
    ? [
        [0, r * 0.91],
        [0.008, r],
        [body, r],
        [body + 0.014, r * 0.87],
        [body + 0.03, 0.016],
        [h - 0.016, 0.016],
        [h - 0.016, 0.019, paper],
        [h, 0.019, paper],
      ]
    : [
        [0, r - 0.004],
        [0.007, r],
        [body - 0.006, r],
        [body, r - 0.004],
        [h, r - 0.003, rail],
      ];
  g.at(x, y, z, (g.random() - 0.5) * 0.24, () => {
    turned(g, 0, 0, 0, profile, glaze, col, 8);
    const { id, u, v, width, height } = stamp(art.tea + k);
    const dir = (i) => [
      Math.sin((i * Math.PI) / 4),
      0,
      Math.cos((i * Math.PI) / 4),
    ];
    const pt = (d, H) => [(r + 0.0009) * d[0], H, (r + 0.0009) * d[2]];
    for (let j = 0; j < 4; j++) {
      const a = dir(j - 2),
        b = dir(j - 1),
        lo = 0.013,
        hi = body - 0.008;
      g.face(pt(a, lo), pt(b, lo), pt(b, hi), pt(a, hi), print, paper, {
        id,
        u: u + (j * width) / 4,
        v,
        width: width / 4,
        height,
        normals: [a, b, b, a],
      });
    }
  });
}

export function sodaCabinet(g, x, y, z, blue) {
  g.pad(x, y, z, 0.89, 0.596, 0.95);
  g.at(x, y, z, 0, () =>
    g.isolated(168, () => {
      const shell = blue ? 0x183955 : 0xc2d0d2,
        trim = blue ? 0x4786a3 : 0x9ca9a6;
      const first = Math.floor(g.random() * samples.length);
      // Unit depth 0.58. Its top door and lower service panel are flush.
      g.box(0, 0.94, -0.064, 0.95, 1.84, 0.452, metal, shell);
      g.box(0, 0.448, 0.226, 0.95, 0.856, 0.128, metal, shell);
      g.box(0, 1.821, 0.226, 0.95, 0.078, 0.128, metal, shell);
      g.box(
        0,
        1.331,
        0.171,
        0.87,
        0.903,
        0.016,
        filament,
        blue ? 0x8dbbd7 : 0xd9e4dc,
      );
      for (const s of [-1, 1]) {
        g.box(s * 0.454, 1.329, 0.226, 0.042, 0.906, 0.128, metal, shell);
        g.box(s * 0.431, 1.33, 0.293, 0.01, 0.867, 0.021, metal, black);
        g.at(0.471 * s, 0, 0, (s * Math.PI) / 2, () => {
          g.box(
            0,
            1.035,
            0.006,
            0.42,
            0.851,
            0.018,
            metal,
            blue ? 0x16478a : 0xb13225,
          );
          panel(g, 0, 1.029, 0.017, 0.32, 0.749, print, {
            id: 60,
            width: 1,
            height: 1,
          });
          for (let i = 0; i < 5; i++)
            g.box(
              0,
              0.177 + i * 0.048,
              0.006,
              0.365,
              0.022,
              0.021,
              metal,
              black,
            );
        });
      }
      for (const Y of [0.888, 1.785]) {
        g.box(0, Y, 0.292, 0.885, 0.027, 0.039, steel, trim);
        for (const s of [-1, 1])
          g.rod(
            [s * 0.417, Y, 0.311],
            [s * 0.417, Y, 0.315],
            0.018,
            steel,
            black,
            6,
          );
      }
      g.box(0, 1.818, 0.29, 0.93, 0.054, 0.044, metal, trim);
      g.box(0, 1.779, 0.233, 0.786, 0.012, 0.038, tube, 0xfffcdd);
      for (let j = 0; j < 3; j++) {
        const shelf = 1.556 - j * 0.277;
        g.box(0, shelf - 0.006, 0.245, 0.853, 0.069, 0.151, metal, trim);
        g.box(0, shelf - 0.043, 0.252, 0.788, 0.011, 0.036, tube, paper);
        panel(g, 0, shelf + 0.133, 0.288, 0.846, 0.208, exposedGlass);
        g.box(0, shelf + 0.011, 0.321, 0.853, 0.031, 0.004, MAT.lining, paper);
        for (let i = 0; i < 8; i++) {
          const X = (i - 3.5) * 0.1035;
          const k = (i * 5 + j * 7 + first) % samples.length;
          const bottle = j === 0 || (j === 2 && k % 3 === 2);
          const H = (bottle ? 0.163 : 0.123) + g.random() * 0.018;
          sample(g, X, shelf + 0.029, 0.234, k, bottle, H);
          panel(
            g,
            X,
            shelf + 0.011,
            0.324,
            0.069,
            0.029,
            print,
            stamp(art.price + (bottle ? 2 : 0) + (k % 2)),
          );
          // Selector and inset trim share a centre even on the end columns.
          const Y = shelf - 0.021;
          panel(
            g,
            X,
            Y,
            0.323,
            0.078,
            0.031,
            MAT.selector,
            { width: 1, height: 1 },
            (i + j) % 3 === 0 ? 0xff7623 : 0x1689f4,
          );
        }
      }
      g.box(0.26, 0.703, 0.303, 0.279, 0.263, 0.058, metal, black);
      g.box(0.27, 0.75, 0.338, 0.186, 0.06, 0.02, filament, 0x8bcfbd);
      g.box(0.3, 0.655, 0.336, 0.089, 0.024, 0.021, steel, 0xc5934a);
      g.rod(
        [0.178, 0.642, 0.333],
        [0.178, 0.642, 0.36],
        0.059,
        glaze,
        0xe74123,
        8,
      );
      g.box(0, 0.274, 0.3, 0.671, 0.203, 0.033, metal, black);
      g.box(0, 0.341, 0.325, 0.639, 0.034, 0.052, steel, rail);
      g.box(
        -0.19,
        0.725,
        0.3,
        0.43,
        0.115,
        0.016,
        metal,
        blue ? 0x1870bd : 0xc52620,
      );
      g.source(0, 1.26, 0.74, 0x97e2ff, 1.17, 2.14);
      g.source(0, 0.18, 0.84, 0x67dcff, 0.48, 1.6);
    }),
  );
}
