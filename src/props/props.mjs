// Objects modelled one by one and set down by hand: what is in a set, how its
// file is read, and where each thing stands. tools/props.py makes the files.
import { burning, lamps } from "./lamplight.mjs";
import { frame } from "../streets/lot.mjs";
import { onStairs, pieces } from "../streets/stairs.mjs";
import { hashCell } from "../land/landform.mjs";
import { plate } from "../land/plate.mjs";
import { inCave } from "../land/cave.mjs";
import { rockOf } from "../land/lithology.mjs";
import { belongings, reach } from "../buildings/coast-house.mjs";
const { PI, atan2, floor, hypot, max } = Math;

export const sets = {
  azaleas: [
    "aspidistra",
    "bamboo_hoops",
    "fatsia",
    "hedge_a",
    "hedge_b",
    "hedge_c",
    "hedge_end",
    "hedge_far_a",
    "hedge_far_b",
    "hedge_far_c",
    "nandina",
    "soil",
    "tamaryu",
  ],
  bridges: [
    "meguro_barrier",
    "meguro_bridge",
    "red_approach",
    "red_deck",
    "red_girder",
    "red_post",
    "red_rail",
    "red_strut",
    "red_under",
  ],
  lanterns: [
    "bonbori_a",
    "bonbori_b",
    "bonbori_c",
    "bonbori_d",
    "bonbori_e",
    "chochin_old",
    "chochin_red",
    "chochin_red_small",
    "chochin_round",
    "chochin_white",
    "lantern_wire",
  ],
  poles: [
    "cable_span",
    "fire_box",
    "meter_box",
    "pole_lamp",
    "pole_plain",
    "pole_steel",
    "pole_transformer",
    "street_lamp_globes",
  ],
  railings: [
    "coping",
    "culvert",
    "ladder",
    "lantern_pole",
    "lifebuoy",
    "pipe_mouth",
    "rail_blue",
    "rail_blue_b",
    "rail_brown",
    "rail_brown_b",
    "rail_end",
    "rail_end_stone",
  ],
  roadside: [
    "bicycle_a",
    "bicycle_b",
    "condenser_a",
    "condenser_b",
    "condenser_wall",
    "crate_red",
    "crate_yellow",
    "crates_stack",
    "door_pots_a",
    "door_pots_b",
    "electric_meters",
    "gas_meter",
    "manhole",
    "vending_red",
    "vending_white",
  ],
  vending: [
    "bin_double",
    "bin_orange",
    "vending_beer",
    "vending_blue",
    "vending_old",
    "vending_tea",
    "vending_tobacco",
  ],
  cloths: [
    "awning_blue",
    "awning_end",
    "awning_green",
    "awning_red",
    "banner_long",
    "noren_coffee",
    "noren_denki",
    "noren_photo",
    "noren_ramen",
    "noren_record",
    "noren_yakitori",
    "noren_yoichi",
    "shutter",
  ],
  // For who comes near the pirates: names cut in the rock, a hole in the sand.
  finds: [
    "boots",
    "cards",
    "carved_a",
    "carved_b",
    "dig",
    "letter",
    "map_scrap",
    "spade",
  ],
  // The land crabs and the turtle of the island, and a macaw that came by ship.
  beasts: ["crab_a", "crab_b", "crab_c", "macaw", "turtle"],
  // The three signs of a dairy that wears the studio's emblem.
  dairy: ["milk_lamp", "milk_plate", "milk_round"],
  fascias: [
    "fascia_bar",
    "fascia_camera",
    "fascia_chuka",
    "fascia_denki",
    "fascia_disc",
    "fascia_gyoza",
    "fascia_icon_bolt",
    "fascia_icon_bowl",
    "fascia_icon_cup",
    "fascia_icon_fish",
    "fascia_icon_lens",
    "fascia_icon_note",
    "fascia_kissa",
    "fascia_mart",
    "fascia_ongaku",
    "fascia_photo",
    "fascia_radio",
    "fascia_roast",
    "fascia_shokuhin",
    "fascia_yakitori",
  ],
  signs: [
    "a_board",
    "blade_camera",
    "blade_chuka",
    "blade_coffee",
    "blade_denki",
    "blade_izakaya",
    "blade_kissa",
    "blade_ongaku",
    "blade_photo",
    "blade_ramen",
    "blade_record",
    "blade_shokuhin",
    "blade_shuri",
    "blade_yakitori",
    "blade_yoichi",
    "floor_box_a",
    "floor_box_b",
    "round_bar",
    "round_cafe",
  ],
  taxi: [
    "roadwheel_a",
    "roadwheel_far_a",
    "taxi",
    "taxi_far",
    "taxi_glass",
    "taxi_wiper_left",
    "taxi_wiper_right",
  ],
  // What stands on the shelves and on the bench of whoever mends radios.
  radios: [
    "amps",
    "bench",
    "boombox",
    "parts_a",
    "parts_b",
    "radio_pocket",
    "radio_valve",
    "reel",
    "tv_grey",
    "tv_open",
    "tv_red",
    "tv_walnut",
    "tv_white",
  ],
  // What fills the boards of a general store, 40 cm at a time.
  groceries: [
    "cooler",
    "counter_goods",
    "goods_bottles",
    "goods_boxes",
    "goods_cans",
    "goods_hang",
    "goods_jars",
    "goods_noodles",
    "goods_paper",
    "goods_sacks",
    "goods_snacks",
    "goods_soap",
    "goods_sweets",
    "prices_a",
    "prices_b",
    "prices_c",
  ],
  // On the roofs and high on the side walls of the alleys.
  highup: [
    "hanger",
    "meter_row",
    "patch",
    "pipes_bend",
    "pipes_high",
    "shutter_box",
    "rooflight_a",
    "rooflight_b",
    "tank",
    "tarp",
    "tiles_spare",
    "vent_turbine",
    "vents_wall",
    "window_bath",
    "window_dark",
    "window_stair",
  ],
  // The rented rooms over the shops.
  sixmats: [
    "books",
    "chabudai",
    "clothes_rail",
    "curtain",
    "desk",
    "fan",
    "futon",
    "kitchenette",
    "kotatsu",
    "lamp_cloth",
    "lamp_wood",
    "sewing",
    "tansu",
    "tatami",
    "tatami_wall_a",
    "tatami_wall_b",
    "tatami_wall_c",
    "tv_stand",
    "zabuton",
  ],
  // What stands and hangs behind the shops, in the gaps between two houses.
  retro: [
    "brooms",
    "bucket_blue",
    "bucket_pair",
    "bulkhead",
    "cartons",
    "downpipe",
    "downpipe_up",
    "fish_boxes",
    "fish_garden",
    "gas_pair",
    "grate",
    "hood",
    "noticeboard",
    "pipes_run",
    "sink",
    "tube_lamp",
    "umbrellas",
  ],
  scooter: ["scooter", "scooter_far"],
  lanes: [
    "moped",
    "moped_far",
    "covered",
    "covered_far",
    "handcart",
    "handcart_far",
  ],
  terrace: [
    "cushion",
    "dining_chair",
    "dining_table",
    "fire_table",
    "lantern",
    "lounger",
    "side_table",
    "sofa_corner",
    "sofa_middle",
    "throw",
    "tray",
  ],
  garden: [
    "agave_americana",
    "agave_attenuata",
    "aloe",
    "bowl_large",
    "bowl_small",
    "echium",
    "grass",
    "olive",
    "pumice",
    "rosemary",
  ],
  beds: [
    "ceanothus",
    "cushion_shrub",
    "daisies",
    "fire_bowl",
    "garden_lantern",
    "mat_grass",
    "mat_magenta",
    "mat_silver",
    "pot_tall",
    "slab_bench",
    "trough_board",
    "trough_corten_a",
    "trough_corten_b",
    "trough_corten_c",
  ],
  ship: ["ship", "ship_far", "ship_sails"],
  jungle: [
    "aroid",
    "bole_a",
    "bole_b",
    "bole_c",
    "bole_far_a",
    "bole_far_b",
    "bole_far_c",
    "fern_a",
    "fern_b",
  ],
  // A crew at work on her hull, and the camp they live in meanwhile.
  careen: [
    "longboat",
    "longboat_far",
    "oars",
    "prop_a",
    "prop_b",
    "prop_c",
    "log_a",
    "log_b",
    "tackle",
    "coil_a",
    "coil_b",
    "anchor",
    "tarpot",
    "faggots",
    "scaffold",
    "stake",
  ],
  camp: [
    "sailcloth_a",
    "sailcloth_b",
    "tent_a",
    "hammock_a",
    "line",
    "table",
    "plank_a",
    "plank_b",
    "hearth",
    "kettle",
    "sacks_a",
    "sacks_b",
    "bottles",
    "hoard",
    "candles",
    "flag",
  ],
  pirates: [
    "barrel_a",
    "barrel_b",
    "barrel_wine",
    "bucket_a",
    "bucket_b",
    "cannon",
    "cannonball",
    "chest",
    "compass",
    "conch",
    "crate",
    "driftwood",
    "hand_lantern",
    "ladder_short",
    "mossrock_a",
    "mossrock_b",
    "mossrock_c",
    "mossrock_d",
    "mossrock_e",
    "pier_a",
    "pier_b",
    "pier_c",
    "planks",
    "poles",
    "roots",
    "sabre",
    "stool",
  ],
};
const order = Object.entries(sets).flatMap(([set, names]) =>
  names.map((name) => ({ set, name })),
);
export const kindOf = new Map(order.map(({ name }, i) => [name, i]));
export const thing = (k) => order[k];
// Some things have a lighter twin, for a camera that stands farther than NEAR.
export const NEAR = 12;
// A large thing, of which there is one, keeps its detail for longer.
const nearer = {
  taxi: 30,
  scooter: 16,
  moped: 16,
  covered: 13,
  handcart: 13,
  ship: 34,
  longboat: 26,
};
export const nearOf = (name) => nearer[name] ?? NEAR;
// Small things of the shelves and of the gaps between two houses: from farther
// than this many metres they are a few dark pixels, and are not drawn at all.
const small = new Set([
  ...sets.retro,
  ...sets.radios,
  ...sets.groceries,
  // Of a room over the shops one still sees walls, curtains, bed and lamp.
  ...["kitchenette", "chabudai", "zabuton", "clothes_rail", "desk", "sewing"],
  ...["books", "fan", "vents_wall", "meter_row", "tiles_spare", "hanger"],
]);
export const goneOf = (name) => (small.has(name) ? 42 : Infinity);
export const twinOf = (name) => {
  const twin = nearer[name]
    ? name + "_far"
    : name.replace(/^(.*)_([a-z])$/, "$1_far_$2");
  return twin !== name && kindOf.has(twin) ? twin : null;
};
// Kind, x, y, z, turn, scale, how far it leans along x and z, chance, and how
// much longer it is made along its own x, as a cable between two poles. Then the
// light of its own house (houselight.mjs): three colours, and the way to it.
export const STRIDE = 16;
const DARK = [0, 0, 0, 0, 0, 0];

