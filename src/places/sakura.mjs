// A street on either side of a canal at blossom time, after the Meguro river
// in Tokyo: old cherries lean over the water between two rows of small shops.
import { across, beside, canal, canalCourse } from "../land/canal.mjs";
import { plate } from "../land/plate.mjs";
import { plantMark } from "../plants/garden.mjs";
import { roadDefaults } from "../streets/ways.mjs";
import { build, streets } from "../streets/neighbourhood.mjs";
import { home } from "../streets/lot.mjs";

const { abs, hypot } = Math;
const lane = canal.half + 3.15; // centre of the promenade
// Id, width, z. The red arch is the one seen from the opening view.
const flat = { bridge: 0, rise: 0 },
  arched = { bridge: 2, rise: 42 };
const crossings = [
  [4, 2.55, -25, flat],
  [3, 2.4, 3.2, arched],
  [5, 1.7, 24, flat],
  [6, 2.55, -51, flat],
  [7, 2.4, 47, flat],
];

// Width, depth, floors, style (1 timber, 2 contemporary, 4 block), finish.
const shore = [
  [4.4, 6, 2, 1, 0],
  [7, 6.5, 5, 4, 0],
  [4, 5.5, 2, 1, 2],
  [5.2, 6, 2, 1, 3],
  [4.6, 6, 3, 2, 1],
  [6.5, 6.5, 6, 4, 2],
  [4.2, 6, 2, 1, 1],
  [4.4, 5.5, 2, 1, 2],
  [7.5, 7, 4, 4, 1],
  [4.6, 6, 2, 1, 0],
];
const behind = [
  [9, 8, 9, 4, 0],
  [7.5, 7.5, 7, 4, 1],
  [4.4, 6, 2, 1, 2],
  [8.5, 8, 8, 4, 3],
  [6.5, 7, 6, 4, 2],
  [4.2, 6, 2, 1, 1],
  [8, 7.5, 10, 4, 4],
];
// Japanese planning law keeps new blocks from taking the sun away from their
// neighbours. Here the neighbours are the trees: follow the shadow of a
// spring morning and stop building where it would reach their crowns.
const sunward = [0.72, 0.69, 0.76]; // step in x and z, fall per metre
function storeys(h, p, offset) {
  for (let r = 0; r < 40; r += 0.5) {
    const x = h.x + sunward[0] * r,
      z = h.z + sunward[1] * r;
    if (p.margin(x, z) < 0) break;
    if (abs(offset(x, z)) < canal.half + 3)
      return Math.floor((4.5 + (r - h.d / 2) * sunward[2]) / 2.84);
  }
  return 10;
}

// Walk along each side of each street and build wherever a lot fits. When the
// next lot of the list is too big for the gap, the following ones get a try.
function rows(paths, seed, sides, p, offset) {
  const network = streets(paths, p),
    parcels = [];
  let houses = [],
    n = 0;
  const fits = (parcel) => {
    try {
      const built = build(network, seed, [parcel], p, houses);
      const h = built.at(-1);
      // Frontage knows the streets, not the water between them.
      if (abs(offset(h.x, h.z)) < canal.half + 5.2 + h.d / 2) return;
      return built;
    } catch {
      return;
    }
  };
  for (const [id, side, from, to, shift] of sides) {
    const lots = id < 3 ? shore : behind;
    for (let at = from; at < to;) {
      let step = 0.45;
      for (let k = 0; k < lots.length; k++) {
        const [w, d, floors, style, finish] =
          lots[(n + shift + k) % lots.length];
        const parcel = [
          id,
          side,
          at + w / 2,
          w,
          d,
          floors,
          style,
          finish,
          0.95,
        ];
        let built = fits(parcel);
        if (!built) continue;
        if (style === 4) {
          parcel[5] = Math.min(floors, storeys(built.at(-1), p, offset));
          if (parcel[5] < 3) continue;
          built = fits(parcel);
        }
        houses = built;
        parcels.push(parcel);
        n += k + 1;
        step = w + 0.62;
        break;
      }
      at += step;
    }
  }
  return { houses, parcels };
}

