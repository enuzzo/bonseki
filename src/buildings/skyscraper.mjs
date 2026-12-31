// A North American tower on its own lot, the front towards +Z. The variant
// chooses one of the three families that make a skyline: masonry stepping back
// as it climbs, a curtain wall of metal and glass, a brick shaft between a
// stone base and a deep cornice. Floors, sides and finish are free.
//
// A tower is mostly window, so everything that repeats is one long member: a
// pier runs the height of its tier, a spandrel the width of its side. Only the
// panes are single.
import { MAT } from "./joinery.mjs";
import { dimensionsOf } from "../streets/lot.mjs";
import { rooms, scatter } from "./rooms.mjs";
const { PI, max, min, round, floor, cos, sin } = Math;

// Shaft, base, spandrel, trim, and the skins of the first two. One row for
// each finish: limestone, white brick, red brick, grey granite, sage terracotta.
const suits = [
  [0xcfc3aa, 0xbfb49d, 0x6f6a5e, 0x8c8269, MAT.concrete, MAT.ashlar],
  [0xdcd6c8, 0xc9c3b6, 0x7b7a74, 0xa39c8b, MAT.brick, MAT.ashlar],
  [0x96543f, 0xb9a78c, 0x5a3a30, 0xc2ab88, MAT.brick, MAT.ashlar],
  [0x9b9d9d, 0x7f8283, 0x474c50, 0x6a6e70, MAT.concrete, MAT.ashlar],
  [0xb3b2a4, 0x9b9b90, 0x4f5a50, 0x788072, MAT.concrete, MAT.ashlar],
];
// Mullion and spandrel of a curtain wall: bronze, aluminium, copper, black, sea.
const metals = [
  [0x4a3b2c, 0x2e2620],
  [0xb9bdbf, 0x6d777c],
  [0x7a4f38, 0x40302a],
  [0x25282b, 0x1a1d20],
  [0x5f7f80, 0x32494c],
];
const awnings = [0x35523f, 0x7c2f2b, 0x2d3d58, 0x8a6b35];

export function skyscraper(g, h) {
  const dims = dimensionsOf(h);
  g.house = 1 + (h.id ?? 0) + 31 * (h.variant ?? 0);
  [setback, curtain, cornice][h.variant % 3](g, h, dims);
}

// Below .234 nobody is in, above .85 the curtains are drawn.
const evening = (a, b) => (a < 0.46 ? 0.2 * b : 0.3 + 0.7 * b);
const pick = (g, list) => list[floor(g.random() * list.length)];

// Calls back once for each side: x runs along it, z = 0 is its face.
function around(g, W, D, fn) {
  for (let i = 0; i < 4; i++) {
    const along = i % 2 ? D : W,
      out = (i % 2 ? W : D) / 2;
    g.at(
      sin((i * PI) / 2) * out,
      0,
      cos((i * PI) / 2) * out,
      (i * PI) / 2,
      () => fn(along, i),
    );
  }
}
function pane(g, x, y, z, W, H, room) {
  g.face(
    [x - W / 2, y - H / 2, z],
    [x + W / 2, y - H / 2, z],
    [x + W / 2, y + H / 2, z],
    [x - W / 2, y + H / 2, z],
    MAT.glass,
    0xffffff,
    { id: room.seed, room },
  );
}
// The rooms of one side of one floor: for each opening, which room is behind
// it and where. An office floor tends to be all at work or all gone home.
function behind(g, key, n, bay, use, sill) {
  const out = [];
  const crew = scatter(g.house, key, 91);
  rooms(
    n,
    bay,
    use,
    (k, j) => scatter(g.house, key, k, j),
    (first, span, { layer, width, seed }) => {
      const a = scatter(g.house, key, first, 5);
      const lit =
        use === "office" && a > 0.3 ? evening(crew, seed) : evening(a, seed);
      for (let i = 0; i < span; i++)
        out[first + i] = {
          x: (i + 0.5 - span / 2) * bay,
          y: sill,
          width,
          layer,
          seed: lit,
        };
    },
    use === "office" ? 5.4 : 4.3,
  );
  return out;
}

