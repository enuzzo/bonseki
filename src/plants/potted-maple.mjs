import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
const { cos, sin, PI } = Math;
const autumn = [
  0x8d1c24, 0xdc4531, 0xe5643a, 0xd64651, 0x8b1832, 0xb32c48, 0xce4345,
];
const summer = [0x4d7121, 0x99a442, 0x617334, 0x6a9637, 0x5a9434];
const bark = 0x693935;
const turn = 2.39996323;
const point = (p, y, a, r) => [p[0] + r * cos(a), p[1] + y, p[2] + r * sin(a)];

// Five lobes, one shared crease. The tips droop more than the centre.
// Give both sides real normals so the red leaf reads against a sign even
// looking up from the alley between two buildings.
function blade(g, root, a, r, tilt, col) {
  const wide = 0.78 * r;
  const hinge = point(root, 0.019 + tilt * 0.35, a, 0.36 * r);
  const edge = (u, v, y) => [
    hinge[0] + cos(a) * r * u - sin(a) * wide * v,
    hinge[1] + y,
    hinge[2] + sin(a) * r * u + cos(a) * wide * v,
  ];
  const ridge = edge(0.43, 0, 0.005 + tilt * 0.36);
  const id = g.random();
  const shape = [
    edge(-0.23, -0.83, -0.016),
    edge(0.26, -0.32, -0.004),
    edge(0.43, -0.89, -0.018 + tilt * 0.29),
    edge(0.49, -0.19, tilt * 0.36),
    edge(1, 0, -0.012 + tilt),
    edge(0.49, 0.19, tilt * 0.36),
    edge(0.43, 0.89, -0.018 + tilt * 0.29),
    edge(0.26, 0.32, -0.004),
    edge(-0.23, 0.83, -0.016),
    root,
  ];
  for (let i = 0; i < shape.length; i++) {
    const u = shape[i],
      v = shape[(i + 1) % shape.length];
    g.face(ridge, v, u, null, MAT.maple, col, { id });
    g.face(ridge, u, v, null, MAT.maple, col, { id, shade: 0.66 });
  }
}
function cluster(g, p, a, tones) {
  for (let f = 0; f < 7; f++) {
    const yaw = a + turn * f;
    const node = point(p, 0.111 - 0.021 * f, yaw, 0.056 + 0.097 * g.random());
    g.rod(p, node, 0.0072, MAT.wood, bark, 3, 0.43);
    for (let j = 0; j < 4; j++) {
      const dir = yaw + (j - 1.6) * 1.43 + 0.72 * g.random();
      blade(
        g,
        node,
        dir,
        0.058 + 0.038 * g.random(),
        0.017 - 0.057 * g.random(),
        tones[Math.floor(g.random() * tones.length)],
      );
    }
  }
}
function pot(g) {
  g.pad(0, 0, 0, 0.546, 0.558, 0.927, 0.404);
  turned(
    g,
    0,
    0,
    0,
    [
      [0, 0.211],
      [0.038, 0.226],
      [0.054, 0.239],
      [0.381, 0.307],
      [0.389, 0.324],
      [0.438, 0.324],
      [0.447, 0.311],
      [0.447, 0.284],
      [0.428, 0.277],
      [0.373, 0.27],
    ],
    MAT.clay,
    0x994932,
    8,
  );
  turned(
    g,
    0,
    0,
    0,
    [
      [0.383, 0.276],
      [0.41, 0.148],
      [0.419, 0.086],
    ],
    MAT.clay,
    0x2d1f15,
    8,
  );
  for (let i = 0; i < 42; i++) {
    const a = turn * i,
      r = 0.074 + 0.16 * g.random(),
      y = 0.413 - 0.15 * (r - 0.08);
    const roll = i % 3 === 0;
    const p = point([0, 0, 0], y, a, r);
    g.rod(
      [p[0], y - 0.021, p[2]],
      [p[0] + 0.006, y + 0.013 * g.random(), p[2]],
      roll ? 0.076 : 0.012 + g.random() * 0.032,
      roll ? MAT.moss : MAT.clay,
      roll ? (i % 2 ? 0x566423 : 0x84803c) : 0x7d6455,
      5,
      0.64,
    );
  }
}
export function maple(g, x, y, z, h, red) {
  const tones = red ? autumn : summer;
  // Replacing the old 7 x 12 sprays must leave all other props intact.
  g.at(x, y, z, 0, () =>
    g.isolated(521, () => {
      pot(g);
      const foot = [0, 0.384, 0],
        low = [0.038, h * 0.337, 0.006],
        mid = [0.024, h * 0.438, -0.017],
        base = [0.069, h * 0.54, -0.022];
      g.rod(foot, low, 0.114, MAT.wood, bark, 8, 0.764);
      g.rod(
        [low[0], low[1] - 0.016, low[2]],
        mid,
        0.089,
        MAT.wood,
        bark,
        7,
        0.85,
      );
      g.rod(
        [mid[0], mid[1] - 0.021, mid[2]],
        base,
        0.077,
        MAT.wood,
        bark,
        6,
        0.86,
      );
      for (let i = 0; i < 6; i++)
        g.rod(
          [0, 0.447, 0],
          point(foot, 0.017, turn * i, 0.132),
          0.054,
          MAT.wood,
          bark,
          5,
          0.16,
        );
      for (let i = 0; i < 7; i++) {
        const a = turn * i,
          t = i / 7,
          rad = 0.53 * (1 - 0.66 * t);
        const end = point(foot, h * (0.615 + 0.368 * t) - foot[1], a, rad);
        const elbow = point(base, h * (0.023 + 0.18 * t), a + 0.26, rad * 0.28);
        const shoulder = point(
          elbow,
          h * (0.029 + 0.126 * t),
          a - 0.37,
          rad * 0.381,
        );
        g.rod(
          [base[0], base[1] - 0.022, base[2]],
          elbow,
          0.048,
          MAT.wood,
          bark,
          6,
          0.76,
        );
        g.rod(elbow, shoulder, 0.039, MAT.wood, bark, 5, 0.53);
        g.rod(shoulder, end, 0.023, MAT.wood, bark, 5, 0.46);
        cluster(g, end, a, tones);
      }
      g.source(-0.384, 0.546, 0.261, red ? 0xffab77 : 0xffcb81, 1.87, 2.31);
    }),
  );
}
