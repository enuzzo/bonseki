import { accents } from "./mise.mjs";
import { wallCamera } from "./camera-sign.mjs";
import { MAT } from "../buildings/joinery.mjs";
import {
  arcadeWindow,
  shopSign,
  bladeSign,
  counterArt as art,
  prizeShop,
} from "./editions.mjs";
import { dimensionsOf } from "../streets/lot.mjs";
const { min, max, round, PI } = Math;
const { wood, metal, concrete, exposedGlass, print, tube } = MAT;
import {
  black,
  iron,
  brass,
  white,
  choose,
  label,
  drinks,
  crate,
  board,
  condenser,
  cycle,
  lantern,
  panel,
  chochin,
  blade,
  disc,
} from "./shop-props.mjs";

import { kitchen } from "./serving.mjs";
import { retail, records } from "./retail.mjs";
import { rooftop } from "../buildings/occupied-roof.mjs";
function canopy(g, w, y, shade) {
  const n = max(6, round(w / 0.201));
  for (let j = 0; j < n; j++) {
    const L = w * (j / n - 0.5),
      R = L + w / n;
    const a = j % 3 === 0 ? (shade === 0x203969 ? 0x344c65 : 0xc1b39b) : shade;
    g.face(
      [L, y, 0.734],
      [R, y, 0.734],
      [R, y + 0.28, -0.064],
      [L, y + 0.28, -0.064],
      wood,
      a,
    );
    g.face(
      [L, y + 0.28, -0.064],
      [R, y + 0.28, -0.064],
      [R, y, 0.734],
      [L, y, 0.734],
      wood,
      a,
    );
    g.box((L + R) / 2, y - 0.062, 0.732, R - L, 0.133, 0.026, wood, a);
  }
  for (const s of [-1, 1])
    g.rod(
      [s * (w * 0.5 - 0.046), y - 0.26, -0.063],
      [s * (w * 0.5 - 0.046), y - 0.013, 0.714],
      0.03,
      metal,
      iron,
    );
}
// Each strip is stitched over a rod. The attachment is straight, the
// loose ends project away from the bar. UVs follow the cotton.
function noren(g, x, panel, height, index, printId, variant) {
  const cols = 12,
    rows = 4,
    top = 2.276;
  const phase = variant * 3.1 + index * 2.7;
  const { sin, cos, hypot } = Math;
  const phaseX = (u, v) => 10.1 * u + phase + v * (0.54 + u * 0.88);
  function drape(u, v) {
    const phi = phaseX(u, v);
    const amplitude = v * (0.028 + 0.009 * sin(phase));
    const side = sin(phase * 0.83);
    const fold = sin(phi) + 0.275 * sin(2 * phi + 1.32);
    const drop =
      v *
      (0.045 + 0.019 * sin(phase) + 0.026 * v + v * 0.018 * sin(phi * 0.425));
    return [
      x + (u - 0.5) * (panel - 0.006 - 0.031 * v * v) + v * v * side * 0.013,
      top -
        height * v +
        v *
          v *
          (0.013 * cos(4.2 * u + phase) + 0.009 * fold + 0.008 * (u - 0.5)),
      0.146 + amplitude * fold + drop * v,
    ];
  }
  function point(i, j) {
    const u = i / cols,
      v = j / rows;
    const a = drape(u, v),
      p = drape(u + 0.002, v),
      q = drape(u, v + 0.002);
    const X = (a[2] - p[2]) / (p[0] - a[0]);
    const Y = (a[2] - q[2]) / (q[1] - a[1]);
    const len = hypot(X, Y, 1);
    return { p: a, n: [X / len, Y / len, 1 / len] };
  }
  let prev;
  for (let j = 0; j <= rows; j++) {
    const row = Array.from({ length: cols + 1 }, (_, i) => point(i, j));
    if (prev)
      for (let i = 0; i < cols; i++) {
        const a = row[i],
          b = row[i + 1],
          c = prev[i + 1],
          d = prev[i];
        g.face(a.p, b.p, c.p, d.p, print, white, {
          id: printId,
          normals: [a.n, b.n, c.n, d.n],
          u: 0.25 * (index + i / cols),
          width: 0.25 / cols,
          v: 1 - j / rows,
          height: 1 / rows,
        });
        // Dyed reverse. There is only one printed face.
        g.face(b.p, a.p, d.p, c.p, MAT.cloth, 0x681b21, { id: 0.48 });
      }
    prev = row;
  }
  for (const s of [-1, 1]) {
    const over = x + s * panel * 0.39;
    g.box(
      over,
      top + 0.018,
      0.136,
      min(0.064, panel * 0.173),
      0.066,
      0.057,
      MAT.cloth,
      0x641a20,
    );
  }
}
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
  if (!traditional) {
    g.box(0, top - 0.234, 0.138, w, 0.644, 0.263, metal, trim);
    panel(g, -0.352, top - 0.237, 0.264, span, 0.636, facing);
    panel(g, w * 0.5 - 0.402, top - 0.23, 0.263, 0.69, 0.651, icon);
    g.box(0, top + 0.141, 0.245, w + 0.073, 0.049, 0.079, tube, pop);
    if (t === 3 || t === 5 || v % 4 === 1)
      canopy(
        g,
        w - 0.064,
        top - 0.765,
        t === 3 ? 0x203969 : choose(g, [0x344c65, k.textile, 0x354157]),
      );
    else g.box(0, top - 0.593, 0.25, w, 0.074, 0.416, metal, iron);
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
    const width = w * 0.545;
    // The separate noren strips sample adjacent parts of a single print.
    g.box(0, 2.29, 0.116, width + 0.265, 0.049, 0.048, wood, k.pine);
    for (let j = 0; j < 4; j++) {
      let x = width * ((j + 0.5) / 4 - 0.5),
        height = 0.464 + g.random() * 0.038;
      g.isolated(1, () => noren(g, x, width / 4, height - 0.013, j, 48 + t, v));
    }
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
          t === 0 || t === 4 ? 0xff3923 : 0xffe6c4,
          t === 4 ? "chochin_old" : t === 0 ? "chochin_red" : "chochin_white",
          s > 0 ? 0.8 : 0.3,
        );
    }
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
  // Projecting acrylic in a deep double-sided enamel housing. Clamp and
  // back panel turn with the wall, so the legend reads from either side.
  const elevated = h.floors > 1,
    px = side * (a - 0.371),
    height = elevated ? (v % 3 === 0 ? 2.06 : 1.518) : 0.659;
  const y = (elevated ? 3.185 + 0.058 * (v % 7) : 2.43) + height / 2;
  const hung =
    !prizes &&
    (elevated ? blade(g, t, v % 3 === 0, px, y, height) : disc(g, t, px, y));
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
            j === 1 ? 0xffdd94 : 0xf95834,
            j === 1 ? "chochin_round" : "chochin_red_small",
            j / 2,
          );
        }
      } else {
        const w = min(h.d * 0.632, 3.17);
        const gamePrizes = t === 7 && v % 3;
        if (gamePrizes) {
          g.at(X, 0, 0, 0, () =>
            canopy(g, w - 0.054, 2.239, prizes ? 0x166266 : 0xa32936),
          );
          panel(g, X, 2.654, 0.221, w * 0.677, 0.423, facing);
        } else
          panel(g, X, 2.41, 0.016, w, 0.57, t === 3 ? art.listening : facing);
        // The listening room has its own cyan lightbox in every edition.
        const sideLight = t === 3 ? 0x72efff : d;
        g.box(X, 2.846, 0.172, w + 0.123, 0.043, 0.049, tube, sideLight);
        g.source(X, 2.349, 0.564, prizes ? pop : sideLight, 3.51, 3.21);
      }
      if (elevated && (v % 2 === 0 || t === 5)) {
        const x = h.corner * 0.097 * h.d;
        if (t === 5) wallCamera(g, x);
        else {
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
  const foot = site.entry;
  g.ledge(0, level - 0.148, 0, h.w + 0.349, 0.297, h.d + 0.359, wall, hue);
  g.box(0, level - 0.309, 0, h.w + 0.392, 0.048, h.d + 0.373, metal, iron);
  g.box(0, y / 2, -b + 0.196, h.w - 0.213, y, 0.25, wall, hue);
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
      g.box(x, y / 2, -setback - span / 2, 0.119, y, span, wall, hue);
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
        else drinks(g, -s * (a - 0.552), foot, 0.365, true);
      } else if (t === 6 || (t === 1 && v % 4 === 2)) {
        drinks(g, -s * (a - 0.568), foot, 0.369, t === 3 || v % 3 === 1);
      } else if (v % 2 || t === 4) {
        g.object("door_pots_a", -s * (x - 0.12), foot, 0.42, 0, 1, g.random());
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
          else if (v % 3 === 0) drinks(g, 0, 0, 0.369, t === 1);
          else g.object("door_pots_a", 0, 0, 0.3, 0, 1.1, g.random());
        });
    }
  });
  rooftop(g, h, k, level);
  if (h.corner) {
    const s = h.corner;
    g.at(a * s, 0, 0, (s * PI) / 2, () => {
      const z = 0.43 * s * h.d;
      g.box(z, level * 0.479, -0.036, 0.084, level * 0.918, 0.073, metal, iron);
      g.object("electric_meters", z, 1.74, 0, 0, 0.9);
      g.object("gas_meter", z - s * 0.72, 0.95, 0);
      condenser(g, s * h.d * 0.246, 1.588, 0, 0.78, true);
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