// Floors `from`..`to` of a masonry tier: a core, piers, recessed windows with
// a meeting rail, a spandrel under each of them.
function tier(g, W, D, from, to, level, s) {
  const y0 = from * level,
    H = (to - from) * level,
    deep = s.deep ?? 0.34;
  g.box(0, y0 + H / 2, 0, W - 2 * deep, H, D - 2 * deep, s.skin, s.spandrel);
  around(g, W, D, (along, side) => {
    const bays = max(2, round((along - 0.8) / s.bay)),
      bay = (along - 0.8) / bays,
      open = bay - s.pier;
    for (let i = 0; i <= bays; i++) {
      const end = i === 0 || i === bays,
        wide = end ? 0.8 + s.pier / 2 : i % s.group ? s.pier : s.pier * 1.5,
        proud = end || i % s.group ? 0 : (s.rib ?? 0);
      const x =
        i === 0
          ? -along / 2 + wide / 2
          : i === bays
            ? along / 2 - wide / 2
            : -along / 2 + 0.4 + i * bay;
      g.box(
        x,
        y0 + H / 2,
        (proud - deep) / 2,
        wide,
        H,
        deep + proud,
        s.skin,
        s.wall,
      );
    }
    for (let f = from; f < to; f++) {
      const y = f * level;
      g.box(
        0,
        y + 0.45,
        -deep / 2 - 0.03,
        along - 0.8,
        0.9,
        deep - 0.06,
        s.panel ?? s.skin,
        s.panel ? s.spandrel : s.wall,
        0.94,
      );
      g.box(0, y + 0.93, -deep / 2, along - 0.8, 0.07, deep, s.skin, s.trim);
      const tall = level - 1.35;
      g.box(
        0,
        y + level - 0.2,
        -deep / 2 - 0.03,
        along - 0.8,
        0.4,
        deep - 0.06,
        s.skin,
        s.wall,
        0.9,
      );
      g.box(
        0,
        y + 0.97 + tall / 2,
        -deep + 0.05,
        along - 0.8,
        0.055,
        0.06,
        MAT.metal,
        0x3d403f,
      );
      const inside = behind(g, 10 * f + side, bays, bay, s.use, 0.9);
      for (let i = 0; i < bays; i++) {
        const x = -along / 2 + 0.4 + (i + 0.5) * bay;
        pane(g, x, y + 0.97 + tall / 2, -deep + 0.03, open, tall, inside[i]);
        if (s.cooler && g.random() < s.cooler)
          g.box(x, y + 1.2, -deep + 0.3, 0.62, 0.42, 0.56, MAT.metal, 0xb4b5b0);
      }
    }
  });
}
// Coping around a roof, and the roof itself.
function parapet(g, W, D, y, skin, wall, trim, up = 0.95) {
  g.box(0, y + 0.03, 0, W - 0.1, 0.08, D - 0.1, MAT.concrete, 0x77756e);
  around(g, W, D, (along) => {
    g.box(0, y + up / 2, -0.15, along, up, 0.3, skin, wall);
    g.box(0, y + up + 0.05, -0.15, along + 0.1, 0.1, 0.42, skin, trim);
  });
  g.pitch(
    [-W / 2 + 0.3, y + 0.08, D / 2 - 0.3],
    [W / 2 - 0.3, y + 0.08, D / 2 - 0.3],
    [-W / 2 + 0.3, y + 0.08, -D / 2 + 0.3],
    0.9,
  );
}
// Shops behind tall glass, awnings, one lit entrance.
function street(g, W, D, H, s, h) {
  const deep = 0.5;
  g.box(0, H / 2, 0, W - 2 * deep, H, D - 2 * deep, s.base, 0x4a4842);
  around(g, W, D, (along, side) => {
    const bays = max(2, round(along / 4.6)),
      bay = along / bays,
      pier = 0.9;
    for (let i = 0; i <= bays; i++) {
      const edge = i === 0 ? pier / 4 : i === bays ? -pier / 4 : 0,
        wide = edge ? pier / 2 : pier;
      g.box(
        -along / 2 + i * bay + edge,
        H / 2,
        -deep / 2,
        wide,
        H,
        deep,
        s.base,
        s.stone,
      );
      g.box(
        -along / 2 + i * bay + edge,
        0.35,
        -deep / 2 + 0.03,
        wide + 0.05,
        0.7,
        deep + 0.05,
        s.base,
        s.trim,
        0.8,
      );
    }
    g.box(0, H - 0.55, -deep / 2, along, 1.1, deep, s.base, s.stone);
    g.box(0, H + 0.02, -0.12, along + 0.3, 0.22, 0.62, s.base, s.trim);
    g.box(
      0,
      0.22,
      -deep / 2 - 0.05,
      along,
      0.44,
      deep - 0.1,
      s.base,
      s.trim,
      0.8,
    );
    const lobby = side === 0 ? floor(bays / 2) : -1,
      cloth = pick(g, awnings);
    for (let i = 0; i < bays; i++) {
      const x = -along / 2 + (i + 0.5) * bay,
        open = bay - pier,
        glass = H - 1.55;
      const n = max(1, round(open / 1.9));
      for (let j = 0; j < n; j++) {
        const w = open / n;
        g.face(
          [x - open / 2 + j * w, 0.44, -deep + 0.05],
          [x - open / 2 + (j + 1) * w, 0.44, -deep + 0.05],
          [x - open / 2 + (j + 1) * w, 0.44 + glass, -deep + 0.05],
          [x - open / 2 + j * w, 0.44 + glass, -deep + 0.05],
          MAT.glass,
          0xffffff,
          {
            id: 0.5,
            room: {
              x: (j + 0.5 - n / 2) * w,
              y: 0.3,
              width: max(4.6, bay),
              layer:
                i === lobby ? 11 : scatter(g.house, side, i) < 0.5 ? 14 : 15,
              seed: 0.36 + 0.3 * scatter(g.house, side, i, 2),
            },
          },
        );
        if (j)
          g.box(
            x - open / 2 + j * w,
            0.44 + glass / 2,
            -deep + 0.08,
            0.07,
            glass,
            0.08,
            MAT.metal,
            0x3a3c3b,
          );
      }
      g.box(x, 3.1, -deep + 0.08, open, 0.1, 0.1, MAT.metal, 0x3a3c3b);
      if (i === lobby) {
        g.box(x, 3.35, 0.05, open + 0.5, 0.24, 1.3, MAT.metal, 0x5c4a30);
        g.box(x, 3.2, 0.05, open, 0.05, 1, MAT.lamp, 0xffe0ad);
        g.source(x, 2.9, 0.3, 0xffcf95, 3, 6);
      } else if (h.variant % 2 && g.random() < 0.7) {
        const a = x - open / 2,
          b = x + open / 2;
        g.face(
          [a, 2.75, 0.75],
          [b, 2.75, 0.75],
          [b, 3.55, -deep + 0.1],
          [a, 3.55, -deep + 0.1],
          MAT.cloth,
          cloth,
        );
        g.face(
          [a, 2.5, 0.75],
          [b, 2.5, 0.75],
          [b, 2.75, 0.75],
          [a, 2.75, 0.75],
          MAT.cloth,
          cloth,
          { shade: 0.85 },
        );
      }
    }
  });
}
// The timber tank every older roof carries, on its steel legs.
function tank(g, x, y, z, r, top) {
  const legs = max(1.2, (top - y) * 0.4),
    body = (top - y - legs) * 0.72;
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      g.box(
        x + a * r * 0.62,
        y + legs / 2,
        z + b * r * 0.62,
        0.16,
        legs,
        0.16,
        MAT.metal,
        0x2f3231,
      );
  g.box(x, y + legs, z, r * 1.6, 0.16, r * 1.6, MAT.metal, 0x2f3231);
  const base = y + legs + 0.08;
  g.rod([x, base, z], [x, base + body, z], 2 * r, MAT.wood, 0x6d5238, 20);
  for (let i = 1; i < 5; i++)
    g.rod(
      [x, base + (body * i) / 5, z],
      [x, base + (body * i) / 5 + 0.05, z],
      2 * r + 0.05,
      MAT.metal,
      0x2b2c2b,
      20,
    );
  g.rod(
    [x, base + body, z],
    [x, top, z],
    2.16 * r,
    MAT.wood,
    0x57442f,
    20,
    0.04,
  );
}
function plant(g, W, D, y, amount) {
  for (let i = 0; i < amount; i++) {
    const w = 1.4 + 1.8 * g.random(),
      d = 1.2 + 1.4 * g.random(),
      t = 0.9 + 0.9 * g.random();
    const x = (g.random() - 0.5) * max(0, W - w - 2),
      z = (g.random() - 0.5) * max(0, D - d - 2);
    g.box(x, y + t / 2 + 0.2, z, w, t, d, MAT.metal, 0xa3a6a4);
    g.rod(
      [x, y + t + 0.2, z],
      [x, y + t + 0.32, z],
      min(w, d) * 0.7,
      MAT.castIron,
      0x3a3d3e,
      14,
    );
  }
}
const warning = (g, x, y, z) =>
  g.box(x, y, z, 0.3, 0.34, 0.3, MAT.lamp, 0xff3a24);

