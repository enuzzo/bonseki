// What stands along the walls of a street of shops, modelled one by one: the
// functions keep the measures the builders of the houses count on.
import { MAT } from "../buildings/joinery.mjs";
const { PI, floor } = Math;
const pick = (g, list) => list[floor(g.random() * list.length)];

// y is the middle of the unit, as it hangs; w its width.
export function condenser(g, x, y, z, w = 0.89, wall = false) {
  if (wall) {
    g.object("condenser_wall", x, y, z, 0, w / 0.8, g.random());
    return;
  }
  const scale = w / 0.8;
  g.object(
    pick(g, ["condenser_a", "condenser_b", "condenser_a"]),
    x,
    y - w * 0.329 - 0.07,
    z,
    0,
    scale,
    g.random(),
  );
}

// Gas comes up from the ground and goes into the wall. y is the middle.
export function gasMeter(g, x, y) {
  const { metal } = MAT;
  g.object("gas_meter", x, y, 0, 0, 1, g.random());
  g.rod(
    [x - 0.052, y - 0.74, 0.024],
    [x - 0.052, 0, 0.024],
    0.034,
    metal,
    0x85827b,
    8,
  );
  for (const u of [-0.079, 0.077])
    g.rod(
      [x + u, y + 0.742, 0.022],
      [x + u, y + 0.79, -0.014],
      0.034,
      metal,
      0xb3a98c,
      8,
    );
}
// The board of the electric meters; its conduit climbs to the eave, at `top`.
export function meters(g, x, y, scale, top) {
  g.object("electric_meters", x, y, 0, 0, scale, g.random());
  const u = x + 0.45 * scale,
    z = 0.069 * scale;
  g.rod(
    [u, y + 0.405 * scale, z],
    [u, top, z],
    0.034 * scale,
    MAT.metal,
    0x8b8f90,
    8,
  );
}

// Vending machines, seven true ones: half their width, how far their middle
// stands from the wall, and what their window sheds on the pavement.
const machines = {
  vending_white: [0.49, 0.365, 0xe4f1ff],
  vending_red: [0.49, 0.365, 0xe4f1ff],
  vending_beer: [0.535, 0.345, 0xfff0ea],
  vending_blue: [0.465, 0.36, 0xdcecff],
  vending_tea: [0.48, 0.36, 0xeaffea],
  vending_tobacco: [0.42, 0.215, 0xfff1dc],
  vending_old: [0.35, 0.31, 0xffdc9c],
};
// Each trade has its own, on the street and round the corner. The repairer of
// radios has never found the time for the one that stands out of order.
const onStreet = {
    1: ["vending_red", "vending_old"],
    3: ["vending_tobacco", "vending_red"],
    6: ["vending_tea", "vending_beer", "vending_blue"],
  },
  atCorner = { 1: "vending_white", 4: "vending_blue", 7: "vending_tea" };
export function machineFor(t, v, corner) {
  if (corner) return atCorner[t] ?? "vending_white";
  const own = onStreet[t];
  return own[(own.length === 3 ? v : v >> (t === 1 ? 2 : 1)) % own.length];
}
// A machine with its back to the wall at z = 0. `edge` is how far from x = 0 its
// outer side may reach, towards `s`; without it the machine stands at x = 0.
export function vending(g, name, y, s = 1, edge = null) {
  const [half, z, light] = machines[name],
    x = edge == null ? 0 : s * (edge - half);
  g.pad(x, y, z, 2 * half, 2 * z - 0.03, 0.95);
  g.at(x, y, z, 0, () => {
    g.object(name, 0, 0, 0, 0, 0.93, g.random());
    if (name === "vending_old") return g.source(0, 1.44, 0.6, light, 0.42, 1.3);
    g.source(0, 1.26, z + 0.41, light, 1.17, 2.14);
    g.source(0, 0.18, z + 0.49, light, 0.48, 1.6);
  });
  return x;
}

export function crate(g, x, y, z, colour) {
  g.pad(x, y, z, 0.44, 0.38, 0.91);
  g.object(
    colour === "stack" ? "crates_stack" : `crate_${colour}`,
    x,
    y,
    z,
    0.24 * (g.random() - 0.5),
    1,
    g.random(),
  );
}

