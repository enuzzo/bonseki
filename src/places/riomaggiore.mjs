// Riomaggiore seen from the sea: wild rocks, then the red house on its wall, the lane
// where the boats sleep, the belvedere over the harbour, and the station squeezed
// between two tunnels, over one great arch. Fewer houses than the real one, each
// after a real one, with its own colour. Front first, then the hill; the sea lies
// towards +z. The village is written in metres of its own, and moved as a whole.
import { home } from "../streets/lot.mjs";
import { fromLine } from "../streets/railway.mjs";

// Plaster, read on photographs in an even light.
const red = 0xc74632,
  yellow = 0xeebb64,
  orange = 0xe8843a,
  coral = 0xe0745a,
  pink = 0xe48f80,
  rose = 0xe6ab9c,
  lilac = 0xd6a6b2,
  cream = 0xefd3a4,
  straw = 0xeec27e,
  ochre = 0xe8a954,
  olive = 0xcdb98a,
  sand = 0xe2c6a0,
  white = 0xf4ede0,
  brown = 0xc2633a;
const SLATE = 2,
  FLAT = 1,
  TILES = 3;
let id = 0;
const house = (x, z, angle, w, d, floors, paint, roof, trim = 1, variant) =>
  home({
    id: ++id,
    x,
    z,
    style: 7,
    angle,
    w,
    d,
    floors,
    variant: variant ?? 1 + ((id * 37) % 97),
    paint,
    roof,
    trim,
  });
