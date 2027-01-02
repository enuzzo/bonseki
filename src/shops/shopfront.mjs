import { accents } from "./mise.mjs";
import { wallCamera } from "./camera-sign.mjs";
import { dress } from "./dress.mjs";
import { MAT } from "../buildings/joinery.mjs";
import {
  arcadeWindow,
  shopSign,
  bladeSign,
  counterArt as art,
  prizeShop,
} from "./editions.mjs";
import { dimensionsOf } from "../streets/lot.mjs";
const { min, PI } = Math;
const { wood, metal, concrete, exposedGlass, print, tube } = MAT;
import {
  black,
  iron,
  brass,
  label,
  vending,
  machineFor,
  crate,
  board,
  condenser,
  cycle,
  lantern,
  panel,
  chochin,
  blade,
  disc,
  dairy,
  FASCIA,
  ICON,
  awning,
  banner,
  emblem,
  fascia,
  gasMeter,
  hasBoards,
  meters,
  noren,
  passage,
  closing,
  shutter,
} from "./shop-props.mjs";

import { kitchen } from "./serving.mjs";
import { retail, records } from "./retail.mjs";
import { rooftop } from "../buildings/occupied-roof.mjs";
function signwork(g, h, k, t, meal) {
  const v = h.variant,
    prizes = prizeShop(t, v),
    icon = prizes ? art.emblem : 32 + t,
    { badge: facing, primary: pop, secondary: d } = shopSign(h),
    a = h.w / 2;
  // A shop may change its printed name. Its pictogram has separate ink:
  // the enamel icon uses the fixed palette, the capsule its straw rim.
  const iconLight = prizes ? 0xffcb72 : accents[t][0];
  const traditional = h.style === 1;
  const top = traditional ? 2.54 : 2.735,
    side = h.corner || (v % 2 === 1 ? -1 : 1);
  const w = min(h.w - 0.174, 5.23);
  const trim = traditional ? k.oak : iron;
  const span = meal && traditional ? w * 0.6 : w - 0.885;
  const arcade = t > 6,
    painted = hasBoards(h);
  if (!traditional) {
    if (arcade) {
      g.box(0, top - 0.234, 0.138, w, 0.644, 0.263, metal, trim);
      panel(g, -0.352, top - 0.237, 0.264, span, 0.636, facing);
      panel(g, w * 0.5 - 0.402, top - 0.23, 0.263, 0.69, 0.651, icon);
      g.box(0, top + 0.141, 0.245, w + 0.073, 0.049, 0.079, tube, pop);
      g.panelLight(-0.352, top - 0.237, 0.319, pop, 4.14, 3.53, span, 0.636);
      g.panelLight(
        w * 0.5 - 0.402,
        top - 0.23,
        0.318,
        iconLight,
        1.77,
        2.77,
        0.69,
        0.651,
      );
    } else {
      // The board, a hand's breadth, then the square box with the emblem, on a
      // shallow steel back that runs the whole front.
      const gap = 0.09,
        whole = FASCIA + gap + ICON,
        scale = min(1, (w - 0.06) / whole),
        y = top - 0.24;
      g.box(0, y, 0.035, w, 0.7, 0.07, metal, trim);
      fascia(g, t, painted, (-(gap + ICON) / 2) * scale, y, 0.07, scale);
      emblem(g, t, ((FASCIA + gap) / 2) * scale, y, 0.07, scale);
    }
    if (t === 3 || t === 5 || v % 4 === 1)
      awning(
        g,
        t === 3 ? "blue" : v % 3 === 1 ? "red" : "green",
        0,
        top - 0.6,
        0.02,
        w - 0.064,
      );
    else g.box(0, top - 0.593, 0.25, w, 0.074, 0.416, metal, iron);
  } else {
    const sake = v % 2 === 0;
    noren(g, t, 2.29, 0.14, min(1.15, (w * 0.6) / 2.4));
    for (const s of [-1, 1]) {
      const x = s * (a - 0.517),
        y = 1.94 + (s > 0 ? 0.079 : 0);
      g.rod([x, 2.566, 0.269], [x, y, 0.269], 0.023, metal, iron);
      // The café has its name on a lantern of its own.
      if (t === 2) lantern(g, x, y, 0.269, 0.22, 0xffb875, 63);
      else
        chochin(
          g,
          x,
          y,
          0.269,
          0.22,
          t === 0 && !(sake && s > 0) ? 0xff3923 : 0xffc46a,
          // Lanterns that say what is sold hang only where it is sold.
          t
            ? "chochin_round"
            : s < 0
              ? "chochin_red"
              : sake
                ? "chochin_white"
                : "chochin_old",
          s > 0 ? 0.8 : 0.3,
        );
    }
    if (!fascia(g, t, false, 0, 2.56, 0.04, 0.5)) {
      panel(
        g,
        0,
        2.547,
        0.052,
        min(1.75, h.w * 0.431),
        0.315,
        facing,
        false,
        false,
        k.oak,
      );
      g.box(0, 2.403, 0.411, w - 0.25, 0.048, 0.067, tube, 0xffcb76);
    }
  }
  // Projecting acrylic in a deep double-sided enamel housing. Clamp and
  // back panel turn with the wall, so the legend reads from either side.
  const elevated = h.floors > 1,
    px = side * (a - 0.371),
    height = elevated ? (v % 3 === 0 ? 2.06 : 1.518) : 0.659;
  const y = (elevated ? 3.185 + 0.058 * (v % 7) : 2.43) + height / 2;
  const hung =
    !prizes &&
    (elevated
      ? blade(g, t, v % 7 > 2 ? 1 : 0, px, y, height)
      : disc(g, t, px, y));
  if (!hung) {
    for (const q of [-1, 1])
      g.box(
        px,
        y + q * height * 0.289,
        0.126,
        0.094,
        0.084,
        0.783,
        metal,
        iron,
      );
    const print = elevated
      ? bladeSign(h, v % 3 === 0)
      : { id: icon, glow: pop };
    g.at(px, y, 0.462, PI * 0.5, () => {
      panel(g, 0, 0, 0, 0.643, height, print.id, true, true, trim);
      g.box(-0.322, 0, 0, 0.024, height - 0.035, 0.045, tube, print.glow);
      g.panelLight(0, 0, 0, print.glow, 4.25, 3.78, 0.643, height, true);
      g.isolated(0, () => {
        // Bent metal returns over both skins, with a pair of press studs
        // at each clamp. These sit outside the printed area.
        for (const q of [-1, 1]) {
          const edge = q * height * 0.5;
          g.box(0, edge, 0, 0.673, 0.031, 0.152, metal, 0x7d7a73);
          g.box(0.305, q * height * 0.289, 0, 0.031, 0.127, 0.127, metal, iron);
          for (const sign of [-1, 1])
            g.rod(
              [0.305, q * height * 0.289, 0.06 * sign],
              [0.305, q * height * 0.289, 0.074 * sign],
              0.026,
              metal,
              brass,
              6,
            );
        }
      });
    });
  }
  if (h.corner)
    g.at(h.corner * a, 0, -h.d * 0.5, (h.corner * PI) / 2, () => {
      const X = -h.corner * (h.d * 0.5 - Math.min(1.546, h.d * 0.35));
      if (traditional) {
        const size = min(h.d * 0.387, 2.248);
        g.box(X, 2.284, 0.116, size + 0.24, 0.084, 0.12, wood, trim);
        for (let j = 0; j < 3; j++) {
          const x = X - 0.739 + j * 0.688;
          g.box(x, 2.12, 0.154, 0.028, 0.353, 0.028, metal, black);
          chochin(
            g,
            x,
            1.921,
            0.157,
            0.148,
            j === 1 || (t && t !== 4) ? 0xffdd94 : 0xf95834,
            j === 1 || (t && t !== 4) ? "chochin_round" : "chochin_red_small",
            j / 2,
          );
        }
      } else {
        const w = min(h.d * 0.632, 3.17);
        const gamePrizes = t === 7 && v % 3;
        if (gamePrizes) {
          awning(g, prizes ? "green" : "red", X, 2.51, 0.02, w - 0.054);
          panel(g, X, 2.654, 0.221, w * 0.677, 0.423, facing);
        } else if (!fascia(g, t, painted, X, 2.43, 0.02, w / FASCIA))
          panel(g, X, 2.41, 0.016, w, 0.57, facing);
        if (arcade) {
          g.box(X, 2.846, 0.172, w + 0.123, 0.043, 0.049, tube, d);
          g.source(X, 2.349, 0.564, prizes ? pop : d, 3.51, 3.21);
        }
      }
      if (elevated && (v % 2 === 0 || t === 5)) {
        const x = h.corner * 0.097 * h.d;
        if (t === 5) wallCamera(g, x);
        else if (!emblem(g, t, x, 3.75, 0.02, 1.5)) {
          panel(g, x, 3.75, 0.28, 0.981, 0.991, icon);
          // Two independent brackets and a conduit rather than an opaque
          // slab that would fill the 23 cm gap to the wall in a side view.
          g.isolated(2, () => {
            for (const s of [-1, 1]) {
              g.box(
                x,
                3.75 + s * 0.467,
                0.28,
                1.012,
                0.037,
                0.136,
                metal,
                0x806f60,
              );
              const u = x + 0.347 * s;
              g.box(u, 3.75, -0.03, 0.095, 0.84, 0.105, metal, iron);
              for (const v of [-1, 1]) {
                g.box(
                  u,
                  3.75 + v * 0.32,
                  0.113,
                  0.054,
                  0.047,
                  0.236,
                  metal,
                  black,
                );
                g.rod(
                  [x + 0.456 * s, 3.75 + v * 0.393, 0.33],
                  [x + 0.456 * s, 3.75 + v * 0.393, 0.35],
                  0.036,
                  metal,
                  brass,
                  6,
                );
              }
              g.rod([u, 3.592, 0.019], [u, 3.429, 0.216], 0.03, metal, iron);
            }
            g.rod([x, 3.737, 0.223], [x, 3.631, 0.114], 0.031, metal, black, 6);
            g.rod(
              [x, 3.631, 0.114],
              [x, 3.675, -0.022],
              0.031,
              metal,
              black,
              6,
            );
          });
        }
        g.panelLight(x, 3.75, 0.335, iconLight, 4.63, 3.41, 0.981, 0.991);
      }
    });
}

