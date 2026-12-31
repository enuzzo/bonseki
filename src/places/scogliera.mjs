// The house over the sea: glass, thin slabs and a pool that hangs from the rock
// (coast-house.mjs), on the granite of Partington Point, Big Sur. Real rock, laid
// face by face; the study is in the payload, rocce/casa-sulla-scogliera.
import { frame, home } from "../streets/lot.mjs";

const villa = home({
  id: 1,
  x: -0.6,
  z: -6.3,
  style: 6,
  angle: 78,
  w: 14,
  d: 14,
  floors: 3,
  variant: 4,
});
// Down the gully beside the pool to a landing over the water, in metres from
// the middle of the house and from its floor.
const FLOOR = 15.02;
const descent = [
  [-7.5, -0.85, -2.6],
  [-9.9, -0.85, -2.6],
  [-9.9, -2.55, 1.5],
  [-13.7, -4.08, 1.5],
  [-13.7, -4.08, 3.1],
  [-8.7, -6.29, 3.1],
  [-8.7, -6.29, 4.7],
  [-14, -8.67, 4.7],
  [-14, -8.67, 6.3],
  [-8.9, -10.88, 6.3],
  [-8.9, -10.88, 7.9],
  [-13.2, -12.75, 7.9],
].map(([x, y, z]) => {
  const [a, b] = frame(villa).world(x, z);
  return [a, FLOOR + y, b].map((v) => Math.round(100 * v) / 100);
});

export const cliffHouse = () => ({
  type: 2,
  stage: 2,
  bed: 2,
  landform: 6,
  islands: 1,
  seed: 10,
  depth: 9,
  relief: 12,
  rock: 2,
  faces: [
    [1, 2, 16, -8, 2.3, 0.4],
    [1, 6, 20, 80, 1.6, 0.5],
    [1, -4, 13, 100, 1.7, 0.5],
    [1, 7.5, -1, 55, 1.9, 0.45],
    [1, 9, -9, -35, 1.6, 0.5],
    [1, 0, -5, 40, 1.15, -0.5],
    [0, 1, -13, 70, 1.8, -0.5],
    [1, 2, -1, 115, 1.3, 0.6],
    [1, 5, -17, 25, 1.7, 0.4],
    [1, 0, -25, -50, 1.6, 0.5],
    [1, -9, 23, 20, 1.6, 0.4],
    [1, 8, 9, 20, 1.3, 0.5],
    [1, 11, 13, 80, 1.3, 0.5],
    [1, 2.5, -3, 0, 1, -0.5],
    [1, 12, -10, 75, 1.2, 0.5],
    [1, 6, -28, 60, 1.4, 0.5],
    [1, 2, 29, -30, 1.6, 0.4],
    [1, -9, 11, 60, 1.2, 0.7],
    [0, 11, 14, 10, 2, 0.3],
    [0, 14, -3, 150, 1.8, 0.3],
    [0, 9, -21, 40, 1.7, 0.3],
    [1, 7.2, 12, 35, 1.35, 0.4],
    [1, 6.5, 27, 100, 1.5, 0.4],
    // The gully, under the stair.
    [1, 0.6, 4.6, 130, 1.25, 0.3],
    [1, 4.4, 7.4, -20, 1.3, 0.3],
  ],
  treeKind: 5,
  treeSize: 150,
  growth: 78,
  density: 40,
  // Enough for white water on the rocks.
  wind: 13,
  tide: 2,
  // No boat moors under a cliff on the open ocean.
  boatMode: 0,
  // A low sun over the ocean, to the right of the opening view: it rakes the
  // rock and leaves the shade of every block cold.
  hour: 17.1,
  sunTurn: -135,
  season: 2,
  cloud: 8,
  clarity: 88,
  litRooms: 95,
  houses: [{ ...villa }],
  stairs: [{ width: 1.45, foot: 3, points: descent }],
});
