// A wooden house of a Finnish suburb, after those built for the veterans in the
// forties: nearly square, one floor and a half, boards laid flat and painted,
// a steep roof with its ridge from front to back, the chimney in the middle of
// it, and a small glazed porch that keeps the cold out of the hall. It stands
// on a high foot of concrete, above the snow.
import { MAT } from "./joinery.mjs";
import { USES, scatter } from "./rooms.mjs";
import { dimensionsOf } from "../streets/stature.mjs";
const { PI, floor, hypot, max } = Math;

// How high the floor stands over the ground at the door.
export const FOOT = 0.72;
// The porch: wide, deep, and how high its walls are.
export const PORCH = { w: 2.7, d: 1.9, h: 2.28 };
const paints = [0x2f4636, 0x8c3a2b, 0xc99a45, 0x8f9a9c, 0xd9d3c0];
const white = 0xe4e1d8,
  cement = 0x8d8b86,
  sheet = 0x3a3d40,
  soffit = 0xcfcbc0;

export function talo(g, h) {
  const { w, d } = h,
    { walls } = dimensionsOf(h),
    a = w / 2,
    b = d / 2,
    paint = h.paint ?? paints[h.finish || 0],
    dice = (...n) => scatter(h.variant, h.id, ...n),
    ridge = walls + a,
    dark = (...n) => dice(...n, 71);
  const list = USES.talo,
    room = (k, y = 0.9) => ({
      layer: list[floor(dice(k, 5) * list.length)],
      width: 4.2,
      seed: dark(k),
      y,
    });

  // Boards in the plane z, from the outline of a wall to its openings.
  const board = (z, at, q, m = MAT.siding, col = paint) =>
    g.face(...q.map(([u, y]) => [u, y, z]), m, col, {
      id: dice(at, 3),
      mapAt: q.map(([u, y]) => [u + 7.3 * at + 40, y + 20]),
    });
  function wall(z, at, half, top, holes, slope = 0) {
    // half: of the wall at a height; above `top` it narrows by `slope`.
    const reach = (y) => half - max(0, y - top) * slope,
      levels = [
        0,
        ...new Set(holes.flatMap((o) => [o.y, o.y + o.h])),
        top,
        ...(slope ? [top + half / slope] : []),
      ].sort((p, q) => p - q);
    for (let i = 1; i < levels.length; i++) {
      const y0 = levels[i - 1],
        y1 = levels[i];
      if (y1 - y0 < 1e-3) continue;
      const open = holes
        .filter((o) => o.y < y1 - 1e-3 && o.y + o.h > y0 + 1e-3)
        .sort((p, q) => p.u - q.u);
      let l0 = -reach(y0),
        l1 = -reach(y1);
      for (const o of open) {
        const e = o.u - o.w / 2;
        board(z, at, [
          [l0, y0],
          [e, y0],
          [e, y1],
          [l1, y1],
        ]);
        l0 = l1 = o.u + o.w / 2;
      }
      const r0 = reach(y0),
        r1 = reach(y1);
      if (r1 - l1 < 1e-3)
        g.face([l0, y0, z], [r0, y0, z], [r1, y1, z], null, MAT.siding, paint, {
          id: dice(at, 3),
          mapAt: [
            [l0, y0],
            [r0, y0],
            [r1, y1],
          ].map(([u, y]) => [u + 7.3 * at + 40, y + 20]),
        });
      else
        board(z, at, [
          [l0, y0],
          [r0, y0],
          [r1, y1],
          [l1, y1],
        ]);
    }
    for (const o of holes) fill(z, o);
  }
  // A window is an object whose panes are left to us.
  function fill(z, o) {
    g.object(o.name, o.u, o.y, z, 0, 1, dice(round2(o.u), round2(o.y), 9));
    const i = 0.05;
    g.face(
      [o.u - o.w / 2 + i, o.y + i, z - 0.07],
      [o.u + o.w / 2 - i, o.y + i, z - 0.07],
      [o.u + o.w / 2 - i, o.y + o.h - i, z - 0.07],
      [o.u - o.w / 2 + i, o.y + o.h - i, z - 0.07],
      MAT.glass,
      0xa7bab5,
      { id: dark(o.k), room: o.room ?? room(o.k) },
    );
  }
  const round2 = (v) => Math.round(v * 100);
  const big = (k) => ({
      name: "talo_window_" + "ab"[floor(2 * dice(k, 21))],
      w: 1.5,
      h: 1.3,
      k,
    }),
    mid = (k) => ({
      name: "talo_window_" + "cd"[floor(2 * dice(k, 21))],
      w: 1.1,
      h: 1.25,
      k,
    }),
    small = (k) => ({ name: "talo_window_small_a", w: 0.55, h: 0.6, k }),
    door = (k) => ({
      name: "talo_door_" + "ab"[floor(2 * dice(1, 27))],
      w: 0.95,
      h: 2.05,
      k,
      y: 0.02,
      u: 0,
    });

  // The foot, with a small vent here and there.
  g.box(0, -0.6, 0, w - 0.1, 1.24, d - 0.1, MAT.concrete, cement);

  // Front and back carry the gable. The porch stands against the front, to one
  // side of the middle.
  const aside = (dice(33) < 0.5 ? -1 : 1) * (a - PORCH.w / 2 - 0.5),
    other = -Math.sign(aside) * (a * 0.44);
  const fronts = [
    [
      { ...big(1), u: other, y: 0.95 },
      { ...mid(2), u: 0, y: walls + 0.1 },
    ],
    [
      { ...mid(3), u: -a * 0.46, y: 0.95 },
      { ...mid(4), u: a * 0.42, y: 0.95 },
      { ...mid(5), u: 0, y: walls + 0.1 },
    ],
  ];
  const sides = [
    [
      { ...big(6), u: -b * 0.42, y: 0.95 },
      { ...mid(7), u: b * 0.46, y: 0.95 },
    ],
    [
      { ...small(8), u: -b * 0.5, y: 1.5 },
      { ...big(9), u: b * 0.34, y: 0.95 },
    ],
  ];
  for (const s of [0, 1]) {
    g.at(0, 0, 0, s * PI, () => {
      wall(b, s, a, walls, fronts[s], 1);
      for (const e of [-1, 1])
        g.box(
          e * (a - 0.05),
          walls / 2,
          b + 0.012,
          0.13,
          walls,
          0.03,
          MAT.wood,
          white,
        );
      // The board that hides the edge of the floor and lets the drops fall.
      g.box(0, 0.02, b + 0.02, w + 0.06, 0.1, 0.05, MAT.wood, white);
    });
    g.at(0, 0, 0, PI / 2 + s * PI, () => {
      wall(a, 2 + s, b, walls, sides[s]);
      for (const e of [-1, 1])
        g.box(
          e * (b - 0.05),
          walls / 2,
          a + 0.012,
          0.13,
          walls,
          0.03,
          MAT.wood,
          white,
        );
      g.box(0, 0.02, a + 0.02, d + 0.06, 0.1, 0.05, MAT.wood, white);
    });
  }
  roof(a, b, walls, 0.48, 0.42, 1, 0);

  // Everything that stands on the roof or hangs from it.
  const brick = h.finish !== 0;
  g.object(
    brick ? "chimney_brick_a" : "chimney_metal_a",
    0,
    ridge - 0.1,
    -b * 0.16,
    0,
    1,
    dice(41),
  );
  const climb = Math.sign(aside) || 1;
  // A ladder of two lengths, flat on the slope.
  for (let i = 0; i < 2; i++) hung(climb, 0.35 + i * 1.98);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      if (dice(e, i, 43) < 0.62)
        g.object(
          "icicles_" + "ab"[i % 2],
          e * (a + 0.5),
          walls - 0.47,
          (i - 1.5) * (d / 4.4),
          (e * PI) / 2,
          0.75 + 0.5 * dice(e, i, 47),
          dice(e, i),
        );
    for (let y = 0; y < walls - 1.2; y += 1.99)
      g.object(
        "downpipe_snow_a",
        e * (a - 0.16),
        y - 0.5,
        b + 0.02,
        0,
        1,
        dice(e, 53),
      );
  }
  porch(aside);
  return;

  // Rungs on the slope: boxes, because an object cannot lie on its back.
  function hung(e, from) {
    const at = (t, u, up) => [
      e * (a + 0.44 - t * Math.SQRT1_2 - up * -Math.SQRT1_2),
      walls - 0.44 + t * Math.SQRT1_2 + up * Math.SQRT1_2 + 0.06,
      -b * 0.16 + u,
    ];
    for (const u of [-0.2, 0.2])
      g.rod(
        at(from, u, 0.27),
        at(from + 1.98, u, 0.27),
        0.035,
        MAT.metal,
        sheet,
      );
    for (let t = from + 0.15; t < from + 1.95; t += 0.33)
      g.rod(at(t, -0.2, 0.27), at(t, 0.2, 0.27), 0.025, MAT.metal, sheet);
  }

  // Two slopes at forty-five degrees over a box `a` by `b`, from height `y`.
  function roof(a, b, y, over, beyond, load, z) {
    const e = a + over,
      l = b + beyond,
      low = y - over + 0.1,
      high = y + a + 0.1,
      t = 0.1,
      long = hypot(e, high - low);
    for (const s of [1, -1])
      g.at(0, 0, z, s > 0 ? PI / 2 : -PI / 2, () => {
        const id = dice(s + 2, a, 61);
        g.face(
          [-l, low, e],
          [l, low, e],
          [l, high, 0],
          [-l, high, 0],
          MAT.tin,
          sheet,
          {
            id,
            mapAt: [
              [-l, 0],
              [l, 0],
              [l, long],
              [-l, long],
            ],
          },
        );
        g.face(
          [l, low - t, e],
          [-l, low - t, e],
          [-l, high - t, 0],
          [l, high - t, 0],
          MAT.wood,
          soffit,
        );
        g.face(
          [-l, low - t - 0.05, e],
          [l, low - t - 0.05, e],
          [l, low, e],
          [-l, low, e],
          MAT.wood,
          white,
        );
        // The boards along the gable, a hand high.
        for (const x of [-l, l]) {
          const q = [
            [x, low - t - 0.1, e],
            [x, low + 0.01, e],
            [x, high + 0.01, 0],
            [x, high - t - 0.1, 0],
          ];
          g.face(...(x < 0 ? q : [...q].reverse()), MAT.wood, white);
          g.face(
            ...(x < 0 ? [...q].reverse() : q).map(([u, v, w]) => [
              u - Math.sign(u) * 0.03,
              v,
              w,
            ]),
            MAT.wood,
            white,
          );
        }
        g.pitch([-l, low, e], [l, low, e], [-l, high, 0], load);
      });
  }

  function porch(u) {
    const { w, d, h: tall } = PORCH,
      p = w / 2,
      q = d / 2,
      z = b + q;
    g.at(u, 0, z, 0, () => {
      g.box(0, -0.62, 0, w - 0.08, 1.24, d, MAT.concrete, cement);
      const hall = { layer: list[0], width: 4.2, seed: 0.5, y: 0.9 };
      const pane = (k, at) => ({
        name: "porch_window_" + "ab"[k % 2],
        w: 0.8,
        h: 1.1,
        k: 20 + k,
        y: 0.92,
        u: at,
        room: hall,
      });
      wall(q, 5, p, tall, [{ ...door(25), u: 0.62 }, pane(0, -0.62)], 1);
      for (const s of [-1, 1])
        g.at(0, 0, 0, (s * PI) / 2, () => {
          wall(p, 6 + s, q, tall, [pane(1 + s, 0)]);
          g.box(
            s * (q - 0.05),
            tall / 2,
            p + 0.012,
            0.12,
            tall,
            0.03,
            MAT.wood,
            white,
          );
        });
      for (const s of [-1, 1])
        g.box(
          s * (p - 0.05),
          tall / 2,
          q + 0.012,
          0.12,
          tall,
          0.03,
          MAT.wood,
          white,
        );
      g.object(
        "porch_steps_" + (dice(77) < 0.5 ? "a" : "b"),
        0.62,
        0,
        q,
        0,
        1,
        dice(79),
      );
      g.object("wall_lamp_a", 0.02, 1.78, q, 0, 1, 0.5);
      g.object("icicles_a", -p - 0.28, tall - 0.2, 0.1, -PI / 2, 0.7, 0.3);
      // Its own small roof dies into the front of the house.
      roof(p, q, tall, 0.28, 0.2, 0.8, 0);
    });
  }
}
// Where the steps of the porch touch the ground, in the axes of the house.
export function doorstep(h) {
  const a = h.w / 2,
    dice = (...n) => scatter(h.variant, h.id, ...n),
    aside = (dice(33) < 0.5 ? -1 : 1) * (a - PORCH.w / 2 - 0.5);
  return [aside + 0.62, h.d / 2 + PORCH.d + 1.05];
}
