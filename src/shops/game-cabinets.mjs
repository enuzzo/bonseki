import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
import { counterArt as art, stamp } from "./editions.mjs";
const { metal, glaze, steel, clear, filament } = MAT;
const black = 0x1b1b25,
  chrome = 0xc4bbb2,
  shell = 0xfff3d9;

// Tilted, slightly convex glass across an actual recessed picture tube.
// Geometry and normals agree at panel boundaries, including on the sides.
export function screen(g, x, id, game) {
  g.isolated(1, () =>
    g.at(x, 1.381, 0.164, 0, () => {
      g.box(0, 0, 0, 0.648, 0.592, 0.089, metal, black);
      for (const s of [-1, 1]) {
        g.box(s * 0.313, 0, 0.078, 0.026, 0.577, 0.069, metal, 0x222029);
        g.box(0, s * 0.276, 0.078, 0.62, 0.034, 0.069, metal, 0x39343e);
        for (const t of [-1, 1])
          g.rod(
            [s * 0.307, t * 0.276, 0.109],
            [s * 0.307, t * 0.276, 0.118],
            0.019,
            steel,
            chrome,
            6,
          );
      }
      // What is played on it is drawn by arcade-screens.js.
      g.game(0, 0, 0, game);
      const n = 8;
      function point(i, j) {
        const u = (2 * i) / n - 1,
          v = (2 * j) / n - 1;
        const z = 0.128 - 0.031 * u * u - 0.028 * v * v - 0.011 * v;
        return [
          [u * 0.302, v * 0.261, z],
          [u * 0.205, (0.056 * v + 0.011) / 0.261, 1],
        ];
      }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const [a, b, c, d] = [
            point(i, j),
            point(i + 1, j),
            point(i + 1, j + 1),
            point(i, j + 1),
          ];
          g.face(a[0], b[0], c[0], d[0], MAT.crt, 0xebe8df, {
            id,
            u: i / n,
            v: j / n,
            width: 1 / n,
            height: 1 / n,
            normals: [a[1], b[1], c[1], d[1]],
          });
        }
    }),
  );
}

function ball(g, x, y, z, r, colour, tint = colour, n = 10) {
  const layers = 6;
  const pt = (i, j) => {
    const a = (2 * Math.PI * i) / n,
      b = (j / layers - 0.5) * Math.PI * 0.944;
    const u = Math.sin(a) * Math.cos(b),
      v = Math.sin(b),
      w = Math.cos(a) * Math.cos(b);
    return [
      [x + u * r, y + v * r, z + w * r],
      [u, v, w],
    ];
  };
  const id = g.random();
  for (let j = 0; j < layers; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [
        pt(i, j),
        pt(i + 1, j),
        pt(i + 1, j + 1),
        pt(i, j + 1),
      ];
      g.face(a[0], b[0], c[0], d[0], MAT.pearl, j < 3 ? colour : tint, {
        id,
        normals: [a[1], b[1], c[1], d[1]],
      });
    }
  // Cap both polar rings. The central screw of a handle meets this face.
  for (let i = 2; i < n; i++) {
    g.face(pt(0, 0)[0], pt(i, 0)[0], pt(i - 1, 0)[0], null, glaze, colour, {
      id,
    });
    g.face(
      pt(0, layers)[0],
      pt(i - 1, layers)[0],
      pt(i, layers)[0],
      null,
      glaze,
      tint,
      { id },
    );
  }
}
function sticker(g, x, y, z, w, h, k) {
  g.face(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    MAT.print,
    shell,
    stamp(k),
  );
}

export function controls(g, x) {
  g.isolated(5, () =>
    g.at(x, 1.043, 0.469, 0, () => {
      turned(
        g,
        -0.175,
        0,
        0,
        [
          [0, 0.056],
          [0.012, 0.055],
          [0.018, 0.034],
        ],
        steel,
        black,
        10,
      );
      turned(
        g,
        -0.175,
        0.012,
        0,
        [
          [0, 0.012],
          [0.107, 0.011],
        ],
        steel,
        chrome,
        8,
      );
      ball(g, -0.175, 0.125, 0, 0.039, 0xf22421);
      for (let j = 0; j < 3; j++) {
        const a = 0.048 + j * 0.083;
        turned(
          g,
          a,
          0,
          0.014,
          [
            [0, 0.035],
            [0.007, 0.035],
            [0.013, 0.028],
          ],
          steel,
          chrome,
          8,
        );
        turned(
          g,
          a,
          0.013,
          0.014,
          [
            [0, 0.027],
            [0.012, 0.026],
            [0.014, 0.021],
          ],
          glaze,
          [0xffa429, 0x2ba6aa, 0xff963c][j],
          10,
        );
      }
      sticker(g, -0.166, -0.065, 0.178, 0.137, 0.063, art.play);
      g.box(0.045, -0.265, -0.066, 0.019, 0.063, 0.012, metal, black);
      g.box(0.041, -0.342, -0.059, 0.064, 0.038, 0.023, steel, chrome);
      for (const s of [-1, 1])
        g.rod(
          [s * 0.344, -0.061, 0.176],
          [s * 0.344, -0.061, 0.18],
          0.022,
          steel,
          chrome,
          6,
        );
    }),
  );
}

