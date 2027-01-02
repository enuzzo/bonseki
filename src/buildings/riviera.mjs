// A tower house of the Ligurian coast, after those of Riomaggiore: one room or
// two to a floor, four to six floors, painted plaster bleached by salt, green
// shutters, a slate roof or a terrace for the washing, and a foot of mortared
// stone that goes down until it finds the rock. Neighbours lean on each other,
// so a wall only opens where there is air in front of it.
import { MAT } from "./joinery.mjs";
import { rooms, scatter } from "./rooms.mjs";
import { frame } from "../streets/lot.mjs";
import { dimensionsOf } from "../streets/stature.mjs";
import { AWAKE, awake } from "../props/things.mjs";
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin, tan } = Math;

// Read on photographs of the village in an even light.
const paints = [
  // By chance: the mixture of the whole village.
  [
    0xdcc086, 0xd99a86, 0xe0b76a, 0xe6d3a8, 0xd8a39a, 0xd37149, 0xe3c48f,
    0xcf8f7c, 0xe2cf9a, 0xdba35c,
  ],
  [0xe6dfd0, 0xdcd5c6, 0xe8e0cb],
  [0xa94e3e, 0xbd6249, 0xc4734e],
  [0xb9b0a2, 0xa9a193],
  [0xc3cba6, 0xb7c4a8],
];
const band = 0xe9e3d6,
  render = 0x9d978c,
  slate = 0x7d766b,
  clay = 0x9c6f5e,
  masonry = 0x9a9284,
  iron = 0x2f3634,
  night = 0x14181a;
const pitch = tan((21 * PI) / 180),
  eaves = 0.34;

// What stands around: the ground along the four sides, and the neighbours, in
// the axes of the house and above its floor.
const samples = 9;
export function surroundings(h, base, at, others) {
  const { world, local, phi } = frame(h),
    near = [],
    ground = [0, 1, 2, 3].map((side) => {
      const [half, deep] = side % 2 ? [h.d / 2, h.w / 2] : [h.w / 2, h.d / 2],
        c = [1, 0, -1, 0][side],
        s = [0, 1, 0, -1][side];
      return Array.from({ length: samples }, (_, i) => {
        const u = ((2 * i) / (samples - 1) - 1) * half,
          out = deep + 0.25;
        return (
          round(20 * (at(...world(u * c + out * s, out * c - u * s)) - base)) /
          20
        );
      });
    });
  for (const { h: o, base: y } of others) {
    if (o.id === h.id || hypot(o.x - h.x, o.z - h.z) > 16) continue;
    near.push(
      [
        ...local(o.x, o.z),
        (o.angle * PI) / 180 - phi,
        o.w / 2,
        o.d / 2,
        y - base,
        y - base + dimensionsOf(o).walls + 0.9,
      ].map((v) => round(100 * v) / 100),
    );
  }
  return { ground, near };
}

// The roof a house wears: 1 terrace, 2 slate, 3 red tiles.
export const roofOf = (h) =>
  h.roof ?? [2, 1, 2, 1, 2, 3, 1, 2, 1, 3][floor(10 * scatter(h.variant, 61))];

