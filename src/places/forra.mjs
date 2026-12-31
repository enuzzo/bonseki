import { readFrame, readState } from "../app/project-file.mjs";
import { plantMark } from "../plants/garden.mjs";

// These are ordinary editable levelling strokes. Water levels and directions
// must be surveyed from the resulting relief, even after a project is edited.
const seed = 32;
const shelves = [
  [-4, 7.5, 10.9, 8.6, 0.76, 0.68],
  [2, 6, 8, 7, 0.78, 0.54],
  [1, -3.2, 9.6, 4.4, 0.67, 0.82],
  [-4.6, -6.8, 8.1, 3.1, 0.77, 0.87],
  [1.1, -7, 7.4, 3.9, 0.72, 0.79],
  [4.1, -3, 5.5, 4.3, 0.92, 0.59],
  [-7.3, -0.9, 5.1, 5.6, 0.78, 0.79],
  [-3, 3.1, 5.3, 7.2, 0.53, 0.9],
  [5.4, 2.3, 5.4, 5.3, 0.66, 0.84],
];
const upper = [
  [-11.5, 8, 2.5, 8.3],
  [-9.9, 8.4, 2, 7.6],
  [-8.8, 8, 1.8, 7.2],
  [-7.7, 7.4, 2, 6.65],
  [-6, 7.8, 4.4, 4.6, 0.76],
  [-4, 7.4, 4.3, 4.3, 0.83],
  [-3.6, 5.4, 3.2, 5.6],
  [-3.6, 4.2, 2.3, 6.12],
  [-3.2, 3.3, 2.1, 6.05, 0.9],
  [-3.2, 2.4, 2, 5.94, 0.94],
];
const tributary = [
  [9.6, 6, 2.1, 7.3],
  [8.6, 5.4, 1.9, 6.8],
  [7.6, 4.8, 1.7, 6.37],
  [6.8, 4, 1.7, 6.1],
  [6.5, 3, 1.4, 5.49],
  [6, 2.2, 1.56, 5.28],
  [5.4, 1.5, 1.63, 4.72],
  [4.4, 1.2, 1.77, 4.28],
  [3.4, 1, 1.38, 4.08],
  [2.4, 0.4, 1.8, 3.7],
  [1.7, -0.1, 1.72, 3.45],
  [0.9, -0.6, 1.6, 3.12],
];
const lower = [
  [-3.3, -0.25, 2.02, 3.2, 0.22],
  [-2.5, -0.8, 2.1, 3.1, 0.64],
  [-1, -1.2, 2.3, 2.93, 0.69],
  [0.2, -2.1, 2.1, 2.56, 0.64],
  [0.4, -3.1, 2.42, 2.33],
  [1.1, -5.3, 4, 0.31, 0.75],
  [-1.6, -6, 4.4, 0.12, 0.8],
  [-3.1, -7.3, 2.9, 0.6, 0.79],
  [-2.8, -8.7, 2.2, 1.37],
  [-2.5, -9.5, 2.08, 1.57],
  [-2.3, -10.5, 2.12, 1.28],
  [-1.9, -11.6, 2.4, 0.82],
  [-0.9, -12.6, 2.44, 0.44],
  [0.1, -13.1, 2.64, -0.4],
];
const bed = [...upper, ...tributary, ...lower];
const marks = [...shelves, ...bed].map(
  ([x, z, r, h, soft = 0.7, weight = 1]) => [x, z, r, 0, 4, weight, soft, h],
);
for (const [x, z, r] of bed)
  marks.push([x, z, r + 0.8, 0, 6, 0.47, 0.86, 0, 3]);
const garden = bed.map(([x, z, r], i) =>
  plantMark(
    { specimen: 0, seed, plantSize: 100, clearing: r * 0.47 + 0.22 },
    { x, z },
    i,
  ),
);
const frame = (eye, target, pin = target) =>
  readFrame({ eye, target, pin, anchor: [0.5, 0.5] });
export const forra = {
  id: "forra",
  name: "La forra",
  state: readState({
    stage: 1,
    type: 2,
    seed,
    landform: 2,
    bed: 3,
    depth: 4.2,
    relief: 12,
    islands: 2,
    boatMode: 0,
    tide: 1,
    wind: 2,
    season: 2,
    hour: 10,
    cloud: 11,
    direct: 64,
    sunTurn: -48,
    treeKind: 1,
    treeSize: 73,
    growth: 49,
    rockiness: 74,
    tilt: 18,
    miniature: 50,
    clarity: 92,
    marks,
    garden,
    springs: [
      [-11.6, 8, 3200],
      [9.6, 6, 1450],
    ],
  }),
  pose: frame([17, 32, -40], [-1.2, 4, 1], [-3.2, 4.6, 1.4]),
};
export const salto = frame([0.68, 7.26, -10.65], [-3.2, 4.62, 1.4]);
export const rapida = frame([-0.7, 10.6, -6.8], [5.3, 4.8, 1.6]);
export const lago = frame([-7.8, 10.4, -20], [-1.4, 1.8, -5.7]);