const houses = () => {
  id = 0;
  return [
    // The front on the harbour, from the sea inwards.
    house(10, 2.5, 70, 8, 7, 4, red, FLAT, 4),
    house(12.1, -3.3, 70, 4, 7, 4, yellow, FLAT, 1),
    house(13.7, -7.8, 70, 5.5, 7, 4, orange, FLAT, 1),
    house(15.5, -12.8, 70, 5, 7, 4, pink, FLAT, 3),
    // Across the end of the lane.
    house(25, -17.8, 0, 7, 7, 5, white, SLATE, 1),
    house(18, -20.4, 20, 5, 6, 5, olive, SLATE, 1),
    // The row on the right, going out to sea.
    house(33.8, -10.8, -90, 5, 8, 5, sand, SLATE, 1),
    house(33.8, -6, -90, 4.5, 8, 5, rose, FLAT, 2),
    house(33.8, -1.5, -90, 4.5, 8, 5, cream, SLATE, 1),
    house(36.3, 3, -90, 4.5, 7, 4, coral, FLAT, 2),
    house(36.4, 8.3, -90, 6, 7, 3, straw, SLATE, 1),
    // The hill behind the red house, over the tunnel.
    house(3.4, 0, 70, 5, 6, 3, sand, SLATE, 1),
    house(4.6, -6.6, 60, 6, 6.5, 4, cream, FLAT, 1),
    house(7.4, -13.6, 60, 6, 6.5, 4, rose, SLATE, 1),
    house(11, -20.5, 50, 5.5, 6.5, 4, yellow, TILES, 1),
    house(-3.6, -5, 30, 6, 7, 3, straw, SLATE, 1),
    house(-2.4, -14, 40, 6, 7, 4, brown, FLAT, 2),
    house(2, -21.5, 40, 6, 7, 4, straw, SLATE, 1),
    house(6.5, -29, 35, 6, 7, 4, lilac, FLAT, 1),
    house(15, -29, 25, 6, 7, 4, ochre, SLATE, 1),
    house(-6.5, -25, 20, 7, 7, 3, lilac, FLAT, 1),
    house(-2.5, -34, 20, 7, 7, 3, white, FLAT, 1),
    house(10, -37, 15, 6.5, 7, 4, cream, SLATE, 1),
    // The other side.
    house(33, -19.5, -30, 6, 7, 4, orange, SLATE, 1),
    house(37, -28.5, -25, 6, 7, 4, rose, SLATE, 2),
    house(28, -29.5, -10, 5.5, 7, 4, yellow, TILES, 1),
    house(36, -37.5, -15, 6.5, 7, 3, cream, SLATE, 1),
  ];
};
const wall = (foot, top = 0, rail = 0, arches = [], deep = 4) => ({
  foot,
  top,
  rail,
  arches,
  deep,
});
const quays = [
  // Around the red house, over the rocks.
  {
    at: [
      [4.5, 8, 7.5],
      [13.1, 8, 10.6],
      [16.8, 8, 0.7],
      [8.2, 8, -2.4],
    ],
    walls: [wall(-1), wall(-1.5), wall(2), null],
  },
  // In front of the yellow and the orange one: cellars under the steps.
  {
    at: [
      [16.9, 7.6, 0.5],
      [20.5, 7.6, -9.6],
      [17, 7.6, -10.8],
      [13.4, 7.6, -0.7],
    ],
    walls: [
      wall(
        2.5,
        0,
        0,
        [
          [3.4, 0.95, 5],
          [6.1, 0.95, 5.3],
          [8.7, 0.9, 5.5],
        ],
        2.5,
      ),
      wall(4),
      null,
      null,
    ],
  },
  // The lane of the boats.
  {
    at: [
      [17, 3.6, 0.6],
      [30, 3.7, 0.6],
      [30, 6.5, -13.6],
      [20.4, 6.5, -13.6],
    ],
    walls: [null, null, null, null],
    tile: 0.9,
  },
  // The bridge over the mouth of the stream.
  {
    at: [
      [23.1, 3.65, 6.4],
      [32.4, 3.75, 6.4],
      [32.4, 3.7, 0.55],
      [23.1, 3.6, 0.55],
    ],
    walls: [wall(-3, 0, 1, [[3.9, 2.3, 0.7]], 8), null, null, wall(-3)],
    tile: 0.9,
  },
  // Where people lie in the sun beside the water.
  {
    at: [
      [30.2, 1.2, 20],
      [33.6, 1.2, 20],
      [32.3, 1.2, 10.4],
      [28.6, 1.2, 10.4],
    ],
    walls: [wall(-3), null, null, wall(-3)],
    tile: 0.8,
    rough: 1,
  },
  // The belvedere.
  {
    at: [
      [34.2, 9.6, 21.5],
      [40.4, 9.6, 22.7],
      [40.4, 9.6, 11.4],
      [31.2, 9.6, 11.4],
    ],
    walls: [wall(-1, 2, 1), wall(-1, 2, 1), null, wall(0, 2, 1)],
  },
];
const stairs = [
  // Up to the belvedere, along the doors of the last houses.
  {
    width: 1.5,
    lit: 0,
    stone: 1,
    points: [
      [31.9, 9.6, 13.2],
      [31.9, 3.75, 2],
    ],
  },
  // Down to the water.
  {
    width: 1.3,
    lit: 0,
    stone: 1,
    points: [
      [30, 3.72, 5.8],
      [30, 1.2, 11.4],
    ],
  },
  // From the terrace of the red house to the rocks.
  {
    width: 1.2,
    lit: 0,
    stone: 1,
    points: [
      [4.2, 8, 8.2],
      [0.2, 5.6, 9.6],
      [1.8, 3.2, 14],
    ],
  },
];
const things = [
  // Boats in the lane, side by side, and on the slipway.
  ["gozzo_blue", 23.6, -2, 80],
  ["gozzo_canvas", 24, -4.4, 84],
  ["gozzo_blue", 24.3, -6.6, 78],
  ["gozzo_over", 24.6, -8.7, 82],
  ["gozzo_blue", 25, -10.8, 80],
  ["gozzo_canvas", 19.6, 3.4, 20],
  ["gozzo_blue", 17.6, 6.6, 14],
  ["dinghy", 28.2, -3, 10],
  ["gozzo_blue", 28.4, -7, 4],
  ["kayaks", 28.5, 3, 90],
  ["fishing_nets", 21.2, -0.6, 40],
  ["fish_crates", 22.2, 1, 10],
  // At their moorings: wooden ones near the quay, rubber boats in a row.
  ["gozzo_long", 25.6, 14.5, 25, -0.42],
  ["gozzo_short", 22.6, 21, -50, -0.42],
  ["dinghy", 9, 31, 72, 0, 1.25, 3],
  ["dinghy", 13.4, 33.2, 80, 0, 1.15, 1],
  ["dinghy", 17.6, 31, 66, 0, 1.3, 3],
  ["dinghy", 22, 33.4, 78, 0, 1.15, 1],
  ["dinghy", 26.4, 31.2, 70, 0, 1.2, 3],
  ["dinghy", 29.2, 35, 84, 0, 1.1, 2],
  ["buoys", 27.6, 21, 0],
  ["buoys", 11, 36.5, 40],
  ["buoys", 20, 27, 110],
  ["buoys", 24.6, 37.4, 200],
  ["buoys", 2, 33, 70],
  ["winch", 18.4, -1, 100],
  ["oars", 19.2, -3.4, 70],
  ["rollers", 21.6, 2.6, 15],
  ["bollard", 24.4, 5.8, 0],
  ["bollard", 29, 5.8, 0],
  ["bollard", 29.4, 12.6, 0],
  ["fishing_nets", 29.3, -0.4, 120],
  ["fish_crates", 28.9, 1.6, 80],
  // Agaves behind the brick parapet.
  ["agave_attenuata", 32.2, 13.9, 0, 0, 1.2],
  ["agave_attenuata", 33.4, 16.6, 120, 0, 1.4],
  ["terracotta_pots_a", 39.6, 12.6, 0],
  ["terracotta_pots_a", 37.8, 12.4, 40],
  // The bar over the harbour.
  ["umbrella", 35, 15.4, 0],
  ["umbrella", 38, 16.4, 20],
  ["umbrella", 36.4, 19.4, 40],
  ["cafe_table", 35.1, 16.3, 30],
  ["cafe_table", 37.9, 17.3, 80],
  ["cafe_table", 36.3, 20.2, 10],
];

