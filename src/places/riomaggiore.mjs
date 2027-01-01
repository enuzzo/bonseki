// Riomaggiore seen from the sea: wild rocks, then the red house on its wall, the lane
// where the boats sleep, the belvedere over the harbour, and the station squeezed
// between two tunnels, over one great arch. Fewer houses than the real one, each
// after a real one, with its own colour. Front first, then the hill; the sea lies
// towards +z. The village is written in metres of its own, and moved as a whole.
import { frame, home } from "../streets/lot.mjs";
import { fromLine } from "../streets/railway.mjs";

// Plaster, read on photographs in an even light.
const red = 0xc24b38,
  yellow = 0xeebb64,
  orange = 0xdd8548,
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
    // The corner where the harbour narrows into the street.
    house(20.5, -18.02, 14, 5.5, 6, 5, white, SLATE, 1),
    // The row on the right opens towards the sea, and goes on inland.
    house(36.42, 8.6, -90, 6, 7, 3, straw, SLATE, 1),
    house(36.19, 3.13, -88, 4.5, 7, 4, coral, FLAT, 2),
    house(33.77, -1.56, -80, 4.5, 8, 5, cream, SLATE, 1),
    house(33.1, -6.1, -80, 4.5, 8, 4, rose, FLAT, 2),
    house(32.38, -10.6, -80, 4.5, 8, 5, sand, SLATE, 1),
    // The street: two rows that face each other, lower the farther they are.
    house(30.87, -15.76, -88, 5, 7, 4, orange, FLAT, 1),
    house(30.58, -20.42, -90, 4, 6.5, 4, lilac, SLATE, 2),
    house(30.39, -24.72, -90, 4.5, 6, 3, yellow, TILES, 1),
    house(30.19, -29.02, -90, 4, 6, 3, cream, SLATE, 1),
    house(30.1, -33.06, -90, 4, 6, 2, coral, TILES, 1),
    house(20.05, -24.14, 90, 5, 6, 3, ochre, SLATE, 1),
    house(20.43, -28.74, 90, 4, 5.5, 3, pink, FLAT, 2),
    house(20.5, -32.88, 90, 4, 5.5, 2, straw, TILES, 1),
    house(20.77, -36.94, 90, 4, 5, 2, white, SLATE, 1),
    // Where it turns away, out of sight.
    house(25.73, -41.52, 4, 5, 5, 2, yellow, SLATE, 1),
    // Behind the red house: small ones on each other's shoulders, over the tunnel.
    house(3.84, 1.59, 70, 4.5, 5, 3, sand, SLATE, 1),
    house(5.2, -3, 68, 4, 5.5, 3, rose, FLAT, 1),
    house(6.6, -7.4, 66, 4.5, 5, 2, cream, TILES, 1),
    house(8.2, -12, 64, 4.5, 5.5, 3, yellow, SLATE, 1),
    house(10.2, -16.47, 62, 4, 5, 2, coral, FLAT, 2),
    house(12.8, -20.74, 62, 4.5, 5.5, 3, straw, SLATE, 1),
    house(13.2, -25.66, 74, 4, 5, 2, lilac, TILES, 1),
    house(13.6, -30.4, 80, 4.5, 5, 3, sand, SLATE, 1),
    house(14.2, -35.6, 80, 4, 5, 2, rose, SLATE, 1),
    house(-2.2, -2.4, 50, 4.5, 5, 2, straw, TILES, 1),
    house(-0.6, -8.2, 56, 4, 5, 3, brown, FLAT, 2),
    house(1, -13.2, 58, 4.5, 5, 3, white, SLATE, 1),
    house(3.6, -18.2, 58, 4, 5, 3, ochre, SLATE, 1),
    house(5.8, -23.4, 64, 4.5, 5, 3, pink, TILES, 1),
    house(6.4, -29.4, 70, 4, 4.5, 3, cream, SLATE, 1),
    house(7.2, -36, 60, 4.5, 5, 3, yellow, SLATE, 1),
    // The white house among its pines.
    house(-8.4, -13.4, 24, 6, 6, 2, white, FLAT, 1),
    // The large one over the other side, and small ones up the slope.
    house(40.2, -19, -60, 9, 6.5, 4, ochre, SLATE, 1),
    house(37.41, -25.94, -74, 4, 5, 3, white, TILES, 1),
    house(36.39, -30.46, -80, 4.5, 5, 3, rose, SLATE, 1),
    house(36.6, -36.4, -74, 4, 5, 2, straw, SLATE, 1),
    house(43.6, -27.4, -40, 4.5, 5, 2, lilac, SLATE, 1),
    house(44.6, -35.4, -30, 4, 5, 1, cream, TILES, 1),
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
    // Three metres of drop: nobody would be let live here without a rail.
    walls: [wall(-1, 0, 1), wall(-1.5, 0, 1), wall(2), null],
  },
  // In front of the yellow and the orange one: cellars under the steps.
  {
    at: [
      [16.8, 7.6, 0.72],
      [20.5, 7.6, -9.6],
      [17, 7.6, -10.8],
      [13.4, 7.6, -0.7],
    ],
    walls: [
      wall(
        2.5,
        0,
        1,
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
  // It goes on to the door of the white one, down to the paving.
  {
    at: [
      [20.5, 7.5, -9.6],
      [22.9, 7.1, -15.2],
      [17.6, 7.5, -15.2],
      [16.6, 7.6, -10.8],
    ],
    walls: [wall(4, 0, 1), wall(4), null, null],
  },
  // The lane of the boats.
  {
    at: [
      [17, 3.6, 0.6],
      [30, 3.7, 0.6],
      [28.4, 6.5, -13.6],
      [20.4, 6.5, -13.6],
    ],
    walls: [null, null, null, null],
    tile: 0.5,
    rough: 2,
  },
  // The street that goes on into the village, over the covered stream.
  ...[
    [20.9, 28.4, 6.5, -13.5],
    [23, 27.7, 7, -17],
    [23, 27.4, 9.8, -32],
    [23.4, 27.2, 12, -38],
    // Level with the door of the house that closes it.
    [23.2, 27.9, 12.4, -39.2],
  ].flatMap(([a, b, y, z], i, all) => {
    if (!i) return [];
    const [c, d, h, w] = all[i - 1];
    return [
      {
        at: [
          [c, h, w],
          [d, h, w],
          [b, y, z],
          [a, y, z],
        ],
        walls: [null, null, null, null],
        tile: 0.46,
        rough: 2,
      },
    ];
  }),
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
  // The lanes that the houses on the slopes live on, all in steps: from the
  // terrace of the red house between the two rows, and up to the white one.
  {
    width: 1.3,
    lit: 0,
    stone: 1,
    points: [
      [1.9, 8, 6.6],
      [0.5, 12.2, 1.2],
      [1.5, 13.4, -2.8],
      [3.1, 13.9, -7.8],
      [4.6, 14.2, -12.6],
      [6.9, 14.6, -17.3],
      [9.3, 15.6, -22],
      [9.8, 16.6, -27.5],
      [10.4, 18.8, -33],
    ],
  },
  {
    width: 1.2,
    lit: 0,
    stone: 1,
    points: [
      [-0.6, 12.2, 1.4],
      [-4.8, 16.4, 1.8],
      [-5.8, 21.6, -4.4],
      [-6.6, 26, -9.6],
    ],
  },
  // Behind the large ochre house, to the last two.
  {
    width: 1.2,
    lit: 0,
    stone: 1,
    points: [
      [41.2, 18.4, -24],
      [40.3, 19.4, -30],
      [40.9, 21, -36],
    ],
  },
];
// A boat ashore stands on two cradles, or upside down on low trestles; one that
// floats sits a little way into the water.
const DRAUGHT = -0.24;
const ashore = (boat, x, z, turn) => {
  const over = boat.startsWith("boat_over");
  return [
    [boat, x, z, turn, over ? 0.44 : 0.28],
    [over ? "chocks_b" : "chocks_a", x, z, turn],
  ];
};
const things = [
  // Lanterns the houses have not hung themselves: around the red one, over the
  // slipway, on the belvedere.
  ["lantern_a", 12.22, 6.72, 70, 2.7],
  ["lantern_a", 14.2, 1.2, 70, 2.7],
  ["lantern_a", 7.55, 5.86, -20, 2.7],
  ["lantern_a", 15.05, 5.55, 70, 3.7],
  ["lantern_a", 34.6, 11.62, 0, 2.5],
  // Two floodlights under the coping of the terrace, over the rocks and the slip.
  ["wall_lamp_a", 6.96, 8.36, -20, -0.7, 1.3],
  ["wall_lamp_a", 10.53, 9.65, -20, -0.7, 1.3],
  // Boats in the lane, side by side, and on the slipway: no two alike.
  ...ashore("boat_blue_a", 23.6, -2, 80),
  ...ashore("boat_cover_b", 24, -4.3, 84),
  ...ashore("boat_blue_b", 24.3, -6.5, 77),
  ...ashore("boat_over_a", 24.6, -8.7, 82),
  ...ashore("boat_white_a", 25, -10.9, 81),
  ...ashore("boat_cover_a", 19.1, 3.4, 12),
  ...ashore("boat_white_a", 21.2, 4.2, 7),
  ...ashore("boat_blue_c", 17.6, 7, 14),
  ...ashore("boat_red_a", 28.4, -7, 4),
  ["tender_a", 28.2, -2.7, 10],
  ["kayak_heap", 28.5, 3, 90],
  // The street: a boat that found no other place, tables, pots at the doors.
  ...ashore("boat_over_b", 24.6, -14.6, 84),
  ["trattoria_parasol_a", 24.3, -19.3, 80, 0, 0.8],
  ["trattoria_table_c", 24.4, -20.6, 75],
  ["trattoria_parasol_a", 24.2, -23.5, 95, 0, 0.8],
  ["trattoria_table_c", 24.3, -24.8, 100],
  ["pots_wall_b", 27, -18, -90],
  // Where it ends, a door among flowers.
  ["oleander_a", 24, -38.3, 40, 0, 0.8],
  ["lemon_tree_a", 27.2, -38.2, 0, 0, 0.55],
  ["pots_wall_a", 26.9, -36.6, -90],
  ["pots_wall_b", 23.6, -34.6, 90],
  // What fishermen leave about: nets to mend, paint for the upturned boat.
  ["net_heap_a", 21.2, -0.6, 40],
  ["crates_a", 22.3, 1.1, 10],
  ["rope_coil", 19.7, -0.4, 0],
  ["net_heap_b", 29.3, -0.4, 120],
  ["crates_a", 29, 1.5, 80],
  ["crates_b", 26.9, -9.3, 60],
  ["crates_b", 27, -13.4, -20],
  ["barrels", 20.5, -4.6, 72],
  ["boards", 21.6, -7, -10],
  ["floats_b", 26.5, 1.2, 30],
  ["floats_a", 25.4, 3.9, 80],
  ["hand_winch", 18.4, -1, 100],
  ["quay_oars_a", 19.2, -3.4, 70],
  ["quay_oars_b", 26.6, -4.4, 82],
  ["skids_a", 20.2, 8.6, 12],
  ["skids_b", 16.9, 10, 14],
  ["iron_bollard", 24.4, 5.8, 0],
  ["iron_bollard", 29, 5.8, 0],
  ["iron_bollard", 29.4, 12.6, 0],
  // At their moorings: wooden ones near the quay, rubber boats in a row.
  ["boat_blue_c", 25.6, 14.5, 25, DRAUGHT],
  ["boat_white_a", 22.6, 21, -50, DRAUGHT],
  ["tender_a", 3.4, 29.6, 72, -0.05, 1.25, 3],
  ["tender_b", 7.6, 32.4, 80, -0.05, 1.15],
  ["tender_a", 12, 29.6, 66, -0.05, 1.3],
  ["tender_b", 17.6, 30.6, 78, -0.05, 1.15, 1],
  ["tender_a", 24, 28.6, 70, -0.05, 1.2, 3],
  ["tender_b", 28.6, 31.4, 84, -0.05, 1.1],
  ["floats_a", 27.6, 21, 0],
  ["floats_a", 9, 36.5, 40],
  ["floats_b", 20, 27, 110],
  ["floats_a", 21.4, 33, 200],
  ["floats_a", 2, 33, 70],
  // Agaves behind the brick parapet.
  ["agave_attenuata", 32.2, 13.9, 0, 0, 1.2],
  ["agave_attenuata", 33.4, 16.6, 120, 0, 1.4],
  ["pots_wall_a", 39.4, 12.7, 0],
  ["olive_pot_a", 33.1, 12.5, 30],
  ["oleander_a", 38.9, 14.2, 200, 0, 0.9],
  // Oleanders in tubs, along the houses of the lane.
  ["oleander_a", 23.4, -17.4, 70, 0, 0.85],
  ["oleander_a", 27.3, -25.2, 160, 0, 0.9],
  // The bar over the harbour.
  // Two strings of bulbs from pole to pole, the tables under them, and a parasol
  // for whoever comes at noon.
  ["festoon_a", 36.5, 14.9, 0],
  ["festoon_pole_a", 33.5, 14.9, 0],
  ["festoon_pole_a", 39.5, 14.9, 180],
  ["festoon_a", 36.8, 18.5, 2],
  ["festoon_pole_a", 33.8, 18.6, 0],
  ["festoon_pole_a", 39.8, 18.4, 180],
  ["trattoria_table_b", 35.3, 16.7, 20],
  ["trattoria_table_a", 38, 16.6, -65],
  ["trattoria_parasol_a", 36.1, 20.3, 12],
  ["trattoria_table_a", 37.6, 20.3, 100],
  ["trattoria_parasol_b", 35.4, 12.5, 0],
  ["olive_pot_a", 39.6, 21.6, 200, 0, 0.9],
];
// What people leave at their doors, by house: [house, thing, metres along its front
// from the middle, metres out of the wall, lift, turn]. On a lane that climbs, what
// is long goes a little into the ground at its upper end, as if it had been wedged.
const doorsteps = [
  // The terrace of the red one, level and in the sun: a bicycle, the fruit
  // seller and a chair to wait for customers.
  [0, "bicycle", -2.9, 0.32],
  [0, "lemon_crates", 3.1, 0.38],
  [0, "greens_crates", 3.2, 1.1, 0, 4],
  [0, "straw_chair_b", 2.15, 1, 0, -28],
  [1, "door_mat_shoes", -1.1, 0.75, 0, 8],
  // A bench before the orange one, where the same cat sleeps every day.
  [2, "door_bench", -1.75, 0.3],
  [2, "cat_asleep", -1.72, 0.34, 0.45, 25],
  [2, "hand_cart", 0.1, 1.5, 0, 6],
  [3, "cat_loaf", -0.3, 1.2, 0, 50],
  [4, "meter_boxes", -0.55, 0.01, 1.5],
  // Up the street, one thing at a door, where the front leaves room for it.
  [7, "wine_crates", 1.56, 0.3, -0.05],
  [10, "straw_chair_a", 1.45, 0.4, -0.03, 15],
  [11, "cat_sitting", 1.4, 0.7, 0, 30],
  [12, "wine_crates", 1.56, 0.3, -0.05],
  [13, "harvest_basket", -1.25, 0.32, -0.03],
  [13, "letter_boxes", 1.42, 0.01, 1.5],
  [14, "house_shrine", 0.4, 0.01, 2],
  [16, "broom_bucket", -1.45, 0.3],
  [16, "letter_boxes", 1.55, 0.01, 1.5],
  [17, "straw_chair_a", -1.3, 0.4, -0.04, -15],
];
const atDoors = (list) =>
  doorsteps.map(([k, name, along, out, lift = 0, turn = 0]) => {
    const h = list[k],
      [x, z] = frame(h).world(along, h.d / 2 + out),
      round = (n) => Math.round(100 * n) / 100;
    return [name, round(x), round(z), h.angle + turn, lift];
  });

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
  ...ashore("boat_red_a", 1.1, -1.1, 8),
  ...ashore("boat_over_a", 4.1, -1.3, -10),
  ["boat_blue_a", 5.6, 12, 30, DRAUGHT],
  ["boat_cover_b", -0.4, 9.5, 64, DRAUGHT],
  ["tender_b", -3.6, 14, 110, -0.05, 1.15],
  ["tender_a", 8.4, 17.5, 20, -0.05, 1.15, 1],
  ["floats_a", 3.4, 16, 20],
  ["floats_b", -6, 19, 60],
  ["net_heap_a", 2.6, 0.6, 40],
  ["crates_a", 3.3, 0.4, 10],
  ["quay_oars_a", 2.7, -2.6, 80],
  // Whoever comes back after dark finds a lamp on.
  ["platform_lamp", 2.5, -3.4, TURN, 0, 0.75],
  // Shade and colour around the station.
  ["stone_pine_a", 10.4, -14.2, 40],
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
  // Rough country, with a few vineyards that somebody still keeps.
  fields: { from: 13, tall: 1.9, share: 0.24 },
  // The tongue of blocks that shelters the harbour.
  breakwater: {
    at: [
      [moved(37), 27],
      [moved(43.5), 33.5],
      [moved(40.5), 38.6],
      [moved(31), 39.8],
      [moved(18), 39.2],
    ],
    top: 1.5,
    half: 1.5,
  },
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
  // At dusk the lanes light up under a sky that stays blue for hours.
  twilight: 100,
  // The wind drops with the sun: still water holds the lamps.
  other: { litRooms: 100, lanterns: 100, cloud: 0, wind: 3, tide: 0 },
  // Silver in front of the cut, violet over the seagrass, bream near the rocks.
  schools: [
    ["sardine", 110, -37, 40, 13, 2.6, -3.9],
    ["mackerel", 34, 36, 40.5, 13, 2.6, -4.6],
    ["bream", 16, 31, 35, 6, 2.6, -6.2],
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
    ...atDoors(houses().map((h) => ({ ...h, x: moved(h.x) }))),
    ...cove,
    // The pines beside the last house, as on the real hill.
    ["stone_pine_a", moved(-12.5), -22, 15, 0, 1.05],
    ["stone_pine_b", moved(-19), -27, 200],
    ["stone_pine_c", moved(-14.6), -17.4, 130],
    ["stone_pine_b", moved(74), -18, 80, 0, 0.9],
    // And against the sky, where both hills end.
    ["stone_pine_a", -33.5, -41, 250],
    ["stone_pine_c", -28, -42.5, 60],
    ["stone_pine_b", 22.5, -42, 20],
  ],
  slipway: {
    top: [moved(20.1), 3.6, 0.8],
    toe: [moved(16.9), -1.4, 20],
    width: 6,
  },
  railway: line,
});
