// Two places the visit no longer shows: Via Sakura took their place. Their
// recipes stay here because the primitives were proved on them, and because
// people may have saved projects that began there.
import { littleTokyo } from "./little-tokyo.mjs";
import { plantMark } from "../../src/plants/garden.mjs";
import { home } from "../../src/streets/lot.mjs";
import { readFrame, readState } from "../../src/app/project-file.mjs";
const terrace = (x, z, r, h, soft = 0.62, weight = 0.99) => [
  x,
  z,
  r,
  0,
  4,
  weight,
  soft,
  h,
];
const paint = (x, z, r, ink, amount = 0.5) => [
  x,
  z,
  r,
  0,
  6,
  amount,
  0.92,
  0,
  ink,
];
const build = (id, x, z, style, angle, w, d, floors, variant, finish = 0) =>
  home({ id, x, z, style, angle, w, d, floors, variant, finish });
const line = (
  id,
  points,
  width = 1.5,
  paving = 1,
  bridge = 0,
  rise = 46,
  rail = 1,
) => ({ id, points, width, paving, bridge, rise, rail });
function place(id, name, eye, target, pin, world) {
  return {
    id,
    name,
    photo: `./luoghi/${id}.jpg`,
    pose: readFrame({ eye, target, pin, anchor: [0.5, 0.5] }),
    state: readState(world),
  };
}
const sow = (seed, plants) =>
  plants.map(([specimen, x, z, scale = 100, plot = 1.4], sequence) =>
    plantMark(
      { specimen, seed, plot, plantSize: scale, clearing: plot },
      { x, z },
      sequence,
    ),
  );
export const oldPlaces = [
  place(
    "ciliegi",
    "Il ponte dei ciliegi",
    [9.42, 17.34, -52.6],
    [-5.65, 1.58, -7.2],
    [-4, 0.5, -12],
    {
      type: 3,
      bed: 3,
      landform: 3,
      islands: 2,
      seed: 6,
      depth: 3.5,
      relief: 6,
      theme: 3,
      treeKind: 4,
      growth: 69,
      treeSize: 84,
      wind: 2,
      tide: 1,
      hour: 9,
      sunTurn: -108,
      direct: 82,
      amber: 31,
      clarity: 94,
      cloud: 9,
      weather: 0,
      tilt: 22,
      boatMode: 0,
      season: 1,
      lilies: 63,
      reeds: 71,
      fish: 2,
      school: [-7, -11],
      fishCount: 19,
      marks: [
        terrace(-2, 9, 12, 4, 0.79),
        terrace(9, 3, 10, 3.8, 0.72),
        terrace(-9, 2, 9, 2.4, 0.74),
        terrace(0.2, -4.5, 9, 1.15, 0.46),
        terrace(-7, -11, 6, -1.62, 0.76, 1),
        terrace(-17, -10, 7.5, 0.9, 0.5),
        terrace(6, -8, 6, 0.74, 0.72),
        paint(1, -6, 9, 2, 0.56),
        paint(-8, -5, 6, 2),
        paint(-16, -11, 6, 2, 0.62),
      ],
      houses: [build(1, -0.85, -5.7, 1, 170, 8, 6, 2, 1)],
      paths: [
        line(
          1,
          [
            [0, -8.6],
            [0, -10],
            [-3.4, -12],
            [-12.4, -12.1],
            [-19.1, -10.3],
          ],
          1.75,
          1,
          2,
          57,
        ),
        line(
          2,
          [
            [-19.1, -10.3],
            [-17, -7],
            [-13, -5],
            [-13, 3],
            [-8, 10],
          ],
          1.08,
          0,
          0,
          9,
          0,
        ),
      ],
      garden: sow(6, [
        [4, 6.6, -7.7, 99],
        [4, -12.7, -6.5, 89],
        [4, -17.8, -8, 115],
        [4, -8.6, -2.5, 76],
        [3, -5, 2, 85],
        [1, 1.5, 5, 129],
        [1, -10, 6, 95],
        [2, 9, -2, 92],
        [8, 5.6, -9.6, 110, 1.52],
        [6, -13.6, -10, 73],
        [7, -9, -6.6, 87],
        [7, -11, -8.9, 110],
        [9, -7.6, -8.9, 100, 1.18],
        [9, -9.4, -13.7, 104, 1.5],
      ]),
    },
  ),
  place(
    "tokyo",
    "Tokyo · Giardini sul canale",
    [39, 33, -66],
    [-1.2, 3.8, 0],
    [0.5, 2.1, -0.4],
    littleTokyo(),
  ),
];
export const oldPlace = (id) => oldPlaces.find((p) => p.id === id);
