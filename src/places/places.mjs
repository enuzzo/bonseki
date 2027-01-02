import { crisp } from "../render/optics.mjs";
import { neonQuarter } from "./yokocho.mjs";
import { sakuraStreet } from "./sakura.mjs";
import { cliffHouse } from "./scogliera.mjs";
import { isola } from "./isola.mjs";
import { riomaggiore } from "./riomaggiore.mjs";
import { home } from "../streets/lot.mjs";
import { plantMark } from "../plants/garden.mjs";
import { readFrame, readState } from "../app/project-file.mjs";
import { plate } from "../land/plate.mjs";
// The examples are editor recipes. All construction uses the same strokes,
// seedlings and components available to a player in a blank sandbox.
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
const sow = (seed, plants) =>
  plants.map(([specimen, x, z, scale = 100, plot = 1.4], sequence) =>
    plantMark(
      { specimen, seed, plot, plantSize: scale, clearing: plot },
      { x, z },
      sequence,
    ),
  );
function place(id, name, eye, target, pin, world, formerly) {
  const state = readState({ stage: 1, ...world, ...crisp });
  return {
    id,
    name,
    ...(formerly && { formerly }),
    photo: `./luoghi/${id}.jpg`,
    pose: readFrame({ eye, target, pin, anchor: [0.5, 0.5] }, plate(state)),
    state,
  };
}
export const places = [
  place(
    "sakura",
    "Via Sakura",
    [1.95, 2.7, 22.2],
    [-1.25, 1.95, 3.2],
    [-1.3, 3.6, 4.6],
    sakuraStreet(),
    ["ciliegi", "tokyo"],
  ),
  place(
    "borgo",
    "Borgo sul fiume",
    [24, 35, -92],
    [1.32, 3.85, -4.5],
    [0, 2.3, -9.5],
    {
      type: 4,
      bed: 4,
      landform: 4,
      seed: 7,
      depth: 4,
      relief: 7,
      theme: 5,
      density: 58,
      treeKind: 0,
      treeSize: 81,
      wind: 3,
      current: 1.75,
      clarity: 69,
      tide: 2,
      hour: 15,
      boatMode: 0,
      season: 3,
      leafFall: 48,
      fish: 1,
      fishCount: 18,
      growth: 55,
      cloud: 6,
      marks: [
        terrace(-12, -4, 9, 2, 0.45),
        terrace(-20, -8, 8.5, 3.1, 0.55),
        terrace(-12, 5, 8, 2.4, 0.57),
        terrace(16, -4, 8, 1.9, 0.42),
        terrace(22, 4, 8, 3.2, 0.65),
        paint(-13, -7, 7, 3, 0.44),
      ],
      houses: [
        build(1, -11.2, -4.2, 0, 149, 6.5, 6, 2, 3, 1),
        build(2, -20.95, -7.8, 0, 115, 6, 7, 2, 6, 2),
        build(3, -11.8, 5.5, 0, 163, 7, 7, 3, 5, 0),
        build(4, -22.3, 3.6, 0, 132, 7, 7.5, 2, 2, 4),
        build(5, 16.3, -3.9, 0, 210, 6, 6, 2, 1, 0),
        build(6, 22.4, 5.5, 0, 202, 7.5, 6, 2, 6, 3),
      ],
      paths: [
        line(
          1,
          [
            [-18, -9],
            [-14, -10.6],
            [-8, -10],
            [2, -9.5],
            [10, -9.3],
            [14.9, -8],
            [14.9, -6.5],
          ],
          2.53,
          1,
          1,
          55,
        ),
        line(
          2,
          [
            [-10.1, -6.9],
            [-9, -10],
          ],
          1.95,
        ),
        line(
          3,
          [
            [-14, -10.5],
            [-15.2, -8.8],
            [-15.65, -2],
            [-14.8, 1],
            [-11, 2.6],
          ],
          1.38,
          0,
          0,
          9,
          0,
        ),
        line(
          4,
          [
            [15, -8],
            [18.5, -8.5],
            [21, -7],
            [21.5, 2.3],
          ],
          1.7,
          0,
        ),
      ],
      garden: sow(7, [
        [3, -16.2, -14, 116],
        [3, -7.4, -3.6, 89],
        [1, -25, 6, 105],
        [3, 12, 1.7, 124],
        [1, 20, -7.5, 80],
        [2, 17.2, -10.3, 88],
        [2, -20, 1, 100],
        [7, 10, -10.4],
        [6, -11, -10.9],
        [8, 16, -7],
      ]),
    },
  ),
  place(
    "vetro",
    "La casa sulla scogliera",
    [29, 25, 49],
    [4.6, 13.4, -5],
    [1, 16, -5],
    cliffHouse(),
  ),
  place(
    "isola",
    "L'isola dei pirati",
    [16, 11.6, 49],
    [6.2, 4.6, -3],
    [6, 1, -2],
    isola(),
    ["corallo", "forra"],
  ),
  place(
    "riomaggiore",
    "Riomaggiore",
    [-26, 19, 114],
    [-3, 7.5, -4],
    [-3, 9, 0],
    riomaggiore(),
  ),
  place(
    "lume",
    "Scoglio del lume",
    [35, 23, -54],
    [11, 6.6, -10],
    [13, 9, -11],
    {
      stage: 2,
      seed: 78,
      type: 2,
      bed: 2,
      depth: 6,
      islands: 2,
      relief: 6,
      tide: 3,
      wind: 11,
      hour: 18.5,
      direct: 63,
      sunTurn: -35,
      amber: 33,
      season: 2,
      growth: 51,
      rockiness: 78,
      boatMode: 0,
      marks: [terrace(13, -11, 6, 3.8, 0.37, 1)],
      houses: [build(1, 13, -11, 3, 155, 5.5, 5.5, 2, 1, 0)],
    },
  ),
  place(
    "neon",
    "Tokyo · Vicoli al neon",
    [74, 68, -76],
    [0, 3.52, -0.72],
    [0, 4, 0.4],
    neonQuarter(),
  ),
];
// Links to a place that became part of another one still lead somewhere.
export const findPlace = (id) =>
  places.find((p) => p.id === id || p.formerly?.includes(id));