// A file of tools/props.py: arrays that point into the buffer.
export function unpackSet(buffer) {
  const size = new Uint32Array(buffer, 0, 1)[0],
    {
      names,
      sizes,
      unit = 1e-4,
      tinted,
    } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  let at = 4 + size;
  const take = (Kind, n) => {
    const a = new Kind(buffer, at, n);
    at += (a.byteLength + 3) & ~3;
    return a;
  };
  return Object.fromEntries(
    sizes.map(([n, m], i) => [
      names[i],
      {
        position: Float32Array.from(take(Int16Array, 3 * n), (v) => v * unit),
        uv: take(Uint16Array, 2 * n),
        normal: take(Int8Array, 4 * n),
        index: take(Uint16Array, m),
        tint: tinted ? take(Uint8Array, 4 * n) : null,
      },
    ]),
  );
}

// What somebody plants around a stair on a dry coast: size, and half its width.
const bed = {
  agave_americana: [0.75, 0.55],
  agave_attenuata: [0.8, 0.5],
  aloe: [0.85, 0.5],
  echium: [0.9, 0.5],
  rosemary: [0.8, 0.55],
  grass: [1, 0.35],
  mat_magenta: [1, 0.55],
  mat_silver: [1, 0.5],
  mat_grass: [1.1, 0.45],
  ceanothus: [1, 0.55],
  cushion_shrub: [1, 0.45],
  daisies: [1, 0.38],
};
// Few kinds, each in a drift some metres long, as a gardener lays them: low by
// the steps, taller behind, and on a wall only what hangs or holds on.
const drifts = {
  border: ["mat_grass", "mat_magenta", "mat_silver", "daisies", "mat_magenta"],
  slope: ["cushion_shrub", "ceanothus", "mat_silver", "rosemary", "mat_grass"],
  wall: ["rosemary", "mat_silver", "mat_magenta", "mat_silver", "rosemary"],
};
// The one that stands alone in a drift, and gives it a height.
const accents = ["echium", "agave_americana", "aloe", "agave_attenuata"];