// Where the middle of the village stands on the plate: it leaves room on the right.
const SHIFT = -30;
const moved = (x) => Math.round(100 * (x + SHIFT)) / 100;

// The line over the cove: a few metres in the open, a tunnel at each end.
const LONG = 30,
  TURN = -22;
const line = (() => {
  const a = (-TURN * Math.PI) / 180,
    u = 46 + SHIFT + (Math.cos(a) * LONG) / 2,
    v = -12.5 + (Math.sin(a) * LONG) / 2;
  return {
    y: 9,
    size: 0.64,
    turn: TURN,
    from: u - LONG / 2,
    to: u + LONG / 2,
    front: v + 3.2,
    back: v - 7,
    foot: -3.5,
    tracks: [v],
    arches: [[u + 2.5, 6.4, 1.9, 5.7]],
    bore: [6, 5],
    through: 1,
    bend: [18, 9],
  };
})();
const centre = (line.from + line.to) / 2;
// A point beside the line, from its middle and from its track, towards the sea.
const beside = (u, v) =>
  fromLine(line, centre + u, line.tracks[0] + v).map(
    (n) => Math.round(100 * n) / 100,
  );

// The station is a pink house no bigger than the others, behind the platform; a
// turret of stone stands beside the arch, with a yellow hut on top.
const station = () => {
  const [x, z] = beside(1.5, -10.6),
    [a, b] = beside(-8.6, 5.4);
  return [
    house(x, z, TURN, 8.5, 5.5, 2, pink, TILES, 3),
    house(a, b, TURN, 3.4, 3.2, 1, yellow, TILES, 1),
  ];
};
const patch = (corners, y) =>
  corners.map(([u, v]) => {
    const [x, z] = beside(u, v);
    return [x, y, z];
  });
