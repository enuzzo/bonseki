// A pair of alleys meeting a transverse lane at two distinct T junctions.
// Each pair of rows forms one block. The shop on a corner opens onto a
// second street, even when the owner rotates or moves the building later.
import { hashCell } from "../land/landform.mjs";
import { plantMark } from "../plants/garden.mjs";
import { home, obstacle } from "../streets/lot.mjs";
import { roadDefaults } from "../streets/ways.mjs";
import {
  streets,
  encroaches,
  throughStreets,
} from "../streets/neighbourhood.mjs";

function shuffle(values, salt, seed) {
  const a = values.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = hashCell(salt, i, seed) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// When a district has multiple game centres, make at least one group of
// cabinets and one capsule counter. Resolve duplicates only on generation
// or explicit reshuffle. Individual edits and loaded projects stay exact.
function distributeGames(houses, previous = []) {
  const rooms = houses
    .map((h, i) => (h.shop === 8 ? i : -1))
    .filter((i) => i >= 0);
  if (rooms.length < 2) return houses;
  const desired = rooms.length === 2 ? [0, 2] : [0, 2, 1];
  const open = new Set(rooms);
  for (const [slot, variant] of desired.entries()) {
    let i = [...open].find((i) => houses[i].variant % 3 === variant);
    if (i === undefined) {
      // Use an excess of another type, preferring a shop on a corner.
      const spare = [...open].filter((k) => {
        const type = houses[k].variant % 3;
        return (
          !desired.includes(type, slot + 1) ||
          [...open].some((j) => j !== k && houses[j].variant % 3 === type)
        );
      });
      i = spare.find((k) => houses[k].corner) ?? spare[0];
      const h = houses[i];
      let v = h.variant;
      do {
        v = (v % 99) + 1;
      } while (v % 3 !== variant || v === previous[i]?.variant);
      houses[i] = { ...h, variant: v };
    }
    open.delete(i);
  }
  return houses;
}

export function storefronts(seed = 900) {
  const x = 21.54,
    z = 19.45,
    jog = 1.7;
  const paths = [];
  function add(width, from, to) {
    paths.push({
      ...roadDefaults,
      id: paths.length + 1,
      paving: 3,
      width,
      points: [from, to],
    });
  }
  add(1.34, [-x, -jog], [0, -jog]);
  add(1.34, [0, jog], [x, jog]);
  add(1.34, [0, -z], [0, z]);
  for (const s of [-1, 1]) {
    add(3.55, [-x, s * z], [x, s * z]);
    add(3.55, [s * x, -z], [s * x, z]);
  }
  const network = streets(paths),
    houses = [];
  const trades = [
    [5, 1, 3, 7, 6, 2],
    [4, 5, 1, 8, 2, 7],
    [2, 8, 3, 6, 4, 1],
    [3, 4, 5, 7, 8, 6],
  ];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const block = (sx > 0 ? 2 : 0) + (sz > 0 ? 1 : 0);
      const stock = shuffle(trades[block], block + 71, seed);
      const short = sx === sz;
      const depths = shuffle(short ? [5.5, 6] : [7, 7.5], block + 5, seed);
      for (const outside of [0, 1]) {
        const dir = outside ? sz : -sz;
        const row = block * 2 + outside;
        const widths = shuffle(
          hashCell(row, 0, seed) % 2 ? [5, 4, 4.5] : [4, 5.5, 4],
          row + 19,
          seed,
        );
        let offset = 1.715;
        for (let i = 0; i < 3; i++) {
          const w = widths[i],
            d = depths[outside];
          const position = [
            (offset + w / 2) * sx,
            (outside ? sz * 16.6 : sx * jog + sz * 1.715) - (dir * d) / 2,
          ];
          const cell = hashCell(row, -1 - i, seed),
            shop = stock[i + 3 * outside];
          const style = (
            [5, 1].includes(shop)
              ? cell % 5 !== 0
              : shop === 3 && cell % 2 === 0
          )
            ? 1
            : 2;
          const corner = dir * sx * (i - 1);
          const floors =
            style === 1 ? 1 + (cell % 3) : 2 + (cell % (outside ? 2 : 3));
          const h = home(
            {
              angle: dir < 0 ? 180 : 0,
              w,
              d,
              style,
              variant: 1 + (hashCell(row, i + 10, seed) % 99),
              finish: (cell >>> 11) % 5,
              shop,
              corner,
              floors,
            },
            ...position,
            houses.length + 1,
          );
          const issue =
            obstacle(h, houses) || (encroaches(h, network) ? "strada" : "");
          if (issue) throw Error("Lotto " + h.id + " · " + issue);
          houses.push(h);
          offset += w + 1.73;
        }
      }
    }
  throughStreets(paths, network);
  return { paths, houses: distributeGames(houses) };
}
export function neonQuarter(seed = 900) {
  const { houses: shops, paths } = storefronts(seed),
    marks = [];
  // The old dairy left three signs in the gaps between the houses: the lamp
  // beside the coffee house, the enamel disc on black boards, the plate at the
  // end of the inner alley.
  const dairy = { 18: 1, 6: 2, 15: 3 };
  // At the ramen bar of the corner one eats and one waits for her bowl; an old
  // customer drinks where the skewers are grilled.
  const guests = {
    3: [
      [2, "salaryman"],
      [3, "reader"],
    ],
    12: [[2, "elder"]],
  };
  const houses = shops.map((h) =>
    dairy[h.id] || guests[h.id]
      ? home({ ...h, dairy: dairy[h.id], guests: guests[h.id] })
      : h,
  );
  for (let x = -21; x <= 21; x += 7)
    for (let z = -19.5; z <= 19.5; z += 6.5) {
      marks.push(
        [x, z, 6.45, 0, 4, 1, 0.21, 1.02],
        [x, z, 7, 0, 6, 0.86, 0.48, 0, 2],
      );
    }
  // Between the houses nothing is a lawn: gravel, as behind every shop.
  for (let x = -17.5; x <= 17.5; x += 5)
    for (let z = -15.5; z <= 15.5; z += 5.16)
      marks.push([x, z, 4.4, 0, 6, 1, 0.3, 0, 3]);
  // Two shores support the outgoing roads on earth. On the other
  // two banks the grade survey builds a deck over the water instead.
  const quay = (x, z, r = 5.1) =>
    marks.push(
      [x, z, r, 0, 4, 1, 0.2, 1.02],
      [x, z, r + 0.15, 0, 6, 0.86, 0.48, 0, 2],
    );
  for (const sign of [-1, 1]) {
    for (let i = 22; i <= 32; i += 2) {
      quay(-i, sign * 19.45);
      quay(sign * 21.54, i);
    }
  }
  quay(-28, 26.4, 5.6);
  quay(-31, 30.5, 5.8);
  // Stop dredging before either approach, including both pavements
  // and a full cell of level support past the stone at the kerb.
  const approach = 3.26,
    dredge = 2.8;
  for (const s of [-1, 1]) {
    for (let i = -16; i <= 16; i++) {
      const along = (half) => ((half - approach - dredge) * i) / 16;
      marks.push([
        along(21.54),
        s * (19.45 + 6.6),
        dredge,
        0,
        4,
        1,
        0.22,
        -2.62,
      ]);
      marks.push([
        s * (21.54 + 6.6),
        along(19.45),
        dredge,
        0,
        4,
        1,
        0.22,
        -2.62,
      ]);
    }
  }
  const garden = [
    [4, -28.35, 26.38, 104],
    [3, -31, 24.65, 57],
    [4, -28.34, -22.9, 73],
    [3, 25.02, 26.4, 76],
    [4, 18.06, 29.15, 72],
    [4, -15.85, 22.96, 65],
    [4, 25.01, -6.31, 59],
    [4, 25.01, 7.12, 72],
    [4, -7, -22.98, 62],
    [3, 11.6, -22.93, 65],
  ].map(([specimen, x, z, plantSize], i) =>
    plantMark({ specimen, seed, plantSize }, { x, z }, i),
  );
  return {
    seed,
    garden,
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
    tide: 0,
    treeKind: 3,
    season: 1,
    hour: 22.25,
    weather: 2,
    rainfall: 78,
    shutter: 1,
    litRooms: 100,
    lanterns: 98,
    direct: 74,
    cloud: 84,
    sunTurn: -62,
    // By day the rain has gone and a low sun looks down the alley, nine
    // degrees off its axis: enough to reach the paving between the houses.
    other: {
      weather: 0,
      rainfall: 0,
      cloud: 32,
      direct: 62,
      sunTurn: -30.5,
      sunLift: 14,
      theme: 1,
    },
    // A taxi waits for the last guest of the izakaya, its nose to who comes down
    // the street; the soup of the corner travels on two wheels.
    parked: [
      ["taxi", -9.4, -18.72, -Math.PI / 2],
      ["scooter", -16.45, -2.84, 1.5],
      // A regular has come to the grill on the green one. At the end of a
      // passage one that nobody has uncovered for years, and beside it the
      // beer that has just arrived for the noodle bar.
      ["moped", 1.24, -15.1, 3.06],
      ["covered", 6.27, 4.55, 3.1],
      ["handcart", 5.93, 2.98, 2.7],
    ],
    // She has come out of the coffee house and stands in the lamps of the taxi;
    // he waits by the tea machine for the rain to stop, and by a dry day he
    // has gone home. She then keeps the sun off with a parasol of oiled paper.
    people: [
      ["woman", -14.3, -17.45, 2.4, "clear", "paper"],
      ["man", -4.2, 17.5, 0.95, "cloth", "none"],
    ],
    film: 1,
    macro: 0,
    theme: 9,
    stage: 3,
    shade: 71,
    amber: 19,
    contact: 96,
    boatMode: 0,
    turf: 0,
    growth: 0,
    density: 0,
    treeSize: 62,
    rockiness: 0,
    reeds: 0,
    lilies: 0,
    fish: 0,
  };
}

// Preserve edited footprints, street access, number of floors and every
// other object. Reassign each existing shop to one of the other trades via
// a cyclic permutation of a shuffled catalogue. No missing or doubled
// categories on the complete block. The ordinary undo stack owns the edit.
export function varyShops(houses, seed) {
  const shops = houses.filter((h) => h.shop);
  if (!shops.length) return houses;
  const salt = shops.reduce(
    (v, h) => hashCell(h.id, h.shop * 101 + h.variant, v),
    seed,
  );
  const ring = shuffle([1, 2, 3, 4, 5, 6, 7, 8], 49, salt);
  return distributeGames(
    houses.map((h) => {
      if (!h.shop) return h;
      const shop = ring[(1 + ring.indexOf(h.shop)) % ring.length];
      const a = hashCell(h.id, shop, salt);
      const style = [1, 3, 5].includes(shop)
        ? a % 4 === 0
          ? 2
          : 1
        : a % 9 === 1
          ? 1
          : 2;
      return home({
        ...h,
        shop,
        style,
        variant: 1 + ((h.variant + (a % 98)) % 99),
        finish: (a >>> 9) % 5,
      });
    }),
    houses,
  );
}
