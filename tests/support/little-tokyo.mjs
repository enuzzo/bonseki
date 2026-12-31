import { frontage, throughStreets } from "../../src/streets/neighbourhood.mjs";
import { plantMark } from "../../src/plants/garden.mjs";
import { roadDefaults } from "../../src/streets/ways.mjs";

// A construction recipe becomes ordinary paths, lots, brush strokes
// and planted specimens. Only those editable parts enter the project.
function street(id, width, points, paving = 0, bridge = 1, rise = 35) {
  return { ...roadDefaults, id, width, points, paving, bridge, rise };
}
const terrace = (x, z, r, h, s = 0.34, p = 1) => [x, z, r, 0, 4, p, s, h];
const stone = (x, z, r, amount = 0.42) => [x, z, r, 0, 6, amount, 0.72, 0, 2];
const trees = (seed, plants) =>
  plants.map(([specimen, x, z, plantSize = 85, plot = 1.5], i) =>
    plantMark({ specimen, seed, plot, plantSize, clearing: plot }, { x, z }, i),
  );

// Support a street leaving the diorama without filling the whole
// waterfront. Like all other ground here these are editable strokes.
function causeways(paths, marks) {
  for (const way of paths)
    for (const i of [0, -1]) {
      const [x, z] = way.points.at(i);
      if (Math.max(Math.abs(x), Math.abs(z)) < 31.999) continue;
      const [u, v] = way.points.at(i ? -2 : 1);
      const n = Math.ceil(Math.hypot(u - x, v - z) / 2.45);
      const w = way.width * 0.5 + 2.67;
      for (let j = 0; j < n; j++) {
        const t = j / n;
        marks.push(
          terrace(
            x + (u - x) * t,
            z + (v - z) * t,
            w,
            z < -24 ? 0.72 : 1.02,
            0.285,
          ),
        );
      }
    }
}