export function cycle(g, x, y, z, angle) {
  g.pad(x, y, z, 1.5, 0.3, 0.5);
  g.object(
    pick(g, ["bicycle_a", "bicycle_b"]),
    x,
    y,
    z,
    angle + (g.random() < 0.5 ? PI : 0),
    1,
    g.random(),
  );
}

// The lit boxes that stand out from the fronts, two words to a trade, with the
// colour each sends into the street.
const blades = [
  [
    ["blade_yakitori", 0xff4a30],
    ["blade_izakaya", 0xffe2b0],
  ],
  [
    ["blade_denki", 0x5cc6ff],
    ["blade_shuri", 0x58d39a],
  ],
  [
    ["blade_coffee", 0xffb070],
    ["blade_kissa", 0xffac38],
  ],
  [
    ["blade_record", 0x9b6cff],
    ["blade_ongaku", 0xffd23a],
  ],
  [
    ["blade_ramen", 0xffe0cc],
    ["blade_chuka", 0xff4a2c],
  ],
  [
    ["blade_photo", 0xffcf30],
    ["blade_camera", 0x4a90ff],
  ],
  [
    ["blade_yoichi", 0x3fd0b0],
    ["blade_shokuhin", 0xe4ffe0],
  ],
];
// Hung from the wall at (x, y), as tall as it is asked to be within reason.
export function blade(g, trade, word, x, y, height) {
  const kind = blades[trade]?.[word];
  if (!kind) return false;
  const [name, glow] = kind,
    scale = Math.min(1.35, height / 1.3);
  g.object(name, x, y, 0, 0, scale, g.random());
  g.at(x, y, 0.42 * scale, PI / 2, () =>
    g.panelLight(0, 0, 0, glow, 4.25, 3.78, 0.5 * scale, 1.3 * scale, true),
  );
  return true;
}
// A low house has a round one, if its trade does.
export function disc(g, trade, x, y) {
  const name = { 0: "round_bar", 2: "round_cafe" }[trade];
  if (!name) return false;
  const glow = trade ? 0xffe0b0 : 0xff4a30;
  g.object(name, x, y, 0, 0, 1.05, g.random());
  g.at(x, y, 0.42, PI / 2, () =>
    g.panelLight(0, 0, 0, glow, 2.6, 2.6, 0.6, 0.6, true),
  );
  return true;
}

// What tells the pavement that the shop is open.
export function board(g, x, y, z, trade, angle = 0) {
  const kind =
    trade === 0 ? "floor_box_a" : g.random() < 0.5 ? "floor_box_b" : "a_board";
  g.pad(x, y, z, 0.5, 0.42, 0.6);
  g.object(kind, x, y, z, angle, 1, g.random());
  if (kind !== "a_board")
    g.at(x, y, z, angle, () =>
      g.source(0, 0.6, 0.35, trade ? 0xff6a50 : 0xffdcb0, 0.8, 1.7),
    );
}

// The long sign above a front, 3.4 m by 0.62: a lit box, or painted boards and
// enamel under two small lamps. The colour is that of the light it sheds.
const fronts = [
  [["bar", 0xff5a48], "yakitori", "fish"],
  [["radio", 0x4a86ff], "denki", "bolt"],
  [["kissa", 0xffe2a8], "roast", "cup"],
  [["disc", 0xffcb30], "ongaku", "note"],
  [["chuka", 0xfff0dc], "gyoza", "bowl"],
  [["photo", 0x58c08a], "camera", "lens"],
  [["mart", 0x36c4c0], "shokuhin", "fish"],
];
// Of two shops of one trade, one has the lit box and one the boards: the same
// on the front, round the corner and on the roof. Timber fronts are always lit.
export const hasBoards = ({ variant: v, style }) =>
  style !== 1 && ((v >> 1) ^ v) % 2 === 1;
export const FASCIA = 3.4,
  ICON = 0.62;