export function riviera(g, h, site) {
  const { w, d, floors } = h,
    { level, walls } = dimensionsOf(h),
    dice = (...n) => scatter(h.variant, h.id, ...n),
    shades = paints[h.finish || 0],
    paint = h.paint ?? shades[(h.variant - 1) % shades.length],
    roof = roofOf(h),
    terrace = roof === 1,
    top = walls + (terrace ? 0.95 : 0),
    // Where rain begins to run.
    crown = terrace ? top : walls + (min(w, d) / 2) * pitch,
    grand = h.trim ? h.trim === 4 : h.finish === 2 && h.variant % 3 === 1,
    // How the years have treated it: 0 looked after, 3 poor.
    wear = h.trim === 4 ? 0 : [1, 1, 2, 1, 0, 1, 2, 3][floor(8 * dice(151))],
    // A foot of bare grey render, where people brush past.
    plinth = h.trim === 4 || dice(157) < 0.3 ? 0 : 0.7 + 0.6 * dice(163),
    bands = h.trim ? h.trim > 2 : grand || dice(1) < 0.28,
    framed = h.trim ? h.trim > 1 : bands || dice(2) < 0.5,
    { ground, near } = site.around ?? {
      ground: [0, 1, 2, 3].map(() => Array(samples).fill(-0.16)),
      near: [],
    };
  const open = (x, y, z) =>
    !near.some(([a, b, turn, p, q, low, high]) => {
      if (y < low - 0.4 || y > high) return false;
      const c = cos(turn),
        s = sin(turn),
        u = (x - a) * c - (z - b) * s,
        v = (x - a) * s + (z - b) * c;
      return abs(u) < p && abs(v) < q;
    });
  const clear = (side, u, deep, y, far = 0.7) => {
    const c = [1, 0, -1, 0][side],
      s = [0, 1, 0, -1][side],
      out = deep + far;
    return open(u * c + out * s, y, out * c - u * s);
  };
  const soil = (side, u, half) => {
    const t = ((u / half + 1) / 2) * (samples - 1),
      i = max(0, min(samples - 2, floor(t))),
      f = max(0, min(1, t - i));
    return ground[side][i] * (1 - f) + ground[side][i + 1] * f;
  };

  const lowest = min(...ground.flat());
  for (let side = 0; side < 4; side++) {
    const [half, deep] = side % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
    g.at(0, 0, 0, side * (PI / 2), () => {
      facade(side, half, deep);
      foot(side, half, deep);
    });
  }
  if (terrace) flat();
  else pitched();
  hearths();
  return;

  // Every wall reads its own part of the photograph.
  function along(side) {
    return 40 + 17 * side + 3.1 * (h.variant % 9) + 7.3 * (h.id % 11);
  }

  // One flat piece of a wall, in metres along it and above the floor.
  function piece(z, u0, u1, y0, y1, side, m = MAT.riviera, col = paint) {
    if (u1 - u0 < 0.004 || y1 - y0 < 0.004) return;
    if (y0 < plinth && y1 > plinth) {
      piece(z, u0, u1, y0, plinth, side, m, col);
      return piece(z, u0, u1, plinth, y1, side, m, col);
    }
    if (y1 <= plinth) col = render;
    const shift = along(side);
    const at = (u, y) => [shift + u, y];
    g.face([u0, y0, z], [u1, y0, z], [u1, y1, z], [u0, y1, z], m, col, {
      id: crown + 100 * wear,
      mapAt: [at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)],
    });
  }

  function facade(side, half, deep) {
    const front = side === 0,
      // The great house on the harbour keeps its front in order.
      stately = front && h.trim === 4,
      n = stately
        ? 3
        : max(1, round((2 * half - 0.5) / (1.95 + 0.5 * dice(side, 3)))),
      step = (2 * half) / n;
    // Who lives behind each window of a floor.
    const homes = Array.from({ length: floors }, (_, f) => {
      const list = [];
      rooms(
        n,
        step,
        "coast",
        (...k) => dice(side, f, ...k),
        (first, span, room) => {
          for (let j = 0; j < span; j++)
            list[first + j] = {
              ...room,
              x: (j - (span - 1) / 2) * step,
              y: 0.95,
            };
        },
      );
      return list;
    });
    // A door opens where the street comes nearest to its step.
    const sunk = (j) => {
      const at = soil(side, step * (j + 0.5) - half, half);
      return at > 0.02 ? 3 * at : -at;
    };
    let door = front ? floor(dice(5) * n) : -1;
    if (front && !stately)
      for (let j = 0; j < n; j++) if (sunk(j) < sunk(door) - 0.12) door = j;
    const // Balconies hang one above the other, as the rooms do behind them.
      column = floor(dice(side, 167) * n),
      airy = !stately && dice(side, 173) < (front ? 0.85 : 0.4),
      wide = airy && n > 1 && 2 * half > 4.9 && dice(side, 179) < 0.6,
      pair = min(column, n - 2),
      hung = [];
    // A climber has its own stretch of wall, where no window opens low down.
    const green = climber(side, half, deep, n, step, door);
    for (let f = 0; f < floors; f++) {
      const y = f * level,
        end = f === floors - 1 ? top : y + level,
        holes = [];
      for (let j = 0; j < n; j++) {
        const u =
          step * (j + 0.5) -
          half +
          (stately ? 0 : (dice(side, j, 7) - 0.5) * 0.3 * (n > 1));
        if (stately && f === 0) {
          if (j < 2)
            holes.push({
              kind: "door",
              u: (j - 0.5) * 2.5,
              w: 1.4,
              low: 0.02,
              high: 2.45,
              arch: 1,
            });
          continue;
        }
        const k = dice(side, f, j, 11);
        if (f === 0 && j === door) {
          holes.push({ kind: "door", u, w: 1, low: 0.02, high: 2.18 });
          continue;
        }
        if (!clear(side, u, deep, y + 1.7)) continue;
        if (soil(side, u, half) > y + 0.85) continue;
        // The ground floor was for the boats, and many still open wide.
        if (
          f === 0 &&
          front &&
          step > 1.9 &&
          dice(j, 317) < 0.45 &&
          abs(soil(side, u, half)) < 0.3 &&
          clear(side, u, deep, 1, 1.2)
        ) {
          holes.push({
            kind: "door",
            u,
            w: 1.4,
            low: 0.02,
            high: 2.45,
            arch: 1,
          });
          continue;
        }
        if (k < 0.1 && !front && n > 1) continue;
        if (green && f < 2 && abs(u - green.u) < green.half) continue;
        // A wall that looks on a lane is mostly small windows.
        const narrow = !clear(side, u, deep, y + 1.7, 2.4);
        if (stately) {
          holes.push({
            kind: "window",
            u,
            w: 0.87,
            low: 0.95,
            high: 2.4,
            k,
            j,
          });
          continue;
        }
        const row =
          airy &&
          f > 0 &&
          dice(side, f, 181) < 0.72 &&
          clear(side, u, deep, y + 1, 1.4);
        if (wide && row && (j === pair || j === pair + 1)) {
          holes.push({
            kind: "balcony",
            u,
            w: 1.12,
            low: 0.05,
            high: 1.935,
            k,
            j,
          });
          if (j > pair) hung.push({ f, u: step * (pair + 1) - half, wide });
          continue;
        }
        if (row && !wide && j === column) {
          holes.push({
            kind: "balcony",
            u,
            w: 1.12,
            low: 0.05,
            high: 1.935,
            k,
            j,
          });
          hung.push({ f, u });
          continue;
        }
        if (k < (narrow ? 0.4 : 0.12) || (f === 0 && k < 0.35)) {
          holes.push({ kind: "small", u, w: 0.5, low: 1.35, high: 1.96 });
          continue;
        }
        holes.push({ kind: "window", u, w: 0.87, low: 0.95, high: 2.4, k, j });
      }
      // The plaster between the openings.
      let from = -half;
      for (const o of holes) {
        const a = o.u - o.w / 2,
          b = o.u + o.w / 2;
        piece(deep, from, a, y, end, side);
        piece(deep, a, b, y, y + o.low, side);
        piece(deep, a, b, y + o.high, end, side);
        from = b;
      }
      piece(deep, from, half, y, end, side);
      for (const o of holes) opening(o, f, y, side, deep, homes[f]);
      if (bands && f > 0)
        g.box(
          0,
          y - 0.02,
          deep + 0.012,
          2 * half + 0.05,
          0.13,
          0.024,
          MAT.plaster,
          band,
        );
    }
    for (const o of hung) balcony(o, side, half, deep);
    if (front) street(half, deep, door < 0 ? null : step * (door + 0.5) - half);
    // What the electric company has left, under a floor where nothing hangs.
    const bare = [1, 2, 3].find(
      (f) => f < floors && !hung.some((o) => o.f === f),
    );
    if (bare && !stately && 2 * half > 4.2 && dice(side, 191) < 0.6)
      if (clear(side, 0, deep, bare * level - 0.2, 0.3))
        g.object("cables_a", 0, bare * level - 0.17, deep, 0, 1, dice(193));
    if (grand)
      for (const s of [-1, 1])
        for (let j = 0; j * 0.36 < walls - 0.2; j++)
          g.box(
            s * (half - (j % 2 ? 0.16 : 0.24)),
            0.18 + j * 0.36,
            deep + 0.014,
            j % 2 ? 0.34 : 0.5,
            0.335,
            0.03,
            MAT.plaster,
            band,
          );
    // Rain comes down at one corner of the front, iron all the way.
    if (front || side === 2) {
      const u = (dice(side, 17) < 0.5 ? -1 : 1) * (half - 0.16);
      if (clear(side, u, deep, walls * 0.6, 0.2))
        for (let f = 0; f < floors; f++)
          g.object("downpipe_a", u, f * level, deep, 0, 1, dice(f, 19));
    }
  }

  function opening(o, f, y, side, deep, home) {
    const { u, w: wide } = o,
      low = y + o.low,
      high = y + o.high,
      a = u - wide / 2,
      b = u + wide / 2,
      chance = dice(side, f, round(u * 10), 23);
    if (o.kind === "door") {
      const kinds = ["portone_a", "portone_b", "portone_c", "portone_a"];
      g.object(
        o.arch ? "portone_d" : kinds[floor(4 * dice(29))],
        u,
        y,
        deep,
        0,
        1,
        chance,
      );
      back(a, b, low, high, deep - 0.24);
      if (o.arch) arched(u, high, deep, side);
      else steps(u, soil(side, u, side % 2 ? d / 2 : w / 2), deep);
      return;
    }
    if (o.kind === "small") {
      // Its iron and its stone frame come with it; the wall closes behind.
      g.object("small_window_a", u, low - 0.03, deep, 0, 1, chance);
      back(a, b, low, high, deep - 0.24);
      return;
    }
    // The thickness of the wall around the frame.
    const z = deep - 0.1;
    for (const [p, q, r, t] of [
      [
        [a, low, deep],
        [a, low, z],
        [a, high, z],
        [a, high, deep],
      ],
      [
        [b, low, z],
        [b, low, deep],
        [b, high, deep],
        [b, high, z],
      ],
      [
        [a, low, deep],
        [b, low, deep],
        [b, low, z],
        [a, low, z],
      ],
      [
        [a, high, z],
        [b, high, z],
        [b, high, deep],
        [a, high, deep],
      ],
    ])
      g.face(p, q, r, t, MAT.plaster, framed ? band : paint);
    back(a, b, low, high, deep - 0.235);
    const scale = o.kind === "balcony" ? 1.3 : 1;
    // Most are closed against the sun, as in any photograph of the village,
    // with the lower flaps pushed out to look down into the street.
    const leaves = ["a", "b", "c", "a", "d", "b", "e", "d"],
      brown = h.trim !== 4 && dice(197) < 0.16,
      shut = leaves[floor(8 * (o.k < 0.35 ? o.k / 0.35 : (o.k - 0.35) / 0.65))],
      kind = o.kind === "balcony" && shut === "e" ? "d" : shut,
      flung = kind === "d" || kind === "e";
    g.object(
      (brown && "abc".includes(kind) ? "persiana_brown_" : "persiana_") +
        (brown && "bc".includes(kind) ? "a" : kind),
      u,
      low,
      deep,
      0,
      scale,
      flung && awake(home?.[o.j]?.seed ?? chance) ? AWAKE + chance : chance,
    );
    if (flung) {
      // The room behind shows between the bars of the casement.
      const e = 0.35 * scale,
        zz = deep - 0.17 * scale;
      g.face(
        [u - e, low + 0.07 * scale, zz],
        [u + e, low + 0.07 * scale, zz],
        [u + e, low + 1.37 * scale, zz],
        [u - e, low + 1.37 * scale, zz],
        MAT.glass,
        0xa7bab5,
        { id: chance, room: { ...home?.[o.j], open: true } },
      );
    }
    // Moulded stucco for who could pay, a painted band for the others.
    const moulded =
      framed && h.trim !== 4 && o.kind === "window" && dice(331) < 0.5;
    if (moulded) g.object("frame_stucco_a", u, low, deep, 0, 1, chance);
    else if (framed) {
      const t = 0.11,
        m = MAT.plaster;
      for (const s of [-1, 1])
        g.box(
          u + s * (wide / 2 + t / 2),
          (low + high) / 2,
          deep + 0.01,
          t,
          high - low,
          0.02,
          m,
          band,
        );
      g.box(u, high + t / 2, deep + 0.012, wide + 2 * t, t, 0.024, m, band);
    }
    if (o.kind === "balcony") {
      return;
    }
    if (!moulded) g.object("sill", u, low - 0.055, deep, 0, 1, chance);
    if (f === 0 || kind === "e") return;
    const life = dice(side, f, o.j, 37);
    // Flowers where there is sun and somebody at home, linen where there is air.
    if (life < (side === 0 ? 0.52 : 0.26) && clear(side, u, deep, low, 0.4))
      g.object(
        "flower_box_" + "abac"[floor(4 * dice(side, f, o.j, 41))],
        u,
        low - (moulded ? 0.12 : 0.06),
        deep,
        0,
        1,
        chance,
      );
    else if (life > 0.84 && clear(side, u, deep, low, 1.3))
      g.object(
        "linen_arm_" + "abcab"[floor(5 * dice(side, f, o.j, 43))],
        u,
        low - 0.12,
        deep,
        0,
        1,
        chance,
      );
  }

  // The widest that the wall has room for, and never twice the same above.
  function balcony({ f, u, wide }, side, half, deep) {
    const room = half - abs(u),
      far = clear(side, u, deep, f * level + 0.5, 1.9),
      pick = floor(2 * dice(side, 199) + f) % 2,
      kind = wide
        ? room > 2.32
          ? ["long_a", "long_b"][pick]
          : ["long_b", "stone_a"][pick]
        : room > 1.65 && far && dice(side, f, 211) < 0.3
          ? "stone_a"
          : room > 1.22 && far
            ? ["mid_a", "mid_b"][pick]
            : "small_a";
    g.object(
      "balcony_" + kind,
      u,
      f * level + 0.03,
      deep,
      0,
      1,
      dice(side, f, 223),
    );
  }

  // Where a plant can climb: even ground at its foot, air, and sun.
  function climber(side, half, deep, n, step, door) {
    if (h.trim === 4 || side === 2 || n < 2 || dice(227) > 0.42) return null;
    if (side !== (dice(229) < 0.6 ? 0 : dice(233) < 0.5 ? 1 : 3)) return null;
    const j = door === 0 ? n - 1 : 0,
      u = step * (j + 0.5) - half;
    if (half - abs(u) < 0.9 || half < 2.1) return null;
    if (abs(soil(side, u, half)) > 0.35) return null;
    if (![1, 3, 5].every((y) => clear(side, u, deep, y, 0.6))) return null;
    g.object(
      dice(239) < 0.6 ? "bougain_a" : "climber_a",
      u,
      -0.05,
      deep,
      0,
      min(1, half / 2.1),
      dice(241),
    );
    return { u, half: 1.2 };
  }

  // What stands and hangs beside the door.
  function street(half, deep, u) {
    if (u == null || h.trim === 4) return;
    const s = u > 0 ? -1 : 1,
      near = (v) =>
        abs(v) < half - 0.1 &&
        abs(soil(0, v, half)) < 0.6 &&
        clear(0, v, deep, 0.5, 0.8);
    if (dice(251) < 0.7 && clear(0, u + s * 0.8, deep, 2.3, 0.9)) {
      g.object("lantern_a", u + s * 0.8, 2.35, deep, 0, 1, dice(257));
      g.source(u + s * 0.8, 2.2, deep + 0.6, 0xffc27a, 1.1, 3.4);
    }
    if (dice(263) < 0.5)
      g.object("meter_box_a", u - s * 0.86, 0.95, deep, 0, 1, dice(269));
    if (dice(271) < 0.9 && near(u + s * 1.5))
      g.object(
        dice(277) < 0.5 ? "pots_wall_a" : "pots_wall_b",
        u + s * 1.5,
        soil(0, u + s * 1.5, half),
        deep + 0.27,
        0,
        0.95,
        dice(281),
      );
    if (dice(283) < 0.3 && half - abs(u) > 1.35 && clear(0, u, deep, 2.6, 1.7))
      g.object(
        dice(293) < 0.6 ? "awning_a" : "awning_b",
        u,
        2.62,
        deep,
        0,
        1,
        dice(307),
      );
    else if (dice(311) < 0.25 && near(u) && half - abs(u) > 1.05)
      g.object("bougain_b", u, -0.05, deep, 0, 1, dice(313));
  }

  // Worn stone from the threshold down to a street that slopes.
  function steps(u, low, deep) {
    const n = min(5, round(-low / 0.17));
    for (let i = 0; i < n; i++) {
      const top = -0.02 - ((i + 0.0) * -low) / n,
        out = 0.34 + 0.29 * i,
        wide = 1.34 + 0.06 * dice(i, 353) + 0.05 * i;
      g.box(
        u + 0.03 * (dice(i, 359) - 0.5),
        (top + low - 0.25) / 2,
        deep + out / 2,
        wide,
        top - low + 0.25,
        out,
        MAT.coping,
        [0x8d877c, 0x979084, 0x837d74][floor(3 * dice(i, 367))],
      );
    }
  }

  // The wall comes down to the curve of an arched door.
  function arched(u, top, deep, side) {
    const r = 0.7,
      n = 10,
      shift = along(side),
      at = (i) => [
        u - r * cos((PI * i) / n),
        top - r + r * sin((PI * i) / n),
        deep,
      ];
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1),
        q = [a, b, [b[0], top, deep], [a[0], top, deep]];
      g.face(...q, MAT.riviera, paint, {
        id: crown + 100 * wear,
        mapAt: q.map(([x, y]) => [shift + x, y]),
      });
    }
  }

  // Nothing may be seen through the gaps around a frame.
  function back(a, b, low, high, z) {
    g.face(
      [a - 0.05, low - 0.05, z],
      [b + 0.05, low - 0.05, z],
      [b + 0.05, high + 0.05, z],
      [a - 0.05, high + 0.05, z],
      MAT.plaster,
      night,
    );
  }

  // Stone down to the rock, a little wider than the wall it carries.
  function foot(side, half, deep) {
    const low = min(...ground[side], lowest < -1.2 ? lowest : 0) - 0.6,
      z = deep + 0.07,
      e = half + 0.07,
      lean = min(0.5, -low * 0.035);
    const at = (u, y) => [30 + 11 * side + u, y];
    g.face(
      [-e - lean, low, z + lean],
      [e + lean, low, z + lean],
      [e, 0, z],
      [-e, 0, z],
      MAT.masonry,
      masonry,
      {
        id: -low,
        mapAt: [at(-e - lean, low), at(e + lean, low), at(e, 0), at(-e, 0)],
      },
    );
    g.face(
      [-e, 0, z],
      [e, 0, z],
      [half, 0.05, deep],
      [-half, 0.05, deep],
      MAT.masonry,
      masonry,
      {
        id: 1,
        mapAt: [at(-e, 0), at(e, 0), at(e, 0.1), at(-e, 0.1)],
      },
    );
  }

  // Two slopes along the longer side, with the plaster going up to the ridge.
  function pitched() {
    const turn = d > w,
      long = (turn ? d : w) / 2,
      span = (turn ? w : d) / 2,
      tiles = roof === 3,
      m = tiles ? MAT.pantile : MAT.slates,
      col = tiles ? clay : slate,
      rise = span * pitch,
      e = span + eaves,
      l = long + 0.16,
      low = walls - eaves * pitch + 0.06,
      high = walls + rise + 0.06,
      slope = hypot(e, high - low),
      thick = 0.07;
    g.at(0, 0, 0, turn ? PI / 2 : 0, () => {
      for (const s of [0, 1])
        g.at(0, 0, 0, s * PI, () => {
          const at = (u, v) => [19 * s + u + 30, v],
            id = dice(s, 43);
          g.face(
            [-l, low, e],
            [l, low, e],
            [l, high, 0],
            [-l, high, 0],
            m,
            col,
            {
              id,
              mapAt: [at(-l, 0), at(l, 0), at(l, slope), at(-l, slope)],
            },
          );
          // The edge of the slabs, and their underside.
          g.face(
            [-l, low - thick, e],
            [l, low - thick, e],
            [l, low, e],
            [-l, low, e],
            MAT.slate,
            col,
          );
          g.face(
            [l, low - thick, e],
            [-l, low - thick, e],
            [-l, high - thick, 0],
            [l, high - thick, 0],
            MAT.plaster,
            band,
          );
          for (const x of [-l, l]) {
            const q = [
              [x, low - thick, e],
              [x, low, e],
              [x, high, 0],
              [x, high - thick, 0],
            ];
            g.face(...(x < 0 ? q : q.reverse()), MAT.slate, col);
          }
          g.pitch([-l, low, e], [l, low, e], [-l, high, 0]);
          const n = max(1, round((2 * l) / 3));
          for (let j = 0; j < n; j++) {
            const x = ((j + 0.5) / n - 0.5) * 2 * l,
              stretch = (2 * l) / n / 3;
            g.object(
              "eave_gutter_a",
              x,
              low - 0.05,
              e + 0.09,
              0,
              1,
              dice(s, j, 47),
              stretch,
            );
            if (!s)
              g.object(
                "ridge_tiles_a",
                x,
                high - 0.02,
                0,
                0,
                1,
                dice(j, 53),
                stretch,
              );
          }
        });
      for (const s of [-1, 1]) {
        const shift = along((turn + s + 4) % 4);
        const q = [
          [s * long, walls, s * span],
          [s * long, walls, -s * span],
          [s * long, walls + rise, 0],
        ];
        g.face(...q, null, MAT.riviera, paint, {
          id: crown + 100 * wear,
          mapAt: [
            [shift - span, walls],
            [shift + span, walls],
            [shift, walls + rise],
          ],
        });
      }
    });
  }

  // A floor to live on in the evening: a parapet, iron rails, a pergola.
  function flat() {
    const y = walls + 0.06,
      wall = 0.16;
    g.box(0, walls, 0, w - 0.1, 0.12, d - 0.1, MAT.roofPaver, 0xa39a8b);
    g.pitch([-w / 2, y, d / 2], [w / 2, y, d / 2], [-w / 2, y, -d / 2], 0.9);
    const railed = dice(59) < 0.55;
    for (let side = 0; side < 4; side++) {
      const [half, deep] = side % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
      g.at(0, 0, 0, side * (PI / 2), () => {
        const t = walls + 0.95;
        // Inside and top of the parapet; its outside is the wall's.
        g.face(
          [half - wall, y, deep - wall],
          [-half + wall, y, deep - wall],
          [-half + wall, t, deep - wall],
          [half - wall, t, deep - wall],
          MAT.plaster,
          band,
        );
        g.box(
          0,
          t + 0.02,
          deep - wall / 2,
          2 * half + 0.06,
          0.05,
          wall + 0.08,
          MAT.coping,
          slate,
        );
        // What grows in the troughs up there falls over the edge.
        for (const s of [-1, 1])
          if (dice(side, s, 337) < 0.3 && half > 1.7)
            if (clear(side, s * (half - 1.05), deep, t - 0.5, 0.5))
              g.object(
                "hanging_a",
                s * (half - 1.05),
                t + 0.06,
                deep,
                0,
                1,
                dice(side, s, 347),
              );
        if (!railed) return;
        const n = ceil((2 * half) / 1.3);
        for (let i = 0; i < n; i++)
          g.box(
            half * ((2 * i) / n - 1) + 0.06,
            t + 0.3,
            deep - wall / 2,
            0.03,
            0.52,
            0.03,
            MAT.metal,
            iron,
          );
        for (const r of [0.28, 0.54])
          g.box(
            0,
            t + r,
            deep - wall / 2,
            2 * half - 0.1,
            0.03,
            0.03,
            MAT.metal,
            iron,
          );
      });
    }
    const roomy = w > 5.4 && d > 5.4,
      s = dice(61) < 0.5 ? 1 : -1;
    if (roomy && dice(67) < 0.55) {
      g.object("pergola_a", s * (w / 2 - 2.1), y, d / 2 - 1.7, 0, 1, dice(71));
      g.object(
        "terrace_set_a",
        s * (w / 2 - 2.1),
        y,
        d / 2 - 1.7,
        0,
        1,
        dice(73),
      );
    } else if (roomy)
      g.object(
        "terrace_set_a",
        s * (w / 2 - 1.8),
        y,
        d / 2 - 1.6,
        0.3,
        1,
        dice(73),
      );
    g.object("pots_row_a", -s * (w / 2 - 1.5), y, d / 2 - 0.45, 0, 1, dice(79));
    if (dice(83) < 0.5)
      g.object(
        "pots_row_a",
        -s * (w / 2 - 0.45),
        y,
        0.2,
        (-s * PI) / 2,
        1,
        dice(89),
      );
    // The stair comes up into a little room of its own.
    g.object(
      "dormer_a",
      -s * (w / 2 - 1.1),
      y + 0.5,
      -d / 2 + 1.15,
      0,
      1.25,
      dice(97),
    );
    if (dice(101) < 0.35)
      g.object(
        "tank_a",
        s * (w / 2 - 0.9),
        y + 0.45,
        -d / 2 + 0.95,
        0,
        0.9,
        dice(103),
      );
  }

  function hearths() {
    const n = 1 + (dice(107) < 0.5),
      kinds = ["chimney_a", "chimney_c", "chimney_wide"];
    for (let i = 0; i < n; i++) {
      const x = (i ? -1 : 1) * (w / 2 - 0.75) * (0.7 + 0.3 * dice(i, 109)),
        z = (dice(i, 113) < 0.5 ? -1 : 1) * d * 0.2;
      let y = walls + 0.5;
      if (!terrace) {
        const across = d > w ? abs(x) : abs(z),
          span = min(w, d) / 2;
        y = walls + 0.06 + (span - across) * pitch + 0.1;
      }
      g.object(
        kinds[floor(3 * dice(i, 127))],
        x,
        y,
        z,
        d > w ? PI / 2 : 0,
        1,
        dice(i, 131),
      );
    }
    if (dice(137) < 0.6) {
      const y = terrace ? walls + 0.5 : walls + 0.06 + (min(w, d) / 2) * pitch;
      g.object(
        "roof_antenna",
        terrace ? -w / 2 + 0.5 : d > w ? 0 : w * 0.2,
        y,
        terrace ? -d / 2 + 0.5 : d > w ? -d * 0.2 : 0,
        6 * dice(139),
        1,
        0.5,
      );
    }
    if (dice(149) < 0.3)
      g.object(
        "dish_a",
        w / 2 - 0.5,
        terrace ? walls + 0.5 : walls + 0.2,
        -d / 2 + 0.5,
        0.6,
        1,
        0.5,
      );
  }
}