export function littleTokyo() {
  const seed = 5129;
  const paths = [
    street(1, 3.55, [
      [-24, 0],
      [24, 0],
    ]),
    street(
      2,
      3,
      [
        [0, -26],
        [0, 20],
      ],
      0,
      1,
      18,
    ),
    street(3, 2.1, [
      [-15, -12],
      [-15, 0],
    ]),
    street(4, 2.35, [
      [15, 0],
      [15, 16],
    ]),
    street(5, 2.65, [
      [-24, -12],
      [10, -12],
      [17, -13],
      [24, -12],
    ]),
    street(6, 1.9, [
      [-20, 14],
      [0, 14],
    ]),
  ];
  for (const path of paths) path.paving = 4;
  const houses = frontage(paths, seed, [
    [1, -1, 3.8, 5.5, 6.5, 2, 1, 0],
    [1, -1, 13.2, 4, 5, 3, 2, 1],
    [1, -1, 19.1, 4, 6.5, 2, 1, 3],
    [1, -1, 29.38, 5.5, 6, 2, 1, 0],
    [1, -1, 36.8, 5.5, 5.5, 2, 2, 1],
    [1, -1, 44.65, 6.5, 6, 2, 1, 2],
    [1, 1, 3.5, 5.5, 6.5, 3, 2, 1],
    [1, 1, 10.8, 5.5, 5, 2, 1, 0],
    [1, 1, 18.3, 5.5, 6, 2, 2, 4],
    [1, 1, 28.75, 4.5, 6, 1, 1, 1],
    [1, 1, 34.9, 4, 6.5, 2, 1, 0],
    [1, 1, 44.3, 5.5, 7, 3, 2, 1],
    [2, 1, 45.2, 5, 5, 2, 1, 1],
    [2, -1, 40.2, 4, 4, 1, 1, 0],
    [4, 1, 15.7, 4.5, 4, 2, 2, 0],
    [4, -1, 15.7, 5, 6, 2, 1, 2],
    [6, 1, 0.9, 6, 6, 2, 1, 0],
    [6, 1, 8.15, 4.5, 5, 3, 2, 0],
  ]);
  throughStreets(paths);
  const marks = [];
  for (const x of [-24, -16, -8, 0, 8, 16, 24]) {
    for (const z of [-8, 1, 10, 19]) {
      marks.push(terrace(x, z, 9.3, 1.02, 0.27));
      marks.push(stone(x, z, 10.4, 0.33));
    }
    marks.push(terrace(x, -29, 7.8, 0.72, 0.44));
  }
  causeways(paths, marks);
  // A second narrow channel links the sheltered inlets across both exits.
  for (const x of [0, 15])
    for (let dx = -3.6; dx <= 3.6; dx += 1.2)
      marks.push(terrace(x + dx, 28.5, 2.42, -2.36, 0.45));
  // A pair of garden shelves keeps the shallow inlets visible at the cut.
  for (const x of [-26, 26]) {
    marks.push(
      terrace(x, -5, 6.35, 1.02, 0.27),
      terrace(x, 5, 6.1, 1.02, 0.27),
    );
  }
  marks.push(
    terrace(0, -14.75, 2.78, 0.9, 0.42),
    terrace(0, -24.95, 2.68, 0.74, 0.4),
  );
  return {
    seed,
    paths,
    houses,
    marks,
    type: 3,
    bed: 3,
    depth: 3,
    landform: 3,
    islands: 0,
    bankRelief: 0,
    reef: 0,
    wind: 2,
    tide: 1,
    waveHeight: 32,
    caustics: 32,
    treeKind: 3,
    season: 1,
    hour: 15.15,
    direct: 74,
    cloud: 7,
    sunTurn: -62,
    tilt: 20,
    shade: 71,
    amber: 19,
    contact: 96,
    boatMode: 0,
    turf: 31,
    growth: 14,
    density: 19,
    treeSize: 62,
    rockiness: 8,
    reeds: 7,
    lilies: 0,
    fish: 2,
    school: [7, -19],
    fishCount: 9,
    garden: trees(seed, [
      [4, -19, 10.7, 64],
      [4, 21.7, 20.3, 91],
      [4, -23.2, -26, 87],
      [3, -12, -26, 78],
      [4, 5.5, -25.5, 77],
      [3, 15, -26, 73],
      [4, 24, -25, 94],
      [3, 10, 19, 63],
      [4, -4.3, 24, 73],
      [8, 11, 11, 85, 1.2],
      [8, 18.5, -14, 91, 1.1],
      [10, -26.85, 18.64, 116, 3.35],
      [10, 5.3, 21, 99, 3.15],
      [10, -13.2, 10.95, 85, 1.65],
      [10, -5.7, 11.06, 78, 1.24],
      [10, 27.2, -7, 121, 2.38],
      [10, -27, 5, 111, 2.45],
      [10, 27.28, 4.82, 94, 2.51],
      [10, 19.32, 22.17, 107, 2.66],
      [10, -26.5, -8.19, 91, 2.15],
      [11, -3.97, -28.05, 96],
      [11, -17.5, -27.7, 99],
      [11, 10.72, -27.58, 99],
      [11, -7.46, -26.71, 80],
      [11, -15.58, -14.32, 92],
      [11, 9.72, 24.52, 96],
      [11, -27.05, -25.74, 45],
      [11, 23.66, -14.36, 88],
      [11, -20.3, -26.1, 70],
      [11, -11.6, 24, 52],
      [11, 25.64, -28.38, 91],
      [11, -27.56, -4.7, 92],
      [11, 4.1, -28.23, 74],
      [11, 19.28, -26.7, 73],
      [11, -7.91, -14.97, 52],
      [11, 5.6, -14.39, 86],
      [11, 9, 24.74, 63],
      [11, 29.58, -8.21, 62],
      [4, -24.3, 24.9, 72],
      [3, -18.5, 24.8, 82],
      [11, 24.1, 24.1, 85],
      [11, 29.36, 7.3, 66],
      [4, -26.3, -28.2, 66],
    ]),
  };
}