// 1916 to the war: the law asked towers to step back from the street.
function setback(g, h, { level, walls, peak }) {
  const { w, d, floors } = h;
  const [wall, stone, spandrel, trim, skin, base] = suits[h.finish || 0];
  const s = {
    wall,
    stone,
    spandrel,
    trim,
    skin,
    base,
    panel: MAT.metal,
    use: h.variant % 2 ? "office" : "home",
    bay: 1.75,
    pier: 0.55,
    group: 3,
    rib: 0.16,
  };
  street(g, w, d, 2 * level, s, h);
  // Shares of the height and of the lot. Low towers take fewer steps.
  const steps =
    floors < 14
      ? [
          [0.75, 1],
          [1, 0.78],
        ]
      : floors < 30
        ? [
            [0.45, 1],
            [0.78, 0.8],
            [1, 0.58],
          ]
        : [
            [0.26, 1],
            [0.42, 0.86],
            [0.84, 0.64],
            [0.94, 0.52],
            [1, 0.38],
          ];
  let from = 2,
    W = w,
    D = d;
  for (const [share, size] of steps) {
    const to = max(from + 1, min(floors, round(floors * share)));
    if (from >= floors) break;
    W = w * size;
    D = d * size;
    tier(g, W, D, from, to, level, s);
    parapet(g, W, D, to * level, skin, wall, trim, 1.1);
    from = to;
  }
  // The crown narrows in blocks to a mast.
  let y = walls;
  const rise = peak - walls,
    spire = rise * 0.45;
  for (let i = 0; i < 3; i++) {
    const k = 0.72 - 0.2 * i,
      t = (rise - spire) / 3;
    g.box(0, y + t / 2, 0, W * k, t, D * k, skin, wall);
    around(g, W * k, D * k, (along) => {
      const n = max(2, round(along / 1.5));
      for (let j = 0; j <= n; j++)
        g.box(
          (j / n - 0.5) * (along - 0.3),
          y + t / 2 + 0.15,
          0.06,
          0.28,
          t + 0.3,
          0.24,
          skin,
          trim,
        );
    });
    y += t;
  }
  g.rod([0, y, 0], [0, peak - 0.3, 0], 0.9, MAT.steel, 0xb9bcbb, 10, 0.12);
  warning(g, 0, peak - 0.17, 0);
}