export function sakuraStreet(size = { width: 56, length: 128, pitch: 0.4 }) {
  const seed = 318,
    p = plate(size),
    course = canalCourse(p),
    offset = (x, z) => across(x, z, course);
  const spans = crossings.filter(([, , z]) => abs(z) < p.hz - 6),
    bridges = spans.map(([, , z]) => z);
  const street = (id, width, points, more) => ({
    ...roadDefaults,
    id,
    width,
    points,
    paving: 3,
    rail: 0,
    ...more,
  });
  const crossing = ([id, width, z, more]) =>
    street(
      id,
      width,
      [
        [-p.hx, z],
        [p.hx, z],
      ],
      { rail: 1, ...more },
    );
  const paths = [
    street(2, 2.55, beside(-lane, p)),
    street(1, 2.55, beside(lane, p)),
    ...spans.map(crossing),
  ];
  // The water front first, then the streets behind it.
  const front = p.length + 2,
    side = p.width - 1;
  const sides = [
    [2, 1, 1, front, 0],
    [1, -1, 1, front, 4],
    [3, 1, 0.4, side, 2],
    [3, -1, 0.4, side, 5],
    [4, 1, 0.4, side, 1],
    [5, -1, 0.4, side, 7],
    [4, -1, 0.4, side, 3],
    [5, 1, 0.4, side, 6],
    [6, 1, 0.4, side, 4],
    [7, -1, 0.4, side, 0],
    [6, -1, 0.4, side, 2],
    [7, 1, 0.4, side, 5],
  ].filter(([id]) => paths.some((way) => way.id === id));
  const { houses, parcels } = rows(paths, seed, sides, p, offset);
  const trades = [5, 1, 0, 3, 7, 0, 2, 4, 6, 0];
  let open = 0;
  const homes = houses.map((h, i) => {
    const shop =
      parcels[i][0] < 3 && h.style !== 4 ? trades[open++ % trades.length] : 0;
    return shop ? home({ ...h, shop }, h.x, h.z, h.id) : h;
  });

  const garden = [];
  let n = 0;
  const plant = (specimen, x, z, plantSize) =>
    garden.push(plantMark({ specimen, seed, plantSize }, { x, z }, n++));
  for (const s of [-1, 1]) {
    const row = beside(s * (canal.half + 1.05), p);
    let next = s > 0 ? 1.6 : 4.2,
      gone = 0;
    for (let i = 1; i < row.length; i++) {
      const [a, b] = row[i - 1],
        [c, d] = row[i],
        l = hypot(c - a, d - b);
      for (; next < gone + l; next += 5.2) {
        const t = (next - gone) / l,
          x = a + (c - a) * t,
          z = b + (d - b) * t;
        if (bridges.some((v) => abs(z - v) < 2.4) || abs(z) > p.hz - 1)
          continue;
        plant(4, x, z, 116 + ((n * 37) % 34));
      }
      gone += l;
    }
  }
  // Pines, maples and a stray cherry in the courts between the houses.
  const free = (x, z, r) =>
    homes.every((h) => hypot(h.x - x, h.z - z) > hypot(h.w, h.d) / 2 + r) &&
    bridges.every((v) => abs(v - z) > 2.6 + r) &&
    p.margin(x, z) > 1 + r;
  const most = n + Math.round(40 * p.share);
  for (let i = 0; i < 400 * p.share && n < most; i++) {
    const x = (((i * 0.7548776662) % 1) - 0.5) * (p.width - 2),
      z = (((i * 0.5698402909) % 1) - 0.5) * (p.length - 2);
    const kind = [11, 3, 4, 3, 11, 4][i % 6],
      size = 52 + ((i * 13) % 30),
      r = 0.5 + size / 90;
    if (abs(x) < 13 || !free(x, z, r)) continue;
    if (garden.some((g) => hypot(g[1] - x, g[2] - z) < 2.6)) continue;
    plant(kind, x, z, size);
  }
  const marks = [];
  for (let x = 4 - p.hx; x < p.hx; x += 7)
    for (let z = 4 - p.hz; z < p.hz; z += 7)
      marks.push([x, z, 7, 0, 6, 1, 0.3, 0, 3]);
  return {
    ...size,
    seed,
    paths,
    houses: homes,
    garden,
    marks,
    type: 4,
    bed: 5,
    depth: 3,
    landform: 5,
    islands: 1,
    relief: 3.2,
    bankRelief: 0,
    reef: 0,
    wind: 2,
    tide: 0,
    current: 0.7,
    clarity: 88,
    caustics: 30,
    treeKind: 4,
    season: 1,
    blossom: 96,
    leafFall: 90,
    // The blue hour, when the lanterns and the water say the most.
    theme: 2,
    stage: 3,
    hour: 18.6,
    direct: 74,
    cloud: 12,
    sunTurn: 0,
    sunLift: 0,
    amber: 12,
    tilt: 14,
    film: 1,
    shade: 70,
    contact: 94,
    litRooms: 100,
    lanterns: 100,
    boatMode: 2,
    livery: 3,
    knots: 1.6,
    mooring: [-1.4, -12, 1.5708],
    turf: 0,
    growth: 0,
    density: 40,
    rockiness: 0,
    reeds: 0,
    lilies: 0,
    fish: 0,
  };
}
