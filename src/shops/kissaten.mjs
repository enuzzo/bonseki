// Kissaten. The demitasse, handle and saucer share a foot datum,
// whether on the bar, under a group head or drying above the boiler.
import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
import { cord, disk, oval } from "../buildings/little-forms.mjs";
const { steel, porcelain, metal, beans } = MAT;
const black = 0x291e1a,
  cream = 0xffefcf,
  grey = 0x887d70,
  brass = 0xc19653;
export function demitasse(
  g,
  x,
  y,
  z,
  trim = brass,
  full = false,
  upturned = false,
) {
  const at = (v) => y + (upturned ? 0.078 - v : v);
  const p = [
    [0, 0.028, 0x765244],
    [0.005, 0.028],
    [0.008, 0.032],
    [0.019, 0.039],
    [0.04, 0.045],
    [0.064, 0.047],
    [0.068, 0.047, trim],
    [0.075, 0.048],
    [0.078, 0.047, trim],
    [0.078, 0.044, trim],
  ];
  if (!upturned) p.push([0.073, 0.043, cream], [0.058, 0.042, cream]);
  for (const a of p) a[0] = at(a[0]) - y;
  if (upturned) p.reverse();
  turned(g, x, y, z, p, porcelain, cream, full ? 16 : 10);
  cord(
    g,
    [
      [x + 0.043, at(0.062), z],
      [x + 0.059, at(0.066), z],
      [x + 0.069, at(0.061), z],
      [x + 0.072, at(0.05), z],
      [x + 0.068, at(0.036), z],
      [x + 0.056, at(0.028), z],
      [x + 0.039, at(0.024), z],
    ],
    0.0048,
    porcelain,
    cream,
    6,
  );
  if (full) {
    disk(g, x, y + 0.066, z, 0.0426, MAT.tea, 0x481707, 16);
    turned(
      g,
      x,
      y + 0.066,
      z,
      [
        [0, 0.0425],
        [0.0007, 0.0394],
        [0.001, 0.0382, 0xdfa767],
      ],
      MAT.topping,
      0xac6c33,
      16,
      true,
    );
  }
}
export function coffeeSet(g, x, y, z, variant) {
  g.pad(x, y, z, 0.163, 0.16, 0.83);
  g.isolated(3, () => {
    const trim = variant % 2 ? 0x996323 : 0x214865;
    turned(
      g,
      x,
      y,
      z,
      [
        [0, 0.049],
        [0.004, 0.051],
        [0.013, 0.079],
        [0.018, 0.083],
        [0.02, 0.08, trim],
        [0.015, 0.068],
        [0.009, 0.045],
      ],
      porcelain,
      cream,
      18,
    );
    g.at(x, y + 0.009, z, ((variant % 3) - 1) * 0.4, () =>
      demitasse(g, 0, 0, 0, trim, true),
    );
    cord(
      g,
      [
        [x - 0.045, y + 0.021, z + 0.049, 0.003],
        [x + 0.015, y + 0.015, z + 0.056, 0.002],
        [x + 0.064, y + 0.022, z + 0.062, 0.0036],
      ],
      0.002,
      steel,
      grey,
      5,
      true,
    );
    oval(
      g,
      x - 0.053,
      y + 0.021,
      z + 0.048,
      0.015,
      0.003,
      0.009,
      steel,
      grey,
      7,
      4,
      -0.14,
      -0.2,
    );
  });
}
function dial(g, x, y, z) {
  g.rod([x, y, z - 0.011], [x, y, z + 0.016], 0.112, steel, 0xb9986c, 14);
  g.rod([x, y, z + 0.016], [x, y, z + 0.019], 0.099, metal, black, 14);
  const N = 16;
  const p = (j) => [
    x + Math.cos((j * 2 * Math.PI) / N) * 0.045,
    y + Math.sin((j * 2 * Math.PI) / N) * 0.045,
    z + 0.0196,
  ];
  for (let j = 0; j < N; j++) {
    const pts = [p(j), p(j + 1), [x, y, z + 0.0196]];
    g.face(...pts, null, MAT.dial, 0xfffbeb, {
      id: 7,
      mapAt: pts.map(([u, v]) => [0.5 + (u - x) / 0.09, 0.5 + (v - y) / 0.09]),
    });
  }
}
export function boiler(g) {
  g.isolated(21, () => {
    g.box(-0.091, 1.219, 0.281, 0.914, 0.608, 0.39, metal, 0x382527);
    g.box(-0.091, 1.419, 0.458, 0.943, 0.259, 0.269, metal, 0x9b221f);
    g.box(-0.091, 0.936, 0.382, 0.967, 0.073, 0.464, steel, grey);
    for (const y of [1.315, 1.529])
      g.box(-0.091, y, 0.591, 0.947, 0.012, 0.014, steel, brass);
    for (const sign of [-1, 1]) {
      const side = sign < 0 ? -0.297 : 0.113;
      turned(
        g,
        side,
        1.222,
        0.511,
        [
          [0, 0.014],
          [0.014, 0.016],
          [0.021, 0.067],
          [0.052, 0.074],
          [0.065, 0.08],
          [0.071, 0.08],
        ],
        steel,
        brass,
      );
      cord(
        g,
        [
          [side, 1.254, 0.56, 0.011],
          [side + 0.023, 1.241, 0.612, 0.011],
          [side + 0.036, 1.236, 0.636, 0.02],
          [side + 0.096, 1.228, 0.739, 0.018],
        ],
        0.019,
        metal,
        black,
        8,
        true,
      );
      dial(g, -0.091 + sign * 0.085, 1.425, 0.594);
      for (let i = 0; i < 3; i++) {
        const u = -0.091 + sign * (0.234 + i * 0.076);
        g.rod([u, 1.42, 0.59], [u, 1.42, 0.603], 0.047, steel, grey, 9);
        g.rod(
          [u, 1.42, 0.603],
          [u, 1.42, 0.61],
          0.033,
          metal,
          i === 0 ? 0xc07132 : black,
          7,
        );
      }
      demitasse(g, side, 0.9725, 0.516, brass, true);
      g.vapour(side, 1.046, 0.516, 0.064, 0.224);
    }
    for (let i = 0; i < 5; i++)
      demitasse(g, 0.213 - i * 0.158, 1.5485, 0.382, brass, false, true);
    cord(
      g,
      [
        [-0.48, 1.343, 0.559],
        [-0.512, 1.298, 0.611],
        [-0.512, 1.187, 0.635],
        [-0.49, 1.135, 0.66],
      ],
      0.01,
      steel,
      grey,
      7,
      true,
    );
    // Coffee grinder with conical hopper and a short chute under the burr.
    g.box(0.571, 0.913, 0.346, 0.216, 0.03, 0.337, metal, black);
    turned(
      g,
      0.571,
      0.928,
      0.298,
      [
        [0, 0.094],
        [0.028, 0.108],
        [0.282, 0.097],
        [0.3, 0.103],
        [0.324, 0.102, brass],
        [0.34, 0.087],
      ],
      metal,
      black,
      12,
    );
    g.box(0.571, 1.166, 0.415, 0.13, 0.127, 0.133, steel, grey);
    turned(
      g,
      0.571,
      1.264,
      0.298,
      [
        [0, 0.067],
        [0.037, 0.067],
        [0.193, 0.116],
        [0.243, 0.117],
        [0.25, 0.126, grey, steel],
        [0.261, 0.119, black, metal],
      ],
      beans,
      0x592c19,
      14,
    );
    for (let i = 0; i < 3; i++)
      turned(
        g,
        0.571,
        1.258 + i * 0.019,
        0.298,
        [
          [0, 0.085],
          [0.008, 0.086],
        ],
        steel,
        grey,
        12,
        true,
      );
  });
}
