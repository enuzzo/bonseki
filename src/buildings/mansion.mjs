// A city apartment block of the kind that stands behind every Tokyo river:
// tiled walls, a balcony along the whole front, open galleries at the back, an
// outside stair, condensers, laundry, a water tank on the roof. The front is
// +Z. It fits any lot and any number of floors.
import { MAT } from "./joinery.mjs";
import { dimensionsOf } from "../streets/lot.mjs";
import { ROOMS, USES, scatter } from "./rooms.mjs";
const { min, max, round, floor, abs } = Math;

// Wall, balcony parapet, trim: one row for each of the five finishes.
const suits = [
  [0xd9d5ca, 0xe9e6de, 0x8f8b82, MAT.concrete],
  [0xcdb894, 0xdccdb0, 0x7d6c55, MAT.concrete],
  [0x8c5540, 0xc9b9a3, 0x5b4238, MAT.brick],
  [0x9a9d9e, 0xc9cccc, 0x4f5557, MAT.concrete],
  [0xc3c2b2, 0xe3e0d2, 0x74786c, MAT.concrete],
];
const ROOM_KITCHEN = ROOMS.indexOf("cucina"),
  ROOM_HALL = ROOMS.indexOf("corridoio");
const washing = [0xf2efe8, 0x8fa9c4, 0xd99a94, 0xf0e2b6, 0x5e7488, 0xe9e9ee];
const iron = 0x3c4042,
  sash = 0x5a5f61;

// Below .234 nobody is home, above .5 the blinds are down.
const evening = (g) =>
  g.random() < 0.46 ? 0.2 * g.random() : 0.3 + 0.7 * g.random();