// The fifties onwards: a slab on a recessed lobby, mullions from foot to top.
function curtain(g, h, { level, walls, peak }) {
  const { w, d, floors } = h;
  const [metal, dark] = metals[h.finish || 0];
  const lobby = 2 * level,
    W = w - 1.2,
    D = d - 1.2,
    top = floors - 1;
  // Lobby: columns outside, one tall glass box behind them.
  g.box(0, 0.06, 0, w, 0.12, d, MAT.flagstone, 0xa7a49b);
  g.box(0, lobby / 2, 0, W * 0.34, lobby, D * 0.34, MAT.cutStone, 0xb9b0a0);
  g.box(0, lobby - 0.2, 0, W, 0.4, D, MAT.metal, dark);
  g.box(0, lobby - 0.43, 0, W - 2.6, 0.05, D - 2.6, MAT.lamp, 0xffe3b8);
  around(g, W - 3, D - 3, (along, side) => {
    const n = max(3, round(along / 2.4)),
      a = along / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * a - along / 2;
      g.face(
        [x - a / 2, 0.12, 0],
        [x + a / 2, 0.12, 0],
        [x + a / 2, lobby - 0.4, 0],
        [x - a / 2, lobby - 0.4, 0],
        MAT.glass,
        0xffffff,
        {
          id: 0.5,
          room: {
            x: ((i % 3) + 0.5 - 1.5) * a,
            y: 0.05,
            width: 3 * a,
            layer: floor(i / 3) % 2 ? 11 : 10,
            seed: 0.6,
          },
        },
      );
      g.box(x - a / 2, lobby / 2, 0.04, 0.08, lobby, 0.1, MAT.metal, metal);
    }
    if (!side) g.source(0, 3.2, 0.9, 0xffd9a6, 4, 8);
  });
  around(g, W, D, (along) => {
    const n = max(2, round(along / 6));
    for (let i = 0; i < n; i++)
      g.box(
        ((i + 0.5) / n - 0.5) * (along - 0.8) * (n / (n - 1 || 1)) * 0.98,
        lobby / 2,
        -0.4,
        0.6,
        lobby,
        0.6,
        MAT.metal,
        metal,
      );
  });
  const H = (top - 2) * level;
  g.box(0, lobby + H / 2, 0, W - 0.3, H, D - 0.3, MAT.metal, dark);
  around(g, W, D, (along, side) => {
    const n = max(3, round(along / 1.5)),
      a = along / n;
    for (let f = 2; f < top; f++) {
      const y = f * level;
      g.box(0, y + 0.45, -0.09, along - 0.05, 0.9, 0.12, MAT.metal, dark);
      const inside = behind(g, 10 * f + side, n, a, "office", 0.85);
      for (let i = 0; i < n; i++)
        pane(
          g,
          (i + 0.5) * a - along / 2,
          y + 0.9 + (level - 0.9) / 2,
          -0.1,
          a - 0.03,
          level - 0.92,
          inside[i],
        );
    }
    for (let i = 0; i <= n; i++)
      g.box(
        i * a - along / 2,
        lobby + H / 2,
        0.03,
        0.07,
        H,
        0.2,
        MAT.metal,
        metal,
      );
    // A floor of machines behind louvres closes the shaft.
    for (let i = 0; i < 12; i++)
      g.box(
        0,
        top * level + ((i + 0.5) * level) / 12,
        -0.12,
        along - 0.1,
        0.09,
        0.22,
        MAT.metal,
        metal,
        0.85,
      );
  });
  g.box(0, (top + 0.5) * level, 0, W - 0.7, level, D - 0.7, MAT.metal, dark);
  parapet(g, W, D, walls, MAT.metal, dark, metal, 0.7);
  plant(g, W, D, walls, 4);
  const a = W * 0.42,
    b = D * 0.38,
    t = (peak - walls) * 0.42;
  g.box(0, walls + t / 2, 0, a, t, b, MAT.metal, dark);
  around(g, a, b, (along) => {
    for (let i = 0; i < 9; i++)
      g.box(
        0,
        walls + ((i + 0.6) * t) / 10,
        0.05,
        along,
        0.1,
        0.14,
        MAT.metal,
        metal,
      );
  });
  g.rod(
    [0, walls + t, 0],
    [0, peak - 0.3, 0],
    0.28,
    MAT.steel,
    0xc9cccb,
    8,
    0.3,
  );
  warning(g, 0, peak - 0.17, 0);
}

