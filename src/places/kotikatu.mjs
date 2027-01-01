// A side street in a Finnish suburb, late on a winter afternoon: three wooden
// houses, one sodium lamp, a week of snow pushed aside by the plough, and more
// of it falling. The lamp is the stage; everything else is left to the dark.
// Thirty metres by forty are enough: the lane comes out of the night on one
// side of the plate and goes back into it on the other.
import { home, frame } from "../streets/lot.mjs";
import { doorstep } from "../buildings/talo.mjs";
import { curve } from "../weather/snowpack.mjs";
const { PI, atan2, cos, hypot, sin } = Math;

const width = 30,
  length = 40;
const lane = {
  at: [
    [5.4, 21],
    [3.7, 12],
    [1.7, 4],
    [0.3, -4],
    [-0.1, -12],
    [1.4, -21],
  ],
  width: 4.3,
  ridge: 0.52,
};
const houses = [
  // The green one in the light of the lamp, a red and a yellow one behind.
  [1, -9.9, -0.6, 88, 0x2f4a3a, 0, 3],
  [2, 10.3, -9.2, 271, 0x8a3526, 1, 5],
  [3, -9.7, -13.9, 95, 0xc4923c, 2, 8],
].map(([id, x, z, angle, paint, finish, variant]) =>
  home({
    id,
    x,
    z,
    style: 8,
    w: 8,
    d: 7.5,
    floors: 1,
    angle,
    paint,
    finish,
    variant,
  }),
);
const line = curve(lane.at);
// A point beside the lane: metres along it and out from its middle, with the
// direction of the lane there. Left of who walks away from us is negative.
export function beside(far, out) {
  let i = 1;
  while (i < line.length - 1 && line[i][2] < far) i++;
  const [a, b] = [line[i - 1], line[i]],
    t = (far - a[2]) / (b[2] - a[2]),
    l = hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l;
  return [
    a[0] + (b[0] - a[0]) * t - uz * out,
    a[1] + (b[1] - a[1]) * t + ux * out,
    ux,
    uz,
  ];
}
const turned = (v) => ((v % 360) + 360) % 360,
  degrees = (v) => turned((v * 180) / PI);
// A fence follows the lane in lengths of 2.4 metres; 0 leaves a gap.
function fence(kinds, from, out, step = 2.42) {
  return kinds.flatMap((kind, i) => {
    if (!kind) return [];
    const [x, z] = beside(from + i * step, out),
      [u, v] = beside(from + (i + 1) * step, out);
    return [[kind, (x + u) / 2, (z + v) / 2, degrees(atan2(z - v, u - x))]];
  });
}
const doors = houses.map((h) => frame(h).world(...doorstep(h)));
// From each door to the lane, along the shortest way a shovel would take.
const paths = houses.map((h, i) => {
  const [x, z] = doors[i],
    [u, v] = frame(h).world(doorstep(h)[0], doorstep(h)[1] + 4.2);
  return {
    at: [
      frame(h).world(doorstep(h)[0], doorstep(h)[1] - 0.5),
      [x, z],
      [(x + u) / 2, (z + v) / 2 + 0.1],
      [u, v],
    ],
    width: 0.95,
  };
});

export function kotikatu() {
  return {
    seed: 61,
    width,
    length,
    type: 3,
    bed: 3,
    depth: 3,
    landform: 3,
    marks: [-10, 0, 10].flatMap((x) =>
      [-20, -10, 0, 10, 20].map((z) => [x, z, 12, 0, 4, 1, 0.3, 1]),
    ),
    islands: 0,
    bankRelief: 0,
    relief: 0,
    rockiness: 0,
    growth: 0,
    density: 0,
    turf: 0,
    reeds: 0,
    lilies: 0,
    fish: 0,
    reef: 0,
    boatMode: 0,
    treeKind: 3,
    tide: 0,
    wind: 2,
    season: 3,
    snow: 92,
    weather: 5,
    flakes: 70,
    hour: 19.5,
    twilight: 100,
    cloud: 30,
    litRooms: 100,
    lanterns: 100,
    // By day a low sun between two snowfalls, as at noon in January up there.
    other: {
      weather: 0,
      cloud: 14,
      litRooms: 30,
      lanterns: 0,
      direct: 62,
      sunLift: -25,
      sunTurn: 40,
    },
    film: 0,
    macro: 0,
    theme: 9,
    stage: 6,
    houses,
    snowpack: {
      deep: 0.42,
      lanes: [lane],
      paths,
      trails: [
        // Somebody fed the birds, somebody else cut the corner.
        [
          [-3.2, 4.2],
          [-4.6, 6.1],
          [-5.3, 8.6],
          [-6.2, 9.8],
        ],
        [
          [7.1, 7.4],
          [8.3, 4.6],
          [9.9, 2.4],
          [11.2, 0.4],
        ],
      ],
    },
    things: things().map(([name, x, z, turn, ...rest]) => [
      name,
      x,
      z,
      turned(turn),
      ...rest,
    ]),
  };
}

