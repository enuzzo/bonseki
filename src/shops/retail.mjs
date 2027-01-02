import { METEORS, ROAD, SLALOM, DROPS, SPARKS } from "./arcade-games.mjs";
import { screen, controls, prize, capsuleStack } from "./game-cabinets.mjs";
import { deck, displayAlbum, issue } from "./records.mjs";
import {
  arcadeWindow,
  machineTitle,
  stamp,
  prizeShop,
  counterArt as art,
} from "./editions.mjs";
import { stool } from "./shop-props.mjs";
import { MAT } from "../buildings/joinery.mjs";

const { min, max, floor, round, PI } = Math;
const { wood, metal, lining, clear, plaster, print, paper, tube, filament } =
  MAT;
import {
  black,
  iron,
  brass,
  lacquer,
  ivory,
  white,
  choose,
  label,
  cylinder,
  panel,
} from "./shop-props.mjs";

function merchandise(g, tag, x, y, z, w, v, index, pitch) {
  const c = choose(g);
  if (tag === 5) {
    // camera and lens, looking towards the street
    g.box(x, y + 0.113, z, w, 0.223, 0.171, metal, black);
    g.box(x, y + 0.198, z, w + 0.005, 0.047, 0.18, metal, 0xa9a89a);
    g.box(x - 0.023, y + 0.232, z, w * 0.51, 0.061, 0.14, metal, iron);
    g.rod(
      [x, y + 0.108, z + 0.063],
      [x, y + 0.108, z + 0.181],
      0.16,
      metal,
      iron,
      7,
    );
    g.rod(
      [x, y + 0.108, z + 0.181],
      [x, y + 0.108, z + 0.196],
      0.123,
      metal,
      0x183648,
      7,
    );
  } else if (tag === 3) {
    displayAlbum(g, x, y, z, w, index, pitch);
  } else if (tag === 1) {
    repair(g, x, y, z, index);
  } else {
    const n = Math.max(2, floor(w / 0.1));
    for (let j = 0; j < n; j++) {
      const x1 = x + w * ((j + 0.5) / n - 0.5),
        h = 0.14 + g.random() * 0.164;
      g.box(x1, y + h * 0.5, z, (w / n) * 0.84, h, 0.144, lining, choose(g));
      g.box(
        x1,
        y + h * 0.58,
        z + 0.074,
        (w / n) * 0.77,
        0.063,
        0.01,
        lining,
        white,
      );
    }
  }
}

// What stands on a board of a general store, 40 cm at a time.
const LOAD = 0.4,
  loads = [
    "goods_cans",
    "goods_snacks",
    "goods_bottles",
    "goods_boxes",
    "goods_noodles",
    "goods_jars",
    "goods_soap",
    "goods_sweets",
    "goods_cans",
    "goods_paper",
    "goods_sacks",
  ];
// On the shelves of whoever mends radios no two neighbours are alike, and most
// of what stands there is off: few have been mended, fewer are being tried out.
const shelf = [
  "tv_walnut",
  "radio_pocket",
  "parts_a",
  "tv_red",
  "boombox",
  "radio_valve",
  "tv_white",
  "parts_b",
  "amps",
  "tv_grey",
  "reel",
  "parts_a",
  "tv_open",
];
const tuned = { tv_red: 0xc8d8e8, tv_grey: 0xb9dcc4, tv_open: 0xcfd8e6 };
// Such shops are crammed to the ceiling: on what is low stands something else.
const low = { parts_a: 0.15, radio_pocket: 0.15 };
const upon = ["radio_valve", "parts_b", "radio_pocket", "boombox"];
function repair(g, x, y, z, index) {
  const name = shelf[index % shelf.length],
    put = (name, y) =>
      g.object(
        name,
        x + 0.02 * (g.random() - 0.5),
        y,
        z + 0.02,
        0.34 * (g.random() - 0.5),
        1.08,
        g.random(),
      );
  put(name, y);
  if (low[name]) put(upon[index % upon.length], y + 1.08 * low[name]);
  if (tuned[name]) g.source(x, y + 0.16, z + 0.34, tuned[name], 0.7, 0.7);
}

