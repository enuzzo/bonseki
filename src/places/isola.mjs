// The pirates' island: a bay after Chatham Bay on Isla del Coco, Costa Rica. A small
// ship lies careened on the sand, and behind a curtain of water the sea has dug the
// cave where the crew lives. The study is in the payload, traguardi/isola-dei-pirati.
export const isola = () => ({
  width: 76.8,
  length: 60.8,
  pitch: 0.4,
  type: 0,
  bed: 0,
  stage: 2,
  landform: 8,
  islands: 1,
  seed: 10,
  depth: 7,
  relief: 12,
  caves: [[19, 9.6, 24, 12, 17, 9.5]],
  treeKind: 0,
  cascades: [
    [-4, -16.5, 0, 1.05, 16.3, 0.85, 0.2],
    // Over the brow of the cave: one sees the lanterns through it.
    [17.6, 9.2, -24, 2.6, 11, 0, 0.42],
  ],
  springs: [[-4, -13.4, 160]],
  glades: [
    [-4, -15, 3.2],
    [-2, -6, 7],
    [18, 13, 4],
  ],
  growth: 90,
  density: 80,
  tide: 2,
  wind: 4,
  boatMode: 0,
  hour: 9.6,
  sunTurn: 74,
  sunLift: 8,
  direct: 64,
  cloud: 11,
  clarity: 82,
  season: 2,
  strand: 60,
  spume: 80,
  rockiness: 60,
  rock: 4,
  // [face, x, z, turn, scale, sunk]
  faces: [
    // The left spur, from the sea to the beach.
    [5, -33.5, 12.6, 0, 0.62, 1.2],
    [0, -29.6, 9.5, 4, 0.85, 0.5],
    [1, -30.8, 2.5, 0, 0.9, 0.5],
    [2, -28.4, -5.5, 2, 0.95, 0.5],
    // The wall behind the ship.
    [0, -22.5, -12.4, -3, 0.95, 0.6],
    [1, -14, -12.9, 2, 0.95, 0.6],
    // The recess of the fall: one dark face from side to side.
    [2, -9.6, -14.2, 0, 0.8, 0.5],
    [1, -4, -16.5, 0, 1.25, 0.5],
    [2, 4.5, -11.3, 0, 0.6, 0.6],
    [0, 2.4, -13.2, 0, 0.9, 0.4],
    [2, 9, -11, 2, 0.9, 0.5],
    // The headland: its side on the beach, then what stands beside the cave.
    [1, 15.4, -3.5, 0, 0.9, 0.5],
    [0, 15, 4, 2, 0.85, 0.5],
    [2, 12.9, 8.6, 0, 0.6, 0.7],
    [1, 29.5, 10.9, 0, 0.85, 0.5],
    [6, 35.5, 10.6, 0, 0.6, 0.8],
  ],
  things: [["ship", -14, 0.5, 187, 1.2, 1, 0, 0.08, -0.72]],
});