export function fascia(g, trade, painted, x, y, z, scale = 1) {
  const front = fronts[trade];
  if (!front) return false;
  const [[lit, glow], boards] = front;
  g.object(`fascia_${painted ? boards : lit}`, x, y, z, 0, scale, g.random());
  if (painted)
    for (const s of [-1, 1])
      g.source(
        x + s * FASCIA * 0.27 * scale,
        y - 0.05 * scale,
        z + 0.55 * scale,
        0xffd6a0,
        1.1 * scale,
        1.5,
      );
  else
    g.panelLight(
      x,
      y,
      z + 0.24 * scale,
      glow,
      4.14,
      3.53,
      FASCIA * scale,
      0.62 * scale,
    );
  return true;
}
export function emblem(g, trade, x, y, z, scale = 1) {
  const front = fronts[trade];
  if (!front) return false;
  g.object(`fascia_icon_${front[2]}`, x, y, z, 0, scale, g.random());
  g.panelLight(
    x,
    y,
    z + 0.24 * scale,
    front[0][1],
    1.77,
    2.77,
    ICON * scale,
    ICON * scale,
  );
  return true;
}

// Three signs of a dairy that carries the studio's emblem like a family crest:
// a lit disc on a bracket, an enamel one, an enamel plate. x runs along the
// wall, 0 is the front of the shop.
export function dairy(g, which, side) {
  const [name, along, y] = [
    ["milk_lamp", 0.3, 2.2],
    ["milk_round", 1.35, 1.62],
    ["milk_plate", 0.95, 1.5],
  ][which - 1];
  g.object(name, side * along, y, 0, 0, 1, g.random());
  if (which === 1)
    g.at(side * along, y, 0.5, PI / 2, () =>
      g.panelLight(0, 0, 0, 0xffc890, 3.2, 3, 0.62, 0.62, true),
    );
}

// The split curtain in the doorway, on its own rod.
const cloths = "yakitori denki coffee record ramen photo yoichi".split(" ");
export function noren(g, trade, y, z, scale) {
  if (cloths[trade])
    g.object(`noren_${cloths[trade]}`, 0, y, z, 0, scale, g.random());
}

// Canvas on a steel frame, laid in lengths of about a metre. y is its wall rail.
export function awning(g, colour, x, y, z, w) {
  const n = Math.max(1, Math.round(w)),
    at = (i) => [x + w * (i / n - 0.5), y, z];
  for (let i = 0; i < n; i++) g.bay(`awning_${colour}`, at(i), at(i + 1), 1);
  for (const i of [0, n]) g.object("awning_end", ...at(i), 0, 1, 0.5);
}

// A rolling shutter pulled down for the night, in its guides, under the box it
// rolls into. y is the pavement, x the middle.
const painted = [0x8fa0a8, 0xb9ad90, 0x6f8f83, 0x9a8f8a];
export function shutter(g, x, y, w, h, variant) {
  const { metal, slats } = MAT,
    colour = painted[variant % painted.length],
    shift = variant * 0.37;
  g.box(x, y + h / 2, 0.02, w, h, 0.03, slats, colour, 1, ([u, v]) => [
    u + shift,
    v + shift,
  ]);
  for (const s of [-1, 1])
    g.box(
      x + s * (w / 2 + 0.02),
      y + h / 2,
      0.035,
      0.06,
      h,
      0.07,
      metal,
      0x6d6f6e,
    );
  g.box(x, y + h + 0.12, 0.09, w + 0.14, 0.26, 0.2, metal, colour);
  g.box(x, y + 0.04, 0.045, w, 0.075, 0.035, metal, 0x85898a);
  // The handle and the lock that holds it to the ground.
  g.box(x, y + 0.42, 0.045, 0.14, 0.03, 0.022, metal, 0x3c3e40);
  g.box(x, y + 0.1, 0.07, 0.07, 0.05, 0.03, metal, 0x9a8750);
}
// The same, half lowered over a window: the shop closes soon.
export function closing(g, x, y, z, w) {
  const n = Math.max(1, Math.round(w)),
    at = (i) => [x + w * (i / n - 0.5), y, z];
  for (let i = 0; i < n; i++) g.bay("shutter", at(i), at(i + 1), 1);
}

// A dyed cloth stretched from the eave to a bamboo pole on the pavement.
export function banner(g, x, y, z) {
  g.object("banner_long", x, y + 2.18, z, 0, 1, g.random());
}