// Sleeves lean away from the passer-by. The three inks are different
// cuts of paper, leaving the spines and second row legible at grazing angles.
export function records(g, x, foot, z, width, variant = 0) {
  const W = width / 2;
  g.at(x, foot, z, 0, () => {
    g.box(0, 0.35, 0, width - 0.05, 0.7, 0.47, wood, 0x825134);
    for (const s of [-1, 1])
      g.box(s * (W - 0.024), 0.737, 0, 0.048, 0.282, 0.509, wood, 0xa46e43);
    const m = Math.max(2, floor((width - 0.09) / 0.304)),
      D = (width - 0.094) / m;
    for (let row = 0; row < 2; row++) {
      const y = 0.714 - row * 0.13,
        Z = -0.145 + row * 0.239;
      g.box(0, y + 0.031, Z + 0.113, width, 0.15, 0.029, wood, 0x996038);
      for (let i = 0; i < m; i++) {
        const X = D * (i + 0.5 - m * 0.5);
        g.box(X, y + 0.129, Z, D - 0.024, 0.253, 0.123, lining, 0xd4c597);
        for (let j = 1; j <= 4; j++)
          g.box(
            X,
            y + 0.259 + 0.016 * g.random(),
            Z + 0.06 - 0.025 * j,
            D - 0.033,
            0.033,
            0.016,
            lining,
            choose(g),
          );
        const A = X - D * 0.456,
          B = X + D * 0.456,
          l = y + 0.07,
          h = l + 0.3,
          lo = Z + 0.113,
          hi = Z + 0.034;
        const paper = (p, v, d) => [
          A + (B - A) * p,
          l + (h - l) * v,
          lo + (hi - lo) * v + d,
        ];
        const a = paper(0.03, 0.025, 0.002),
          b = paper(0.97, 0.025, 0.002),
          c = paper(0.97, 0.975, 0.002),
          d = paper(0.03, 0.975, 0.002);
        g.face([A, l, lo], [B, l, lo], [B, h, hi], [A, h, hi], lining, ivory);
        g.isolated(7, () =>
          g.face(a, b, c, d, print, white, stamp(issue(variant, i + m * row))),
        );
        g.box(X, y + 0.104, Z + 0.095, D * 0.53, 0.018, 0.006, lining, ivory);
      }
    }
    g.source(0, 1.565, 0.23, 0xffd18c, 2.38, 1.54);
  });
}
// Every cabinet has a game that suits its title: a race, a puzzle, a race.
function arcade(g, x, z, yaw, games, colour) {
  const n = games.length;
  g.at(x, 0, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) * 0.5) * 0.81;
      const c = choose(g, [0x28455d, 0x92375c, 0x57344d, 0xd7d1b3]),
        t = colour[i % colour.length];
      g.box(x, 0.531, 0, 0.739, 1.059, 0.733, metal, c);
      g.box(x, 0.226, 0.37, 0.584, 0.288, 0.021, metal, iron);
      g.box(x, 0.746, 0.379, 0.196, 0.24, 0.046, metal, black);
      g.box(x + 0.047, 0.775, 0.405, 0.037, 0.081, 0.013, tube, 0xfd4023);
      g.box(x, 1.362, -0.115, 0.749, 0.714, 0.521, metal, c);
      g.box(x, 1.852, -0.035, 0.752, 0.291, 0.695, metal, c);
      for (const s of [-1, 1]) {
        g.box(x + s * 0.351, 1.413, 0.237, 0.051, 0.723, 0.214, metal, c);
        g.box(x + s * 0.36, 1.475, 0.351, 0.023, 0.572, 0.018, filament, t);
      }
      screen(g, x, 32 + [7, 1, 3][i % 3], games[i]);
      panel(g, x, 1.84, 0.319, 0.721, 0.234, machineTitle(i));
      g.box(x, 0.973, 0.461, 0.744, 0.142, 0.368, metal, iron);
      g.box(x, 0.903, 0.634, 0.725, 0.028, 0.031, filament, t);
      controls(g, x);
      stool(g, x, 0.932, 0x7d3146);
      g.source(x, 1.5, 0.51, t, 1.38, 1.67);
    }
  });
}