export function storefront(g, h, k, site) {
  const t = h.shop - 1,
    a = h.w / 2,
    b = h.d / 2,
    { level } = dimensionsOf(h);
  const y = level - 0.315,
    meal = [0, 2, 4].includes(t);
  const traditional = h.style === 1;
  const v = h.variant;
  const wall = traditional ? wood : concrete;
  const hue = traditional ? k.oak : k.tint;
  const coat = dress(h);
  const foot = site.entry;
  g.ledge(0, level - 0.148, 0, h.w + 0.349, 0.297, h.d + 0.359, wall, hue);
  g.box(0, level - 0.309, 0, h.w + 0.392, 0.048, h.d + 0.373, metal, iron);
  // Walls stand on the street; a thin lining shows what the room is made of.
  g.wall(0, y / 2, -b + 0.196, h.w - 0.213, y, 0.25, coat.finish, coat.colour);
  const lined = (x, z, w, d) =>
    g.wall(x, y / 2, z, w, y - 0.02, d, coat.lining, coat.tone);
  lined(0, -b + 0.33, h.w - 0.36, 0.016);
  g.at(0, 0, b, 0, () => {
    for (const s of [-1, 1]) {
      const x = (a - 0.137) * s;
      g.box(
        x,
        y / 2,
        -0.141,
        0.163,
        y,
        0.173,
        traditional ? wood : metal,
        traditional ? k.oak : iron,
      );
      g.box(x, y / 2, -h.d + 0.182, 0.164, y, 0.166, wood, k.oak);
      const setback = h.corner === s ? min(2.993, h.d * 0.65) : 0.16;
      const span = h.d - setback - 0.188;
      const middle = -setback - span / 2;
      g.wall(x, y / 2, middle, 0.119, y, span, coat.finish, coat.colour);
      lined(x - s * 0.068, middle, 0.016, span - 0.02);
      if (h.corner === s) {
        g.at(x, 0, -setback / 2, (s * PI) / 2, () => {
          const between = arcadeWindow(h);
          const mullion = between ? (between - setback / 2) * s : 0;
          g.box(
            mullion,
            y / 2,
            0,
            between ? 0.033 : 0.067,
            y,
            0.089,
            metal,
            iron,
          );
          if (!meal)
            label(g, 0, y / 2, -0.031, setback - 0.129, y, 0, exposedGlass);
          g.box(0, 0.154, -0.073, setback, 0.282, 0.113, wood, k.oak);
          g.box(0, y - 0.244, 0.013, setback, 0.431, 0.14, wood, k.pine);
        });
      }
    }
    if (meal) kitchen(g, h, k, t);
    else {
      retail(g, h, k, t);
      const L = (h.w - 0.33) / 3;
      for (let j = -1; j < 2; j++) {
        label(g, j * L, 1.117, -0.158, L - 0.045, 2.167, 0, exposedGlass);
        if (j !== 0) g.box(j * L, 0.162, -0.147, L, 0.277, 0.073, metal, iron);
      }
      if ((t === 1 || t === 6) && v % 4 === 0)
        closing(g, L, 2.3, -0.1, L - 0.05);
      for (const s of [-1, 1])
        g.box(s * L * 0.5, 1.124, -0.132, 0.068, 2.243, 0.094, metal, iron);
      g.box(L * 0.5 - 0.085, 0.991, -0.026, 0.028, 0.602, 0.062, metal, brass);
    }
    g.box(0, y - 0.183, -0.108, h.w - 0.173, 0.364, 0.194, wood, k.oak);
    // On a steep bank, all light furniture stays on the raised deck.
    signwork(g, h, k, t, meal);
    if (!site.dock && foot > -0.41 && foot < -0.1) {
      const s = h.corner || (v % 2 ? 1 : -1);
      const x = a - 0.497;
      if (t === 3) {
        const span = Math.min(1.206, a - 0.76);
        records(g, s * (a - 0.23 - span / 2), foot, 0.36, span, v);
        if (h.corner && v % 2 === 0)
          g.object(
            "door_pots_b",
            -s * (x - 0.12),
            foot,
            0.42,
            0,
            1,
            g.random(),
          );
        else vending(g, machineFor(t, v), foot, -s, a - 0.08);
      } else if (t === 6 || (t === 1 && v % 4 === 2)) {
        vending(g, machineFor(t, v), foot, -s, a - 0.08);
      } else if (v % 2 || t === 4) {
        g.object("door_pots_a", -s * (x - 0.12), foot, 0.42, 0, 1, g.random());
      } else if (t === 2) {
        banner(g, -s * (x - 0.1), foot, 0.14);
      } else {
        crate(g, -s * x, foot, 0.4, "stack");
      }
      if (t !== 3 && (v % 2 || meal))
        board(g, s * x, foot, 0.557, t, -s * 0.246);
      else if (t !== 3)
        g.object(
          "door_pots_b",
          s * (x - 0.12),
          foot,
          0.44,
          0,
          0.94,
          g.random(),
        );
      if (h.w > 4.99 && meal) {
        crate(g, -s * (x - 1.02), foot, 0.36, "yellow");
        crate(g, -s * (x - 1.02), foot + 0.33, 0.35, "red");
      }
      if (h.corner)
        g.at(s * a, foot, -0.595 * h.d, PI * 0.5 * s, () => {
          if (t === 3 || v % 3 === 1) cycle(g, 0, 0, 0.404, 0.048);
          else if (v % 3 === 0) {
            vending(g, machineFor(t, v, true), 0);
            g.object(
              t % 2 ? "bin_orange" : "bin_double",
              0.82,
              0,
              0.26,
              0.1 * (g.random() - 0.5),
              0.93,
              g.random(),
            );
          } else g.object("door_pots_a", 0, 0, 0.3, 0, 1.1, g.random());
        });
    }
  });
  if (h.dairy) {
    const s = -(h.corner || -1);
    g.at(s * (a - 0.075), 0, b, (s * PI) / 2, () => dairy(g, h.dairy, s));
  }
  for (const s of [-1, 1])
    if (s !== h.corner)
      g.isolated(0, () =>
        g.at(s * (a - 0.075), 0, b, (s * PI) / 2, () =>
          passage(
            g,
            h,
            s,
            !site.dock && foot > -0.41 && foot < -0.1 ? foot : null,
            level - 0.29,
            h.dairy && s === -(h.corner || -1) ? 2.1 : 0,
            t,
          ),
        ),
      );
  rooftop(g, h, k, level);
  if (h.corner) {
    const s = h.corner;
    g.at(a * s, 0, 0, (s * PI) / 2, () => {
      const z = 0.43 * s * h.d;
      g.box(z, level * 0.479, -0.036, 0.084, level * 0.918, 0.073, metal, iron);
      g.isolated(0, () => {
        meters(g, z, 1.74, 0.9, level - 0.29);
        gasMeter(g, z - s * 0.72, 0.95);
      });
      condenser(g, s * h.d * 0.246, 1.588, 0, 0.78, true);
      // Behind the open corner of a deep shop: the door of its store, shut.
      if (h.style !== 1 && h.d > 6.9 && (t === 3 || v % 3))
        g.isolated(0, () =>
          shutter(g, s * (3.97 - h.d / 2), 0.02, 1.5, 2.02, v),
        );
      g.box(
        s * h.d * 0.346,
        1.368,
        0.131,
        h.d * 0.196,
        0.054,
        0.064,
        metal,
        iron,
      );
    });
  }
}