const turret = {
  at: patch(
    [
      [-11, 8.6],
      [-6.2, 8.6],
      [-6.2, 3.1],
      [-11, 3.1],
    ],
    9.3,
  ),
  walls: [
    wall(-4, 1, 0, [[2.4, 0.95, 4.6]], 2.5),
    wall(-4, 1),
    null,
    wall(-4, 1),
  ],
};
// Under the arch: what the fishermen keep out of the sun.
const cove = [
  ["gozzo_blue", 1.1, -1.1, 8],
  ["gozzo_over", 4.1, -1.3, -10],
  ["gozzo_short", 5.6, 12, 30, -0.42],
  ["gozzo_blue", -0.4, 9.5, 64, -0.42],
  ["dinghy", -3.6, 14, 110, 0, 1.15, 3],
  ["dinghy", 8.4, 17.5, 20, 0, 1.15, 1],
  ["buoys", 3.4, 16, 20],
  ["buoys", -6, 19, 60],
  ["fishing_nets", 2.6, 0.6, 40],
  ["fish_crates", 6.3, -0.6, 10],
  ["oars", 2.7, -2.6, 80],
  // Shade and colour around the station.
  ["umbrella_pine_a", 10.4, -14.2, 40],
  ["bright_tree_a", -4.6, -11.6, 10, 0, 0.95],
  ["lemon_tree_a", 7.2, -8.6, 0, 0, 0.9],
  ["lemon_tree_a", -4.3, -8.4, 70, 0, 0.8],
  ["broom_a", 8.8, -8.7, 20, 0, 0.9],
  ["bougainvillea_a", 1.5, -13.7, TURN + 180, 0, 1],
].map(([name, u, v, ...rest]) => [name, ...beside(u, v), ...rest]);

export const riomaggiore = () => ({
  type: 2,
  stage: 5,
  film: 2,
  bed: 2,
  width: 124,
  length: 96,
  landform: 7,
  offset: SHIFT,
  islands: 1,
  seed: 21,
  depth: 11,
  // The vineyards on the hill.
  fields: { from: 13, tall: 1.9 },
  relief: 12,
  rock: 3,
  growth: 92,
  density: 40,
  treeKind: 5,
  wind: 7,
  tide: 2,
  boatMode: 0,
  hour: 15.6,
  sunTurn: 155,
  season: 2,
  cloud: 6,
  clarity: 92,
  litRooms: 20,
  // Silver in front of the cut, violet over the seagrass, bream near the rocks.
  schools: [
    ["sardine", 110, -28, 40, 19, 2.6, -3.9],
    ["mackerel", 34, 28, 40, 23, 2, -4.6],
    ["bream", 16, -2, 40, 14, 2.4, -6.6],
    ["damsel", 50, 42, 38.5, 9, 3.4, -6.4],
  ],
  houses: [...houses().map((h) => ({ ...h, x: moved(h.x) })), ...station()],
  quays: [
    ...quays.map((q) => ({
      ...q,
      at: q.at.map(([x, y, z]) => [moved(x), y, z]),
    })),
    turret,
  ],
  stairs: stairs.map((f) => ({
    ...f,
    points: f.points.map(([x, y, z]) => [moved(x), y, z]),
  })),
  things: [
    ...things.map(([name, x, ...rest]) => [name, moved(x), ...rest]),
    ...cove,
    // The pines beside the last house, as on the real hill.
    ["umbrella_pine_a", moved(-12.5), -22, 15, 0, 1.05],
    ["umbrella_pine_b", moved(-19), -27, 200],
    ["umbrella_pine_b", moved(74), -18, 80, 0, 0.9],
  ],
  slipway: {
    top: [moved(20.1), 3.6, 0.8],
    toe: [moved(16.9), -1.4, 20],
    width: 6,
  },
  railway: line,
});