// A prize machine has a suspended grabber, glass and a pile of balls.
// A wider cabinet uses two bays. Each view is built from the same shelf.
function crane(g, x, z, yaw, n, capsules = false) {
  g.at(x, 0, z, yaw, () => {
    const pink = 0xf14179;
    for (let j = 0; j < n; j++) {
      g.at((j - (n - 1) / 2) * 0.852, 0, 0, 0, () => {
        if (capsules && j === 1) {
          g.isolated(53, () => capsuleStack(g, -1));
          return;
        }
        const shell = j % 2 ? 0xa9dacf : 0xedc494;
        g.box(0, 0.334, 0, 0.807, 0.669, 0.832, metal, shell);
        g.box(0, 0.262, 0.438, 0.382, 0.276, 0.049, metal, iron);
        g.box(0, 0.294, 0.468, 0.341, 0.132, 0.022, metal, black);
        g.box(0, 0.641, 0.441, 0.747, 0.143, 0.174, metal, pink);
        for (const s of [-1, 1]) {
          g.box(0.39 * s, 1.281, 0, 0.031, 1.208, 0.814, metal, shell);
          g.box(
            0.379 * s,
            1.278,
            0.422,
            0.024,
            1.218,
            0.024,
            filament,
            0xffd758,
          );
        }
        g.box(0, 1.285, -0.39, 0.796, 1.248, 0.058, metal, 0xf79a87);
        g.box(0, 1.937, 0, 0.84, 0.249, 0.854, metal, shell);
        panel(
          g,
          0,
          1.933,
          0.437,
          0.744,
          0.246,
          capsules ? art.capsule : machineTitle(j),
        );
        label(g, 0, 1.278, 0.419, 0.74, 1.114, 0, clear);
        g.box(0, 1.796, 0, 0.732, 0.03, 0.146, filament, 0xffc7a6);
        const cx = 0.3 * (g.random() - 0.5),
          y = 1.49 + 0.138 * g.random();
        cylinder(g, cx, y, 0.06, 0.021, 1.8 - y, metal, black);
        cylinder(g, cx, y - 0.095, 0.06, 0.13, 0.117, metal, iron, 8, 0.95);
        for (const s of [-1, 1]) {
          g.rod(
            [cx, y - 0.047, 0.07],
            [cx + s * 0.118, y - 0.143, 0.07],
            0.024,
            MAT.steel,
            0xd3c5a6,
            7,
          );
          g.rod(
            [cx + s * 0.118, y - 0.143, 0.07],
            [cx + s * 0.068, y - 0.236, 0.07],
            0.021,
            MAT.steel,
            0xd3c5a6,
            7,
          );
        }
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 2; k++) {
            const a = (i - 1.5) * 0.167,
              y = 0.7451,
              b = 0.006 + k * 0.194 + 0.021 * (g.random() - 0.5),
              c = choose(g, [0xf57225, 0x24bba2, 0xf2bc2e, 0x3461cc, 0xf42c39]);
            g.isolated(2, () => prize(g, a, y, b, 0.077, c));
          }
        g.isolated(0, () => {
          cylinder(
            g,
            cx - 0.038,
            y - 0.01,
            0.068,
            0.011,
            1.8 - y,
            metal,
            black,
            7,
          );
          for (let n = 0; n < 11; n++)
            cylinder(
              g,
              cx - 0.038,
              y + ((1.77 - y) * n) / 11,
              0.068,
              0.025,
              0.013,
              metal,
              black,
              6,
            );
          // Screws and the narrow edge light belong to the case.
          for (const s of [-1, 1]) {
            for (const H of [0.05, 0.647, 1.996])
              g.rod(
                [s * 0.346, H, H > 0.56 && H < 1 ? 0.526 : 0.414],
                [s * 0.346, H, H > 0.56 && H < 1 ? 0.532 : 0.433],
                0.022,
                MAT.steel,
                0xd3c5a6,
                7,
              );
          }
          g.box(0, 1.801, 0.238, 0.574, 0.022, 0.035, tube, 0xffd5a5);
          g.box(0.24, 0.43, 0.423, 0.059, 0.139, 0.014, metal, iron);
          g.box(0.24, 0.43, 0.434, 0.014, 0.1, 0.011, metal, black);
        });
        cylinder(g, 0.201, 0.712, 0.466, 0.111, 0.037, tube, 0x68d4de, 8);
        g.source(0, 1.535, 0.224, 0xffc581, 2.163, 1.63);
        g.source(0, 0.955, 0.421, 0xffc876, 0.413, 0.763);
      });
    }
  });
}