function things() {
  const pickets = ["a", "b", "a", "c", "b", "a", "c", "b"].map(
      (k) => "picket_fence_" + k,
    ),
    // Turned to look at the lane from its right side, or from its left.
    facing = (far, out, turn = 0) => {
      const [x, z, ux, uz] = beside(far, out),
        s = out > 0 ? -1 : 1;
      return [x, z, degrees(atan2(-uz * s, ux * s)) + turn];
    },
    pole = (kind, far, out, turn) => {
      const [x, z] = beside(far, out);
      return [kind, x, z, turn];
    },
    // Beside the steps of a house: across them and out from the wall, turned
    // with the house, standing on what the shovel has left.
    at = (i, name, across, out, turn = 0, lift = 0.05) => {
      const h = houses[i],
        [a, b] = doorstep(h),
        [x, z] = frame(h).world(a + across, b + out);
      return [name, x, z, h.angle + turn, lift];
    };
  return [
    ["street_lamp_a", ...facing(19.6, 2.95, 6)],
    ["street_lamp_b", ...facing(40.2, 2.9, -4)],
    ...fence(pickets, 1.4, -3.5),
    ...fence(
      [
        "picket_fence_c",
        "picket_fence_a",
        0,
        "picket_fence_b",
        "picket_fence_a",
      ],
      27,
      -3.5,
    ),
    ...fence(["board_fence_a", "board_fence_b", "board_fence_a"], 1.4, 3.7),
    ...fence(
      ["picket_fence_b", "picket_fence_c", 0, "picket_fence_a"],
      23.4,
      3.5,
    ),
    ["letter_boxes_a", ...facing(17.4, 3.1, 3)],
    pole("marker_pole_a", 8.5, 2.75, 20),
    pole("marker_pole_b", 8.2, -2.7, 200),
    pole("marker_pole_a", 25.5, -2.75, 130),
    pole("marker_pole_b", 33, 2.7, 70),
    at(0, "candle_lantern_a", -0.95, -0.2),
    at(0, "candle_lantern_a", 0.98, -0.16, 30),
    at(0, "kick_sled_a", -1.35, 0.35, 74, 0.3),
    at(0, "snow_scoop_a", 1.45, -1.35, 180, 0.2),
    at(1, "snow_shovel_a", 1.05, -1.15, 190, 0.1),
    at(1, "candle_lantern_a", -0.96, -0.15),
    at(2, "sledge_a", 1.1, 0.2, 60, 0.25),
    at(2, "candle_lantern_a", -0.96, -0.2, 50),
    ["wood_stack_a", -10.6, 3.5, 0],
    ["bird_table_a", -6.5, 10.3, 25],
    ["bench_a", 9.6, 5.9, 200],
    ["apple_tree_a", 8.6, 0.8, 40],
    ["silver_birch_a", -8.2, 8.3, 0],
    ["silver_birch_b", -12.2, 13.2, 110],
    ["silver_birch_b", 12.4, 2.6, 200],
    ["silver_birch_a", 6.9, -16.6, 250],
    ["snow_spruce_a", -5.1, -18.3, 10],
    ["snow_spruce_a", 12.6, -17.2, 120],
    ["snow_spruce_b", 10.2, -16.4, 200],
    ["snow_spruce_a", 12.5, 11.8, 220],
    ["snow_spruce_b", 9.9, 14.2, 90],
    ["snow_spruce_c", 12.9, 7.6, 0],
    ["snow_spruce_b", -13.2, 17.2, 300],
    ["lilac_bush_a", -5.3, 2.6, 30],
    ["lilac_bush_b", -4.5, 5.9, 190],
    ["lilac_bush_a", 5.6, -4.4, 120],
    ["dry_stalks_a", -3.9, 1.1, 0],
    ["dry_stalks_a", 7.3, 8.7, 140],
    ...[0, 1, 2, 3].map((i) => [
      "snow_hedge_" + "ab"[i % 2],
      -12.9 + 2.02 * i,
      -7.2,
      0,
    ]),
  ];
}