export function mansion(g, h) {
  const { box, rod, at } = g;
  const { w, d, floors } = h,
    { level, walls } = dimensionsOf(h);
  const [wall, parapet, trim, skin] = suits[h.finish || 0];
  const pick = (list) => list[floor(g.random() * list.length)];
  const side = h.variant % 2 ? 1 : -1;
  const depth = 1.18, // balcony
    gallery = d > 6.5 ? 1.1 : 0.12;
  const front = d / 2 - depth,
    rear = -d / 2 + gallery,
    body = front - rear,
    mid = (front + rear) / 2;
  const stair = w > 6.4 ? 2.1 : 0;
  // A flat behind each opening. The draw is separate from the builder's own.
  const flat = (...key) => {
    const list = USES.flat;
    return list[
      floor(scatter(h.id ?? 0, h.variant ?? 0, ...key) * list.length)
    ];
  };
  const window = (x, y, z, W, H, id, room) => {
    g.face(
      [x - W / 2, y - H / 2, z],
      [x + W / 2, y - H / 2, z],
      [x + W / 2, y + H / 2, z],
      [x - W / 2, y + H / 2, z],
      MAT.glass,
      0xffffff,
      { id, room: { seed: id, ...room } },
    );
    for (const s of [-1, 1]) {
      box(x + (s * W) / 2, y, z + 0.02, 0.055, H + 0.05, 0.08, MAT.metal, sash);
      box(x, y + (s * H) / 2, z + 0.02, W, 0.055, 0.08, MAT.metal, sash);
    }
  };
  // One solid body: the openings sit just in front of it.
  box(0, walls / 2, mid, w - 0.06, walls, body, skin, wall);
  for (const s of [-1, 1])
    box(s * (w / 2 - 0.09), walls / 2, 0, 0.18, walls, d, skin, wall, 0.97);
  // A shallow joint at every floor, as poured and tiled in lifts.
  for (let f = 1; f <= floors; f++)
    for (const s of [-1, 1])
      box(s * (w / 2), f * level - 0.02, 0, 0.012, 0.035, d, MAT.metal, trim);

  const bays = max(1, round((w - 0.4) / 3.1)),
    bay = (w - 0.36) / bays;
  for (let f = 1; f < floors; f++) {
    const y = f * level;
    box(
      0,
      y - 0.075,
      front + depth / 2,
      w - 0.02,
      0.17,
      depth,
      MAT.concrete,
      parapet,
      0.92,
    );
    // Bars on some floors, a tiled parapet on the others, as on the river.
    const solid = h.variant % 3 !== 0;
    const z = d / 2 - 0.06;
    if (solid) {
      box(0, y + 0.5, z, w - 0.02, 0.98, 0.12, MAT.concrete, parapet);
      box(0, y + 1.09, z, w - 0.04, 0.045, 0.05, MAT.metal, iron);
      for (let i = 0; i <= bays * 2; i++)
        box(
          -w / 2 + 0.1 + ((w - 0.2) * i) / (bays * 2),
          y + 1.03,
          z,
          0.03,
          0.1,
          0.03,
          MAT.metal,
          iron,
        );
    } else {
      box(0, y + 1.07, z, w - 0.04, 0.05, 0.06, MAT.metal, iron);
      box(0, y + 0.1, z, w - 0.04, 0.035, 0.04, MAT.metal, iron);
      const n = round(w / 0.17);
      for (let i = 0; i <= n; i++)
        box(
          -w / 2 + 0.05 + ((w - 0.1) * i) / n,
          y + 0.58,
          z,
          0.02,
          0.95,
          0.02,
          MAT.metal,
          iron,
        );
    }
    for (let i = 0; i < bays; i++) {
      const x = -w / 2 + 0.18 + (i + 0.5) * bay,
        W = min(2.5, bay - 0.5),
        lit = evening(g),
        layer = flat(f, i);
      g.random();
      for (const s of [-1, 1])
        window(
          x + (s * W) / 4,
          y + 1.09,
          front + 0.03,
          W / 2 - 0.02,
          2.06,
          lit,
          { layer, x: (s * W) / 4, y: 0.06, width: max(3.4, bay) },
        );
      if (i)
        box(
          -w / 2 + 0.18 + i * bay,
          y + 1.12,
          front + depth / 2 - 0.05,
          0.04,
          2.2,
          depth - 0.2,
          MAT.concrete,
          0xe6e4dc,
        );
      // Condenser on its feet, with a dark round grille.
      const ax = x + side * (bay / 2 - 0.5);
      if (g.random() < 0.8 && !solid | (g.random() < 0.6)) {
        box(ax, y + 0.36, front + 0.42, 0.74, 0.56, 0.29, MAT.metal, 0xd8d6cd);
        rod(
          [ax - 0.12, y + 0.37, front + 0.56],
          [ax - 0.12, y + 0.37, front + 0.572],
          0.42,
          MAT.castIron,
          0x33363a,
          12,
        );
      }
      if (g.random() < 0.34) {
        const top = y + 1.92,
          zz = d / 2 - 0.36;
        rod(
          [x - W / 2, top, zz],
          [x + W / 2, top, zz],
          0.03,
          MAT.metal,
          0xb8babb,
          6,
        );
        let c = x - W / 2 + 0.2;
        while (c < x + W / 2 - 0.3) {
          const wide = 0.26 + 0.38 * g.random(),
            long = 0.45 + 0.5 * g.random();
          g.face(
            [c, top - long, zz + 0.02],
            [c + wide, top - long, zz + 0.03],
            [c + wide, top, zz],
            [c, top, zz],
            MAT.cloth,
            pick(washing),
          );
          g.face(
            [c + wide, top - long, zz + 0.02],
            [c, top - long, zz + 0.01],
            [c, top, zz - 0.01],
            [c + wide, top, zz - 0.01],
            MAT.cloth,
            pick(washing),
          );
          c += wide + 0.08 + 0.2 * g.random();
        }
      }
      // The ceiling of the balcony below carries a small round lamp.
      rod(
        [x, y - 0.17, front + 0.5],
        [x, y - 0.2, front + 0.5],
        0.19,
        MAT.lamp,
        0xffe2b4,
        10,
      );
    }
  }
  // Downpipes at the ends of the front.
  for (const s of [-1, 1])
    rod(
      [s * (w / 2 - 0.24), 0.05, d / 2 - 0.2],
      [s * (w / 2 - 0.24), walls, d / 2 - 0.2],
      0.085,
      MAT.metal,
      parapet,
      8,
    );

  // Side walls: one column of small kitchen and bathroom windows.
  for (const s of [-1, 1])
    at((s * w) / 2, 0, 0, (s * Math.PI) / 2, () => {
      for (let f = 0; f < floors; f++) {
        const y = f * level;
        const cols = d > 7 ? [-0.18, 0.16] : [0];
        for (const c of cols) {
          const lit = evening(g);
          g.random();
          window(c * d, y + 1.62, 0.03, 0.82, 0.92, lit, {
            layer: flat(f, c, s),
            y: 1.16,
            width: 3.4,
          });
          box(c * d, y + 1.13, 0.07, 0.96, 0.05, 0.12, MAT.concrete, parapet);
          if (g.random() < 0.4)
            box(
              c * d + 0.72,
              y + 2.1,
              0.07,
              0.24,
              0.24,
              0.14,
              MAT.metal,
              0xb9bbb8,
            );
        }
      }
    });

  // Back: open galleries with one steel door for each flat.
  at(0, 0, 0, Math.PI, () => {
    const face = d / 2 - gallery;
    for (let f = 0; f < floors; f++) {
      const y = f * level;
      if (gallery > 0.5 && f) {
        box(
          0,
          y - 0.075,
          face + gallery / 2,
          w - 0.02,
          0.17,
          gallery,
          MAT.concrete,
          parapet,
          0.92,
        );
        box(
          0,
          y + 0.55,
          d / 2 - 0.06,
          w - 0.02,
          1.08,
          0.12,
          MAT.concrete,
          parapet,
        );
      }
      for (let i = 0; i < bays; i++) {
        const x = -w / 2 + 0.18 + (i + 0.5) * bay;
        box(
          x - 0.55,
          y + 1.02,
          face + 0.03,
          0.86,
          2.04,
          0.07,
          MAT.metal,
          h.finish === 3 ? 0x3e5560 : 0x6b4a3a,
        );
        const kitchen = evening(g);
        g.random();
        window(x + 0.65, y + 1.5, face + 0.03, 0.9, 0.96, kitchen, {
          layer: ROOM_KITCHEN,
          y: 1.02,
          x: 0.4,
          width: 3.4,
        });
        rod(
          [x, y + 2.42, face + 0.05],
          [x, y + 2.42, face + 0.13],
          0.2,
          MAT.lamp,
          0xfff0d0,
          10,
        );
      }
    }
  });

  // Ground floor: a glazed lobby under a canopy, letter boxes, a hedge.
  const door = side * w * 0.24,
    plinth = front + 0.05;
  window(door, 1.22, plinth, 1.9, 2.3, 0.6, {
    layer: ROOM_HALL,
    y: 0.05,
    width: 4,
  });
  box(
    door,
    2.52,
    front + depth * 0.55,
    2.7,
    0.14,
    depth * 1.1,
    MAT.concrete,
    trim,
  );
  box(door, 2.44, front + depth * 0.55, 2.2, 0.03, 0.16, MAT.lamp, 0xffe6bd);
  g.source(door, 2.2, front + 0.8, 0xffcf95, 2.4, 4.6);
  box(
    door - side * 1.42,
    1.3,
    plinth + 0.03,
    0.72,
    0.9,
    0.1,
    MAT.metal,
    0x9b9d9c,
  );
  for (let i = 0; i < 4; i++)
    box(
      door - side * 1.42,
      0.96 + i * 0.22,
      plinth + 0.085,
      0.68,
      0.012,
      0.012,
      MAT.metal,
      iron,
    );
  const long = w * 0.44,
    hx = -side * w * 0.24;
  box(hx, 0.17, d / 2 - 0.36, long, 0.34, 0.6, skin, wall, 0.9);
  box(hx, 0.335, d / 2 - 0.36, long - 0.1, 0.03, 0.5, MAT.stone, 0x3a3226);
  // The clipped azaleas of the caretaker, and something taller at the end.
  const shrubs = max(1, round((long - 0.7) / 0.74)),
    reach = (long - 0.7) / shrubs;
  for (let i = 0; i < shrubs; i++)
    g.object(
      ["hedge_a", "hedge_c", "hedge_b"][floor(3 * scatter(h.id ?? 0, i, 17))],
      hx - side * 0.35 + (i - (shrubs - 1) / 2) * reach,
      0.27,
      d / 2 - 0.35,
      0,
      0.76,
      scatter(h.id ?? 0, i, 18),
      reach / 0.76,
    );
  g.object(
    h.variant % 2 ? "fatsia" : "nandina",
    hx + side * (long / 2 - 0.35),
    0.34,
    d / 2 - 0.36,
    6.28 * scatter(h.id ?? 0, 5, 19),
    0.78,
  );

  // Roof: parapet, stair head, tank on its frame, aerial and rails.
  box(0, walls + 0.02, 0, w - 0.1, 0.06, d - 0.1, MAT.concrete, 0x8f8f88);
  for (const s of [-1, 1]) {
    box(0, walls + 0.38, s * (d / 2 - 0.08), w, 0.78, 0.16, skin, wall);
    box((w / 2 - 0.08) * s, walls + 0.38, 0, 0.16, 0.78, d - 0.32, skin, wall);
    box(
      0,
      walls + 0.79,
      s * (d / 2 - 0.08),
      w + 0.06,
      0.05,
      0.22,
      MAT.metal,
      trim,
    );
    box(
      (w / 2 - 0.08) * s,
      walls + 0.79,
      0,
      0.22,
      0.05,
      d - 0.2,
      MAT.metal,
      trim,
    );
  }
  const hw = max(2.1, min(2.9, w * 0.36)),
    hd = min(3.1, d * 0.42),
    cx = side * (w / 2 - hw / 2 - 0.35),
    cz = -d / 2 + hd / 2 + 0.35;
  box(cx, walls + 1.32, cz, hw, 2.6, hd, skin, wall, 0.98);
  box(cx, walls + 2.66, cz, hw + 0.24, 0.12, hd + 0.24, MAT.concrete, parapet);
  box(
    cx,
    walls + 1.02,
    cz + hd / 2 + 0.03,
    0.84,
    1.98,
    0.06,
    MAT.metal,
    0x5f6b70,
  );
  const tx = -side * w * 0.2,
    tz = -d * 0.16,
    r = min(1.7, w * 0.24);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      box(
        tx + a * r * 0.36,
        walls + 0.55,
        tz + b * r * 0.36,
        0.09,
        1.1,
        0.09,
        MAT.metal,
        iron,
      );
  box(tx, walls + 1.1, tz, r * 0.92, 0.09, r * 0.92, MAT.metal, iron);
  rod(
    [tx, walls + 1.15, tz],
    [tx, walls + 2.65, tz],
    r,
    MAT.steel,
    0xdadcd8,
    18,
  );
  rod(
    [tx, walls + 2.65, tz],
    [tx, walls + 2.86, tz],
    r,
    MAT.steel,
    0xcfd2cf,
    18,
    0.35,
  );
  for (const y of [1.55, 2.1])
    rod(
      [tx, walls + y, tz],
      [tx, walls + y + 0.05, tz],
      r + 0.05,
      MAT.metal,
      0xa9adab,
      18,
    );
  rod([cx, walls + 2.7, cz], [cx, walls + 5.1, cz], 0.05, MAT.metal, iron, 6);
  for (let i = 0; i < 5; i++)
    box(
      cx,
      walls + 4.2 + i * 0.17,
      cz,
      0.9 - i * 0.12,
      0.018,
      0.018,
      MAT.metal,
      iron,
    );

  // The outside stair climbs the blind end of the back in half flights.
  if (stair && gallery > 0.5) {
    const sx = -side * (w / 2 - stair / 2);
    for (let f = 0; f < floors - 1; f++) {
      const y = f * level;
      for (let half = 0; half < 2; half++)
        for (let i = 0; i < 8; i++) {
          const t = (i + 0.5) / 8,
            u = half ? t : 1 - t;
          box(
            sx + (u - 0.5) * (stair - 0.5),
            y + ((half + t) * level) / 2,
            -d / 2 - 0.22 - half * 0.42,
            0.24,
            0.05,
            0.4,
            MAT.metal,
            0x6f7574,
          );
        }
      for (const s of [-1, 1])
        box(
          sx + (s * stair) / 2,
          y + level / 2,
          -d / 2 - 0.42,
          0.07,
          level,
          0.07,
          MAT.metal,
          iron,
        );
      box(
        sx,
        y + level / 2 + 0.95,
        -d / 2 - 0.86,
        stair,
        0.04,
        0.04,
        MAT.metal,
        iron,
      );
    }
  }
}