const colours = [0xffaa23, 0xcb3525, 0x457dc1, 0x55cca1, 0xf27f7b, 0xb060a3];
export function prize(g, x, y, z, r, col) {
  g.pad(x, y - r * 0.996, z, r * 1.473, r * 1.287, 0.85);
  ball(g, x, y, z, r, col, r > 0.05 ? col : 0xaa9d91, 12);
  turned(
    g,
    x,
    y,
    z,
    [
      [-0.032 * r, r],
      [0.024 * r, r],
    ],
    metal,
    0xd09d7a,
    8,
    true,
  );
}

function capsuleBox(g, x, y, z, colour, kind) {
  g.at(x, y, z, 0, () => {
    g.box(0, 0.39, -0.051, 0.393, 0.762, 0.58, metal, colour);
    g.box(0, 0.218, 0.314, 0.392, 0.426, 0.15, metal, colour);
    g.box(0, 0.815, 0.027, 0.409, 0.092, 0.765, metal, colour);
    for (const s of [-1, 1])
      g.rod(
        [s * 0.172, 0.814, 0.408],
        [s * 0.172, 0.814, 0.416],
        0.021,
        steel,
        chrome,
        7,
      );
    for (const s of [-1, 1])
      g.box(s * 0.188, 0.599, 0.287, 0.022, 0.343, 0.193, metal, shell);
    sticker(g, 0, 0.634, 0.243, 0.342, 0.237, art.prize + kind);
    g.box(0, 0.756, 0.329, 0.32, 0.017, 0.032, filament, 0xfff1cf);
    for (let j = 0; j < 4; j++)
      prize(
        g,
        (j - 1.5) * 0.084,
        0.472,
        0.307,
        0.0415,
        colours[(j + 3 * kind) % colours.length],
      );
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (i / 5 - 0.5),
        b = Math.PI * ((i + 1) / 5 - 0.5);
      const point = (u, S) => [
        S * 0.189,
        0.603 + Math.sin(u) * 0.174,
        0.371 + 0.087 * Math.cos(u),
      ];
      g.face(
        point(a, -1),
        point(a, 1),
        point(b, 1),
        point(b, -1),
        clear,
        shell,
      );
    }
    // The turning grip and coin slot project past the dispensing chute.
    g.rod(
      [-0.041, 0.285, 0.388],
      [-0.041, 0.285, 0.407],
      0.179,
      metal,
      black,
      14,
    );
    g.rod(
      [-0.041, 0.285, 0.406],
      [-0.041, 0.285, 0.436],
      0.149,
      glaze,
      shell,
      16,
    );
    g.rod([-0.092, 0.247, 0.447], [0.01, 0.323, 0.447], 0.042, metal, 0xd5c491);
    g.box(0.115, 0.306, 0.394, 0.071, 0.133, 0.026, steel, chrome);
    g.rod([0.115, 0.362, 0.405], [0.115, 0.362, 0.411], 0.012, metal, black, 7);
    g.box(0.115, 0.303, 0.409, 0.013, 0.079, 0.01, metal, black);
    g.box(-0.035, 0.103, 0.394, 0.238, 0.126, 0.024, metal, black);
    g.box(-0.035, 0.131, 0.41, 0.205, 0.048, 0.022, metal, 0x37414b);
    sticker(g, 0.102, 0.196, 0.39, 0.1, 0.049, art.coin);
  });
}

export function capsuleStack(g, side) {
  g.at(0, 0, 0, 0, () => {
    g.box(0, 0.076, 0, 0.833, 0.15, 0.761, metal, black);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 2; j++)
        capsuleBox(
          g,
          s * 0.206,
          0.144 + j * 0.86,
          0,
          s === side ? 0xf9bd29 : 0x2daba3,
          j ^ (s > 0 ? 1 : 0),
        );
    }
    g.box(0, 1.939, 0.023, 0.839, 0.164, 0.757, metal, 0x0e6572);
    g.face(
      [-0.393, 1.871, 0.408],
      [0.393, 1.871, 0.408],
      [0.393, 2.008, 0.408],
      [-0.393, 2.008, 0.408],
      MAT.sign,
      shell,
      { id: art.capsule, width: 1, height: 1 },
    );
    g.source(0, 1.594, 0.713, 0xffeeab, 1.62, 1.49);
    g.source(0, 0.722, 0.661, 0xffdb94, 0.637, 1.27);
  });
}