function gamingRoom(g, h, k, back) {
  const a = h.w / 2,
    left = -(h.corner || 1);
  const side = arcadeWindow(h);
  if (!side && prizeShop(7, h.variant))
    g.isolated(75, () => crane(g, 0, back + 0.44, 0, 2, true));
  else
    arcade(
      g,
      side ? left * 0.34 : 0,
      back + 0.44,
      0,
      [ROAD, SPARKS, SLALOM],
      [0xff4cbe, 0x5368ff, 0xd352fc],
    );
  const z = -(side || Math.min(1.59, -0.472 * back));
  if (side) {
    if (h.variant % 3)
      crane(
        g,
        h.corner * (a - 1.074),
        z,
        (h.corner * PI) / 2,
        2,
        prizeShop(7, h.variant),
      );
    else
      arcade(
        g,
        h.corner * (a - 1.42),
        z,
        (h.corner * PI) / 2,
        [METEORS, DROPS],
        [0x26c4f7, 0xf537a2],
      );
  }
  g.at(left * (a - 0.338), 0, z, (-left * PI) / 2, () => {
    const w = Math.min(2.42, -back * 0.65);
    g.box(0, 1.27, -0.192, w, 2.53, 0.091, metal, 0x253444);
    for (let j = 0; j < 6; j++) {
      g.box(
        0,
        1.339 + j * 0.146,
        -0.125,
        w,
        0.043,
        0.039,
        filament,
        j > 3 ? 0x385ddf : 0xdd3c86,
      );
    }
    panel(g, 0, 1.602, -0.025, 1.183, 0.7, 39);
    g.box(0, 0.49, 0.055, w, 0.98, 0.488, wood, k.oak);
    g.box(0, 0.987, 0.062, w + 0.064, 0.056, 0.567, metal, 0x625e68);
    for (let j = 0; j < 3; j++)
      stool(g, (j - 1) * 0.632, 0.687, j === 1 ? lacquer : black);
    g.source(
      0,
      1.543,
      0.316,
      prizeShop(7, h.variant) ? 0x22bdb5 : 0xc742da,
      3.8,
      2.843,
    );
  });
}

