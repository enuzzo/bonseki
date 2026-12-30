import { MAT } from "./joinery.mjs";
import { turned } from "./turned.mjs";
const { cutStone: flagstone, wood, slate, lamp, metal } = MAT;
const { sin, cos, PI, max, min, round } = Math;

// Low ledge, hollow housing above the shaft, a swept stone cap. All
// horizontal sections are measured up from the base, not from sea level.
export function stoneLight(g, scale) {
  const grey = 0xaba595,
    rim = 0x716d5f,
    shadow = 0x57462d;
  const profile = (y, points, colour, n = 10) =>
    turned(
      g,
      0,
      y * scale,
      0,
      points.map(([v, r, t]) => [scale * v, scale * r, t]),
      flagstone,
      colour,
      n,
    );
  const box = (x, y, z, w, h, d, m, c) =>
    g.box(
      x * scale,
      y * scale,
      z * scale,
      w * scale,
      h * scale,
      d * scale,
      m,
      c,
    );
  profile(
    0,
    [
      [-0.064, 0.238],
      [0.07, 0.241],
      [0.088, 0.239],
      [0.122, 0.204],
      [0.145, 0.147],
      [0.155, 0.13, rim],
      [0.188, 0.126],
      [0.385, 0.115],
      [0.397, 0.127, rim],
      [0.423, 0.129],
      [0.435, 0.113],
      [0.598, 0.112],
      [0.623, 0.129],
      [0.658, 0.181],
      [0.667, 0.2, rim],
      [0.71, 0.204],
      [0.724, 0.193],
    ],
    grey,
    12,
  );
  box(0, 0.747, 0, 0.354, 0.058, 0.354, flagstone, grey);
  box(0, 0.901, 0, 0.204, 0.27, 0.206, lamp, 0xffd791);
  for (const side of [-1, 1]) {
    box(side * 0.136, 0.904, 0, 0.049, 0.26, 0.317, flagstone, grey);
    for (const z of [-1, 1])
      box(side * 0.123, 0.906, z * 0.134, 0.053, 0.277, 0.051, flagstone, grey);
    box(0, 0.902, side * 0.126, 0.218, 0.019, 0.018, metal, shadow);
    for (const mark of [-0.034, 0.034])
      box(mark, 0.904, side * 0.125, 0.012, 0.277, 0.018, metal, shadow);
  }
  box(0, 1.049, 0, 0.379, 0.059, 0.379, flagstone, rim);
  for (let k = 0; k < 4; k++)
    g.at(0, 0, 0, k * PI * 0.5, () => {
      const shell = (u, depth, y, flick) => [
        u * depth * scale,
        (y + flick * u * u * u * u) * scale,
        depth * scale,
      ];
      let prev;
      for (const [d, y, f] of [
        [0.171, 1.06, 0],
        [0.28, 1.072, 0.043],
        [0.288, 1.103, 0.051],
        [0.209, 1.131, 0.023],
        [0.091, 1.186, 0.003],
        [0.066, 1.216, 0],
      ]) {
        const ring = Array.from({ length: 7 }, (_, i) =>
          shell(i / 3 - 1, d, y, f),
        );
        if (prev)
          for (let i = 0; i < 6; i++)
            g.face(
              prev[i],
              prev[i + 1],
              ring[i + 1],
              ring[i],
              flagstone,
              d > 0.24 ? rim : grey,
              { width: 1, height: 1 },
            );
        prev = ring;
      }
      g.rod(
        shell(0.967, 0.067, 1.208, 0),
        shell(0.967, 0.284, 1.11, 0.043),
        0.033 * scale,
        flagstone,
        grey,
        6,
        1.25,
      );
    });
  profile(
    1.197,
    [
      [0, 0.079],
      [0.042, 0.082],
      [0.058, 0.061, rim],
      [0.089, 0.078],
      [0.126, 0.065],
      [0.155, 0.028],
      [0.185, 0.011],
    ],
    grey,
  );
}

export function plankWall(g, w, h, tone) {
  const timber = tone % 2 ? 0x342c28 : 0x423731;
  const top = h + 0.33;
  // Unequal end blocks, individual planks, deep coping and a round ridge.
  for (let k = 0; k < 2; k++) {
    let x = -w * 0.5,
      i = 0;
    while (x < w * 0.5 - 0.006) {
      const l = min(w * 0.5 - x, i++ === 0 ? (k ? 0.45 : 0.246) : 0.438);
      g.box(
        x + l * 0.5,
        0.076 + 0.163 * k,
        0,
        l - 0.004,
        k ? 0.155 : 0.178,
        0.256,
        flagstone,
        k ? 0xa29380 : 0x817766,
      );
      x += l;
    }
  }
  g.box(0, 0.284, 0, w, 0.055, 0.213, flagstone, 0x696055);
  g.box(0, 0.308 + 0.5 * h, 0, w - 0.017, h, 0.087, wood, 0x251e1d);
  const nr = max(3, round(w / 0.136));
  for (let k = 0; k < nr; k++) {
    const x = w * ((k + 0.5) / nr - 0.5);
    for (const side of [-1, 1])
      g.box(
        x,
        0.321 + 0.5 * h,
        0.053 * side,
        w / nr - 0.006,
        h + 0.012,
        0.023,
        wood,
        timber,
        0.89 + g.random() * 0.32,
      );
  }
  for (const s of [-1, 1])
    g.box(
      (s * (w - 0.083)) / 2,
      0.318 + 0.5 * h,
      0,
      0.086,
      h + 0.026,
      0.174,
      wood,
      0x291e1a,
    );
  g.box(0, top - 0.049, 0, w + 0.011, 0.074, 0.166, wood, timber);
  g.box(0, top - 0.004, 0, w + 0.053, 0.049, 0.314, wood, 0x534135);
  const count = round(w / 0.208);
  for (const s of [-1, 1]) {
    const face = [
      [-w / 2 - 0.022, top + 0.018, s * 0.192],
      [w / 2 + 0.022, top + 0.018, s * 0.192],
      [w / 2 + 0.022, top + 0.086, 0],
      [-w / 2 - 0.022, top + 0.086, 0],
    ];
    if (s < 0) face.reverse();
    g.face(...face, slate, 0x404149);
    for (let i = 0; i <= count; i++) {
      const x = w * (i / count - 0.5);
      g.rod(
        [x, top + 0.081, 0],
        [x, top + 0.02, s * 0.197],
        0.064,
        slate,
        0x4c4e58,
        7,
      );
    }
  }
  g.rod(
    [-w / 2 - 0.035, top + 0.092, 0],
    [w / 2 + 0.035, top + 0.092, 0],
    0.081,
    slate,
    0x494852,
    8,
  );
}

export function stepStone(g, w, d, top, tint) {
  const n = 10,
    id = g.random();
  const ring = Array.from({ length: n }, (_, i) => {
    const a = (2 * PI * i) / n,
      r = 0.4 + 0.094 * g.random();
    return [sin(a) * w * r, cos(a) * d * r];
  });
  const edges = [
    [-0.045, 0.956],
    [top - 0.012, 1],
    [top, 0.94],
  ].map(([h, d]) => ring.map(([x, z]) => [x * d, h, z * d]));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < 2; k++)
      g.face(
        edges[k][i],
        edges[k][j],
        edges[k + 1][j],
        edges[k + 1][i],
        flagstone,
        tint,
        { shade: k ? 1.12 : 0.755, id, width: 1, height: 1 },
      );
    g.face([0, top, 0], edges[2][i], edges[2][j], null, flagstone, tint, {
      id,
      width: 1,
      height: 1,
    });
  }
}