// What each trade leaves behind its shop, nearest to the street first. Kitchens
// wash and cook with gas; whoever sells keeps boxes, and everybody sweeps.
const KITCHEN = ["gas_pair", "sink", "bucket_blue", "fish_boxes", "brooms"];
const backyard = {
  0: KITCHEN,
  1: ["cartons", "condenser_b", "umbrellas", "crates_stack", "bucket_pair"],
  2: ["fish_boxes", "gas_pair", "sink", "crates_stack", "bucket_blue"],
  3: ["cartons", "bucket_blue", "condenser_a", "brooms", "fish_garden"],
  4: ["sink", "gas_pair", "fish_garden", "bucket_pair", "brooms"],
  5: ["fish_garden", "cartons", "condenser_b", "umbrellas", "bucket_blue"],
  6: ["umbrellas", "gas_pair", "bucket_pair", "fish_garden", "cartons"],
  7: ["condenser_a", "cartons", "bucket_blue", "crates_stack", "umbrellas"],
};
// How far its middle stands from the wall; nothing for what leans on it.
const clear = {
  bucket_blue: 0.27,
  bucket_pair: 0.26,
  condenser_a: 0.36,
  condenser_b: 0.36,
  crates_stack: 0.34,
  fish_boxes: 0.25,
  fish_garden: 0.22,
  umbrellas: 0.22,
};

// The walls along a passage carry what nobody puts on a front. Two houses share
// it, so one wall keeps the deep things and the one across only the thin.
// u runs along the wall from the front, out from the wall towards the passage;
// `from` leaves the first metres to a sign that hangs there already.
export function passage(g, h, side, floor, top, from = 0, trade = 0) {
  const at = (name, u, y, out = 0, scale = 1, turn = 0) =>
      g.object(name, side * u, y, out, turn, scale, g.random()),
    v = h.variant,
    room = h.d - 0.9,
    high = Math.min(2.5, top - 0.2);
  const fits = (u) => from + u < room;
  const stand = (name, u, turn = 0) => {
    const out = clear[name] ?? 0;
    g.pad(side * u, floor, out || 0.18, 0.5, 0.3, 0.7);
    at(name, u, floor, out, 1, turn);
  };
  // A bare tube under the pipes, or a caged lamp beside a back door: without
  // one of them a gap between two houses is a black hole.
  const lamp = (u, tube) => {
    at(tube ? "tube_lamp" : "bulkhead", u, tube ? 2.2 : 1.95);
    if (tube) g.source(side * u, 2.05, 0.3, 0xe9f2e4, 5.2, 2.5);
    else g.source(side * u, 1.9, 0.3, 0xffc27a, 4, 2);
  };
  if (side < 0) {
    meters(g, side * (from + 0.95), 1.62, v % 2 ? 0.95 : 0.85, top);
    if (fits(2)) gasMeter(g, side * (from + 1.95), 0.9);
    if (fits(3.1))
      at(v % 3 ? "noticeboard" : "meter_box", from + 2.7, v % 3 ? 1.5 : 1.35);
    if (fits(4.2) && floor !== null) stand("brooms", from + 3.55);
    if (fits(5.2)) gasMeter(g, side * (from + 4.5), 0.84);
    if (fits(3.9) && v % 2) lamp(from + 3.3, false);
    return;
  }
  const old = v % 3 === 0;
  for (let u = from + 0.7; u < room; u++) at("pipes_run", u, high);
  if (fits(1.2)) at("condenser_wall", from + 1.05, old ? 1.72 : 1.8);
  if (fits(3.2)) lamp(from + 2.35, true);
  const cooks = [0, 2, 4].includes(trade);
  if (fits(4)) {
    if (cooks) {
      at("hood", from + 3.5, 1.78);
      g.smoke(side * (from + 3.5), 2.36, 0.42, "broth", {
        mouth: 0.26,
        height: 1.7,
        sway: 0.5,
      });
    } else at("condenser_wall", from + 3.95, 1.66, 0, 0.95);
  }
  if (floor === null) return;
  if (fits(2.2)) gasMeter(g, side * (from + 1.98), 0.9);
  const left = backyard[trade] ?? KITCHEN;
  for (const [i, u] of [1.1, 2.8, 3.85, 4.85, 5.85].entries())
    if (fits(u + 0.3)) stand(left[i], from + u, 0.16 * (g.random() - 0.5));
  // The balcony above drains here.
  const tall = (top - floor) / 2.2;
  at("downpipe", h.d - 0.5, floor + 1.1 * tall, 0, tall);
}