// What a stair is dressed with: planters hung on the open sides of its
// landings, outside the rail, and one thing to stop at on each landing.
function dress(stair, ground, put, light) {
  const list = pieces(stair),
    rests = list.filter((p) => p.rest != null);
  rests.forEach((p, i) => {
    const { ux, uz, half, wide, y0: y } = p,
      // u along the way, v to its side.
      at = (u, v) => [p.x + ux * u - uz * v, p.z + uz * u + ux * v],
      ways = [rests[i - 1], rests[i + 1]].flatMap((q) => {
        if (!q) return [];
        const l = hypot(q.x - p.x, q.z - p.z);
        return [[(q.x - p.x) / l, (q.z - p.z) / l]];
      });
    const sides = [
      [1, 0, half, wide],
      [-1, 0, half, wide],
      [0, 1, wide, half],
      [0, -1, wide, half],
    ].flatMap(([u, v, far, room]) => {
      const nx = ux * u - uz * v,
        nz = uz * u + ux * v,
        [x, z] = at(u * far, v * far);
      if (ways.some(([a, b]) => a * nx + b * nz > 0.6)) return [];
      // Nothing hangs where the rock already stands.
      if (y - ground(x + 0.35 * nx, z + 0.35 * nz) < 0.7) return [];
      return [{ nx, nz, x, z, room }];
    });
    sides.forEach(({ nx, nz, x, z, room }, k) => {
      const kinds = ["trough_corten_a", "trough_board", "trough_corten_b"],
        n = max(1, floor((2 * room) / 1.42));
      for (let j = 0; j < n; j++) {
        const t = (j - (n - 1) / 2) * 1.44;
        put(
          kinds[(i + 2 * k + j) % 3],
          x + 0.045 * nx - nz * t,
          y,
          z + 0.045 * nz + nx * t,
          atan2(nx, nz),
          1,
          0,
          0,
          ((i * 7 + k * 3 + j) % 10) / 10,
        );
      }
    });
    if (!sides.length) return;
    // The corner between two open sides, or the middle of the only one.
    const [a, b = a] = sides,
      last = i === rests.length - 1,
      inset = (d) => [
        a === b
          ? a.x - d * a.nx
          : p.x + (a.x - p.x) + (b.x - p.x) - d * (a.nx + b.nx),
        a === b
          ? a.z - d * a.nz
          : p.z + (a.z - p.z) + (b.z - p.z) - d * (a.nz + b.nz),
      ];
    if (last) {
      put("fire_bowl", p.x, y, p.z, 0.4);
      light.put("fire", p.x, y + 0.5, p.z);
      put(
        "slab_bench",
        a.x - 0.4 * a.nx,
        y,
        a.z - 0.4 * a.nz,
        atan2(a.nx, a.nz),
      );
    } else if (i % 2) {
      const [x, z] = inset(0.46);
      put("pot_tall", x, y, z, i, 0.82);
      put("agave_attenuata", x, y + 0.7, z, 2 * i, 0.62);
    } else {
      const [x, z] = inset(0.2);
      put("garden_lantern", x, y, z, i);
      light.put("lantern", x, y + 0.36, z);
    }
  });
}