// Around 1900: a column with a base, a shaft and a capital.
function cornice(g, h, { level, walls, peak }) {
  const { w, d, floors } = h;
  const [wall, stone, spandrel, trim, skin, base] = suits[h.finish || 0];
  const s = {
    wall,
    stone,
    spandrel,
    trim,
    skin,
    base,
    use: "home",
    bay: 2.35,
    pier: 0.95,
    group: 99,
    cooler: floors < 24 ? 0.13 : 0.03,
  };
  const W = w - 0.3,
    D = d - 0.3;
  street(g, W, D, 2 * level, s, h);
  const crown = floors > 16 ? 3 : 1;
  tier(g, W, D, 2, floors - crown, level, s);
  const y = (floors - crown) * level;
  around(g, W, D, (along) => {
    g.box(0, y, 0.02, along + 0.3, 0.42, 0.5, base, trim);
    if (floors > 24)
      g.box(0, 5 * level, 0.02, along + 0.2, 0.3, 0.4, base, trim);
  });
  tier(g, W, D, floors - crown, floors, level, {
    ...s,
    wall: stone,
    skin: base,
    cooler: 0,
  });
  // The cornice stands out on brackets and shades the last floor.
  around(g, W, D, (along) => {
    const n = round(along / 0.95);
    for (let i = 0; i <= n; i++)
      g.box(
        (i / n - 0.5) * (along - 0.3),
        walls - 0.35,
        0.3,
        0.24,
        0.62,
        0.62,
        base,
        trim,
      );
    g.box(0, walls + 0.08, 0.2, along + 1.3, 0.26, 0.9, base, trim);
    g.box(0, walls + 0.31, 0.27, along + 1.5, 0.2, 1, base, trim, 1.05);
    g.box(0, walls - 0.78, 0.04, along + 0.1, 0.22, 0.2, base, trim);
  });
  parapet(g, W, D, walls + 0.3, skin, wall, trim, 0.9);
  const side = h.variant % 2 ? 1 : -1,
    r = min(2.1, min(W, D) * 0.15);
  g.box(
    -side * W * 0.22,
    walls + 1.8,
    -D * 0.2,
    min(5, W * 0.3),
    3.4,
    min(4, D * 0.3),
    skin,
    wall,
  );
  tank(g, side * W * 0.2, walls + 0.35, D * 0.08, r, peak);
  if (floors <= 16) escape(g, side * W * 0.22, D / 2, floors, level);
}
// Iron balconies and ladders on the front, as the law asked of old lofts.
function escape(g, x, z, floors, level) {
  const w = 3.4,
    out = 0.72,
    iron = 0x26292a;
  for (let f = 2; f < floors; f++) {
    const y = f * level + 0.35;
    g.box(x, y, z + out / 2, w, 0.05, out, MAT.metal, iron);
    for (const k of [0.5, 1])
      g.box(x, y + k, z + out - 0.03, w, 0.04, 0.04, MAT.metal, iron);
    for (const s of [-1, 1])
      g.box(
        x + (s * w) / 2,
        y + 1,
        z + out / 2,
        0.04,
        0.04,
        out,
        MAT.metal,
        iron,
      );
    for (let i = 0; i <= 16; i++)
      g.box(
        x + (i / 16 - 0.5) * w,
        y + 0.5,
        z + out - 0.03,
        0.022,
        1,
        0.022,
        MAT.metal,
        iron,
      );
    if (f === floors - 1) continue;
    const dir = f % 2 ? 1 : -1;
    for (const k of [0.16, 0.56])
      g.rod(
        [x - dir * w * 0.36, y, z + k],
        [x + dir * w * 0.3, y + level, z + k],
        0.05,
        MAT.metal,
        iron,
      );
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      g.box(
        x + dir * w * (0.66 * t - 0.36),
        y + level * t,
        z + 0.36,
        0.18,
        0.025,
        0.4,
        MAT.metal,
        iron,
      );
    }
  }
}