export function retail(g, h, k, t) {
  const a = h.w / 2,
    back = -min(4.44, h.d - 0.39);
  const neon = t === 7,
    store = t === 6,
    amber = t === 3 || t === 5;
  const glow = amber
    ? 0xffc690
    : store
      ? 0xfff3cf
      : neon
        ? prizeShop(t, h.variant)
          ? 0xffc880
          : 0xfa47c4
        : t === 1
          ? 0xf2efdf
          : 0xc4e4f4;
  let count = 0;
  const stand = (x, z, L, theta, high = 2.16, rows = 4) => {
    g.at(x, 0, z, theta, () => {
      const w = L - 0.094,
        n = min(
          t === 1 || store ? 12 : 6,
          Math.max(2, floor(w / (store ? LOAD : t === 1 ? 0.39 : 0.431))),
        );
      // Dark cases are read against a pale board.
      g.box(
        0,
        high * 0.5,
        -0.211,
        L,
        high,
        0.073,
        wood,
        t === 1 ? 0xc9bb9c : k.oak,
      );
      g.box(0, 0.183, 0.015, L, 0.364, 0.422, wood, k.pine);
      for (const s of [-1, 1])
        g.box(
          s * (L - 0.043) * 0.5,
          high * 0.5,
          0,
          0.043,
          high,
          0.42,
          metal,
          iron,
        );
      for (let j = 0; j <= rows; j++) {
        const y = 0.37 + ((high - 0.37) * j) / rows;
        g.box(0, y, 0, w, 0.034, 0.447, wood, k.pine);
        if (j > 0) g.box(0, y - 0.025, 0.176, w, 0.02, 0.025, filament, glow);
        // Every board of a general store is full to the edge, and its prices
        // are written by hand.
        if (store && j < rows)
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) / n - 0.5) * w;
            g.object(
              loads[
                (i * 3 + j * 5 + h.variant + round(99 + z * 7)) % loads.length
              ],
              u,
              y + 0.018,
              -0.02,
              0,
              1,
              g.random(),
            );
            g.object(
              "prices_" + "abc"[(i + 2 * j + h.variant) % 3],
              u,
              y + 0.002,
              0.226,
            );
            if ((i * 5 + j * 3 + h.variant) % 11 === 0 && j < rows - 1)
              g.object("goods_hang", u + 0.16, y + (high - 0.37) / rows, 0.235);
          }
        else if (j < rows)
          for (let i = 0; i < n; i++)
            merchandise(
              g,
              t,
              w * ((i + 0.5) / n - 0.5),
              y + 0.019,
              0.039,
              min(0.357, (0.81 * w) / n),
              i + 2 * j,
              issue(h.variant, count++),
              w / n,
            );
      }
      g.source(0, 1.27, 0.77, glow, 2.3, 2.64);
      // Dark cases drink the light: whoever sells them puts a tube on each shelf.
      if (t === 1 || store)
        for (let j = 1; j <= rows; j++)
          g.source(0, 0.3 + ((high - 0.37) * j) / rows, 0.4, glow, 6, 1.5);
    });
  };
  g.box(0, 1.325, back - 0.08, h.w - 0.231, 2.65, 0.147, plaster, 0x706258);
  if (neon) gamingRoom(g, h, k, back);
  else {
    stand(0, back + 0.264, h.w - 0.497, 0);
    const left = (h.corner || 1) * -1;
    const span = min(1.678, a - 0.32);
    stand(-left * (a / 2 + 0.065), -0.76, span, 0, 1.348, 2);
    stand(
      left * (a - 0.452),
      back * 0.481,
      min(2.3, -back - 0.945),
      (-left * PI) / 2,
      1.822,
      3,
    );
    g.box(left * a * 0.417, 0.47, -1.252, a * 0.82, 0.932, 0.722, wood, k.oak);
    g.box(
      left * a * 0.417,
      0.965,
      -1.252,
      a * 0.87,
      0.069,
      0.778,
      wood,
      k.pine,
    );
    const reg = left * a * 0.489;
    // Who mends radios keeps the money in a drawer, and a set for the ball game.
    if (t === 1)
      g.object("radio_valve", reg, 1, -1.26, 0.2 * left, 1, g.random());
    else if (store) {
      g.object("counter_goods", reg, 1, -1.26, 0, 1);
      // Cold drinks by the door, lit from inside.
      g.object("cooler", left * (a - 0.5), 0.02, -0.5, 0, 1, g.random());
      g.source(left * (a - 0.5), 1.2, 0.1, 0xe6f2ff, 2.6, 2.2);
    } else {
      g.box(reg, 1.074, -1.259, 0.373, 0.17, 0.266, metal, 0x888280);
      g.box(reg, 1.243, -1.285, 0.337, 0.212, 0.09, metal, iron);
      g.box(reg, 1.25, -1.231, 0.293, 0.177, 0.012, filament, 0x82a8ae);
    }
    label(g, left * a * 0.445, 0.56, -0.885, 0.56, 0.52, 32 + t, print);
    if (t === 1) {
      g.object("bench", left * a * 0.14, 1, -1.2, 0, 1, g.random());
      g.source(left * a * 0.14, 1.42, -1.0, 0xf3f6ff, 1.6, 1.2);
    }
    if (t === 3) {
      // Move the pickup clear of the register on either handed layout.
      const x = left * 0.384;
      deck(g, x, -1.122, left);
    }
  }
  for (let j = 0; j < 2; j++) {
    const z = -0.6 - j * 1.623;
    g.box(
      0,
      2.52,
      z,
      h.w * 0.76,
      0.062,
      0.1,
      tube,
      j && neon ? 0x3eacee : glow,
    );
    g.source(j ? -0.76 : 0.54, 2.12, z, glow, 3.68, 3.32);
  }
}