// Slow hills of chance between 0 and 1, one to a unit.
function cloud(x, z, seed) {
  const i = floor(x),
    j = floor(z),
    ease = (t) => t * t * (3 - 2 * t),
    a = ease(x - i),
    b = ease(z - j),
    of = (u, v) => (hashCell(u, v, seed) % 1000) / 1000;
  return (
    (of(i, j) * (1 - a) + of(i + 1, j) * a) * (1 - b) +
    (of(i, j + 1) * (1 - a) + of(i + 1, j + 1) * a) * b
  );
}

const at = (world, x, y, z) => {
  const [a, b] = world(x, z);
  return [a, y, b];
};

export function setOut(s, district, surfaceAt, foot, standing = []) {
  const out = [],
    light = lamps();
  const put = (
    name,
    x,
    y,
    z,
    turn,
    scale = 1,
    ex = 0,
    ez = 0,
    chance = 0.5,
    long = 1,
    ...lamp
  ) =>
    out.push(
      ...[kindOf.get(name), x, y, z, turn, scale, ex, ez, chance, long],
      ...(lamp.length ? lamp : DARK),
    );
  // What the streets have already found a place for.
  for (const thing of standing) {
    put(...thing);
    const [name, x, y, z, , scale = 1] = thing,
      fire = burning[name];
    if (fire)
      light.put(fire[0], x, y + fire[1] * scale, z, fire[2], !inCave(s, x, z));
  }
  for (const { h, y } of district) {
    if (h.stair || h.style !== 6) continue;
    const { world } = frame(h),
      [cx, cz] = world(0, 0),
      [ax, az] = world(0, 1),
      yaw = atan2(ax - cx, az - cz);
    belongings(h).forEach(([name, x, up, z, turn = 0, scale = 1], i) => {
      const [a, b] = world(x, z);
      if (name === "lantern") light.put("lantern", a, y + up + 0.2, b);
      if (name === "fire_table")
        for (const u of [-0.5, 0, 0.5])
          light.put("fire", ...at(world, x + u, y + up + 0.62, z));
      if (name === "olive" || name === "agave_attenuata")
        light.put("spot", ...at(world, x - 0.1, y + up + 0.12, z + 0.34));
      put(
        name,
        a,
        y + up,
        b,
        yaw + turn,
        scale,
        0,
        0,
        (hashCell(i, h.id, 5) % 1000) / 1000,
      );
    });
  }
  // Beds along a stair, in the pockets of the rock.
  const scan = rockOf(s)?.scan,
    amount = (s.growth ?? 0) / 100;
  if (scan && amount > 0.02) {
    const p = plate(s),
      on = onStairs(s.stairs),
      taken = [],
      shrubs = [],
      homes = (s.houses ?? []).map((h) => ({ h, q: frame(h) }));
    // Walls, terrace and the shade under the pool.
    const built = (x, z, r) =>
      homes.some(({ h, q }) => {
        const [a, b] = q.local(x, z);
        return (
          (Math.abs(a) < h.w / 2 + r && Math.abs(b) < h.d / 2 + r) ||
          (h.style === 6 &&
            a > reach[0] - r &&
            a < reach[1] + r &&
            b > reach[2] - r &&
            b < reach[3] + r)
        );
      });
    const edge = (axis, way) =>
      way *
      max(
        ...s.stairs.flatMap(({ points }) => points.map((q) => way * q[axis])),
      );
    const cell = 0.5,
      far = 5.5;
    if (s.stairs?.length)
      for (
        let i = floor((edge(0, -1) - far) / cell);
        i * cell < edge(0, 1) + far;
        i++
      )
        for (
          let j = floor((edge(2, -1) - far) / cell);
          j * cell < edge(2, 1) + far;
          j++
        ) {
          const r = (q) => (hashCell(i, j, s.seed + 31 * q) % 1000) / 1000,
            x = (i + r(0)) * cell,
            z = (j + r(1)) * cell;
          if (!on(x, z, far) || p.margin(x, z) < 0.6) continue;
          const near = on(x, z, 2.4),
            y = surfaceAt(x, z),
            e = 0.35,
            ex = (surfaceAt(x + e, z) - surfaceAt(x - e, z)) / (2 * e),
            ez = (surfaceAt(x, z + e) - surfaceAt(x, z - e)) / (2 * e),
            steep = hypot(ex, ez);
          if (steep > 4.5 || y < s.level + 2.2) continue;
          // Earth gathers where the ground is hollow, and on the ledges: there
          // the plants close up, and the bare rock stays bare.
          const g = 0.7,
            hollow =
              (surfaceAt(x + g, z) +
                surfaceAt(x - g, z) +
                surfaceAt(x, z + g) +
                surfaceAt(x, z - g)) /
                4 -
              y,
            soil = max(0, Math.min(1, 0.35 + 2.4 * hollow)),
            // Plants keep each other company: thick clumps, bare rock between.
            clump = cloud(x / 1.9, z / 1.9, s.seed + 11) + 0.25 * soil,
            thick = max(0, Math.min(1, (clump - 0.44) / 0.14));
          if (r(2) > (0.05 + 0.95 * thick) * (near ? 1 : 0.8) * amount)
            continue;
          const drift = (list) => {
              const u = x + z + 0.9 * Math.sin(0.8 * z),
                v = x - z + 0.9 * Math.sin(0.7 * x);
              return list[
                hashCell(floor(u / 3.6), floor(v / 3.6), s.seed + 7) %
                  list.length
              ];
            },
            alone = steep < 1.25 && r(4) > 0.93;
          const name = alone
              ? accents[floor(accents.length * r(5))]
              : drift(
                  steep > 1.25
                    ? drifts.wall
                    : on(x, z, 1.1)
                      ? drifts.border
                      : drifts.slope,
                ),
            [size, wide] = bed[name],
            scale =
              size * (0.62 + 0.6 * r(6) * r(6) + 0.2 * soil + (near ? 0.1 : 0)),
            radius = wide * scale;
          if (on(x, z, 0.7 * radius) || built(x, z, 0.3)) continue;
          // Neighbours of a drift grow into each other.
          if (
            taken.some(([a, b, c]) => hypot(a - x, b - z) < 0.4 * (c + radius))
          )
            continue;
          taken.push([x, z, radius]);
          // Rosemary falls downhill; the others turn as they like.
          const turn = /rosemary|mat_|daisies/.test(name)
              ? atan2(-ex, -ez)
              : 2 * PI * r(7),
            // A mat lies on the rock, a shrub turns up towards the light.
            flat = /mat_|daisies/.test(name),
            k = flat ? 1 : Math.min(0.35, 0.5 / (steep || 1)),
            lean = (v) => -k * v;
          put(
            name,
            x,
            y - (flat ? 0.03 * hypot(1, steep) : 0.07 + 0.09 * steep) * scale,
            z,
            turn,
            scale,
            lean(ex),
            lean(ez),
            r(8),
          );
          foot?.(x, z, 0.2 + 0.8 * radius, 0.7);
          if (near && radius > 0.27 && name !== "grass")
            shrubs.push([x, y, z, radius]);
        }
    // A spot at the foot of the finest shrubs, on the side of the steps.
    const lit = [];
    for (const [x, y, z, r] of shrubs.sort((a, b) => b[3] - a[3])) {
      if (lit.length >= 16) break;
      if (lit.some(([a, b]) => hypot(a - x, b - z) < 2.1)) continue;
      lit.push([x, z]);
      let best = null;
      for (const p of s.stairs.flatMap(pieces)) {
        const d = hypot(p.x - x, p.z - z);
        if (!best || d < best.d) best = { d, p };
      }
      const e = (0.75 * r + 0.12) / max(0.1, best.d),
        a = x + e * (best.p.x - x),
        b = z + e * (best.p.z - z);
      light.put("spot", a, max(surfaceAt(a, b), y) + 0.14, b);
    }
  }
  for (const stair of s.stairs ?? []) dress(stair, surfaceAt, put, light);
  for (const stair of s.stairs ?? [])
    if (stair.lit !== 0)
      for (const p of pieces(stair))
        if (p.steps)
          for (const u of [-0.55, 0.55])
            light.put(
              "step",
              p.x + p.ux * u * p.half,
              (p.y0 + p.y1) / 2 + ((p.y1 - p.y0) / 2) * u + 0.3,
              p.z + p.uz * u * p.half,
            );
  return {
    props: out.length ? new Float32Array(out) : null,
    lamps: light.data,
  };
}
