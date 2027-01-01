import { turned } from "../buildings/turned.mjs";
import { stool } from "./shop-props.mjs";
import { MAT } from "../buildings/joinery.mjs";
import { broth, ramen } from "./donburi.mjs";
import { ladles, stockpots } from "./stockpot.mjs";
import { charcoal, yakitori } from "./roaster.mjs";
import {
  barShelf,
  sauces,
  pile,
  pitcher,
  shelves,
  cupboard,
  condiments,
} from "./pantry-ware.mjs";
import { boiler, coffeeSet } from "./kissaten.mjs";
import { disk } from "../buildings/little-forms.mjs";
import { menuRow, placesAtBar, ticketSpace } from "./orders.mjs";

const { min, floor, PI } = Math;
const { wood, metal, lining, plaster, tube, filament } = MAT;
import {
  black,
  iron,
  brass,
  lacquer,
  ivory,
  timber,
  label,
  cylinder,
  clockFace,
  panel,
} from "./shop-props.mjs";

function bowl(g, x, y, z, variant) {
  g.pad(x, y, z, 0.171, 0.16, 0.91, 0.08);
  g.isolated(9, () => ramen(g, x, y, z, variant));
}
// Where somebody eats noodles, somebody cooks them: between the fire and the
// bar, on a duckboard, in profile to the street. His round was made for these
// places (pot, bowl, board), so none of them moves without him.
export const COOK = { x: 0.58, y: 0.12, z: -2.06, bowl: [0.02, -1.27] };
export const cooks = (h, t) =>
  t === 4 && h.d >= 3.78 && h.w >= 4.5 && !!h.guests?.length;
function cook(g, p, variant) {
  const x = p + COOK.x;
  for (let i = -3; i <= 3; i++)
    g.box(x - 0.06, 0.103, COOK.z + i * 0.13, 1.15, 0.034, 0.1, wood, 0x8a6a48);
  for (const s of [-1, 1])
    g.box(
      x - 0.06 + s * 0.44,
      0.043,
      COOK.z,
      0.07,
      0.086,
      0.88,
      wood,
      0x6d5138,
    );
  const [dx, z] = COOK.bowl;
  g.pad(p + dx, 1.0075, z, 0.171, 0.16, 0.91, 0.08);
  g.isolated(9, () => broth(g, p + dx, 1.0075, z, variant));
  g.guest(x, COOK.y, COOK.z, -PI / 2, "cook");
}
function cup(g, x, z, col = 0xffefcf) {
  g.pad(x, 1.0075, z, 0.092, 0.092, 0.84, 0.105);
  g.isolated(1, () => {
    turned(
      g,
      x,
      1.0075,
      z,
      [
        [0, 0.026, 0x765646],
        [0.004, 0.026],
        [0.007, 0.03],
        [0.033, 0.032],
        [0.106, 0.0335],
        [0.111, 0.033],
        [0.112, 0.031],
        [0.11, 0.03],
        [0.091, 0.029, 0xcfab81],
      ],
      MAT.porcelain,
      col,
      22,
    );
    disk(g, x, 1.1, z, 0.0294, MAT.tea, 0x894410, 22);
  });
}

// The cloth rests on the board, follows its rounded nose, then hangs
// free. Continuous coordinates keep the two embroidered bands aligned.
function handTowel(g, x, ledge) {
  g.isolated(4, () => {
    const nr = 12;
    let last;
    let offset = 0;
    const path = [
      [1.011, 0.095],
      [1.013, 0.216],
      [1.013, 0.326],
      [1.009, 0.35],
      [0.998, 0.362],
      [0.974, 0.367],
      [0.901, 0.368],
      [0.801, 0.386],
    ];
    const id = g.random();
    for (let j = 0; j < path.length; j++) {
      const [y, z] = path[j];
      const row = [];
      for (let k = 0; k <= nr; k++) {
        const f = k / nr;
        const t =
          Math.sin(f * 12 + 0.47 * j) * 0.0034 + Math.cos(f * 22) * 0.0037;
        row.push([
          x + (f - 0.5) * 0.229 + (j > 4 ? 0.003 * (j - 4) : 0),
          y + (j === 7 ? 0.019 * (f - 0.5) + t : 0.36 * t),
          ledge + z + t * (j > 3 ? 1 : 0.15),
        ]);
      }
      if (j) {
        const [y0, z0] = path[j - 1];
        const dy = Math.hypot(y0 - y, z0 - z);
        for (let i = 0; i < nr; i++)
          g.face(
            row[i],
            row[i + 1],
            last[i + 1],
            last[i],
            MAT.towel,
            0xf5ebd3,
            { id, width: 1 / nr, height: dy, u: i / nr, v: -offset - dy },
          );
        offset += dy;
      }
      last = row;
    }
  });
}

// Sample light below each shelf along the real length of the bar.
// UVs run through all slices to keep a single piece of varnished wood.
function barTop(g, ledge, width, col) {
  g.isolated(1, () => {
    const pieces = Math.ceil(width / 0.172);
    const id = g.random();
    const profile = [
      [-0.353, 0.9285],
      [-0.353, 0.995],
      [-0.344, 1.0075],
      [0.338, 1.0075],
      [0.35, 1.002],
      [0.353, 0.992],
      [0.353, 0.943],
      [0.341, 0.9285],
    ];
    const pt = (x, [z, y]) => [x, y, ledge + z];
    for (let i = 0; i < pieces; i++) {
      const a = (i * width) / pieces - width * 0.5,
        b = ((i + 1) * width) / pieces - width * 0.5;
      for (let j = 1; j < profile.length; j++) {
        const P = profile[j - 1],
          Q = profile[j];
        const [dz, dy] = [Q[0] - P[0], Q[1] - P[1]];
        const segments = j === 3 ? 4 : 1;
        for (let r = 0; r < segments; r++) {
          const low = [P[0] + (dz * r) / segments, P[1] + (dy * r) / segments];
          const high = [
            P[0] + (dz * (r + 1)) / segments,
            P[1] + (dy * (r + 1)) / segments,
          ];
          g.face(
            pt(a, high),
            pt(b, high),
            pt(b, low),
            pt(a, low),
            MAT.counter,
            col,
            {
              id,
              u: a + width * 0.5,
              v: 0.353 - high[0] + 1.0075 - high[1],
              width: b - a,
              height: Math.hypot(dz, dy) / segments,
            },
          );
        }
      }
    }
    const l = -width / 2,
      r = -l;
    g.face(
      pt(l, profile[0]),
      pt(r, profile[0]),
      pt(r, profile[7]),
      pt(l, profile[7]),
      MAT.counter,
      col,
      { id },
    );
    for (const s of [-1, 1]) {
      const P = profile.map((p) => pt(s * r, p));
      if (s < 0) P.reverse();
      for (let i = 2; i < P.length; i++)
        g.face(P[0], P[i - 1], P[i], null, MAT.counter, col, { id });
    }
  });
}

function service(g, h, k, t) {
  const side = -(h.corner || -1);
  const x = side * (h.w / 2 - 0.224);
  g.at(x, 0, -1.69, (-side * PI) / 2, () => {
    g.box(0, 1.219, -0.026, 2.658, 2.446, 0.073, wood, k.oak);
    for (let j = 0; j <= 2; j++) {
      g.box((j - 1) * 1.17, 1.226, 0.022, 0.077, 2.45, 0.063, wood, k.pine);
    }
    clockFace(g, 0.664, 1.932, 0.061, 0.214);
    const id = t === 2 ? 63 : t === 0 ? 61 : 59;
    panel(g, -0.694, 1.768, 0.065, 0.431, 1.021, id, false, false, brass);
    panel(g, 0.036, 1.688, 0.068, 0.715, 0.864, 40 + t, false, false);
    g.box(0, 1.244, 0.123, 2.221, 0.042, 0.244, wood, k.pine);
    g.box(0, 1.205, 0.211, 2.15, 0.048, 0.035, filament, 0xffd392);
    for (let i = 0; i < 9; i++) {
      if (i > 1 && i < 6) continue;
      // Keep the side shelf clear of the large clock and its mount.
      const x = 0.207 * (i - 4);
      g.random();
      const H = 0.146 + g.random() * 0.073;
      barShelf(g, x, 1.265, 0.127, H, t === 2);
    }
    g.source(-0.149, 1.936, 0.576, 0xffbe6e, 2.68, 1.84);
  });
  for (let i = -1; i <= 1; i++) {
    const x = i * h.w * 0.21;
    g.rod([x, 2.463, -1.397], [x, 2.172, -1.397], 0.018, metal, black);
    cylinder(g, x, 2.054, -1.397, 0.286, 0.122, metal, 0x452a24, 10, 0.254);
    cylinder(g, x, 2.031, -1.397, 0.222, 0.024, filament, 0xffbd63, 10);
    g.source(x, 1.905, -1.395, 0xffda8b, 1.43, 1.351);
    // The varnish can catch the hanging brass shades only on the
    // counter plane in front of the serving rail.
    g.pad(x, 1.0075, -1.397, 0.17, 0.17, 0, 1.09, 0.927, 0.72, 0xffe6ce);
  }
  sauces(g, t, placesAtBar(h));
  handTowel(g, placesAtBar(h).towel, -1.02);
}

export function kitchen(g, h, k, t) {
  const a = h.w / 2,
    z = -min(h.d - 0.48, 3.3),
    cafe = t === 2;
  const ledge = -1.02,
    counter = h.w - 0.95;
  g.box(0, 0.485, ledge, counter, 0.958, 0.535, wood, k.oak);
  for (let i = 1; i < floor(counter / 0.181); i++)
    g.box(
      -counter / 2 + i * 0.181,
      0.453,
      ledge + 0.272,
      0.018,
      0.88,
      0.014,
      wood,
      k.pine,
    );
  barTop(g, ledge, counter + 0.132, h.variant % 2 ? 0x985228 : 0x943f20);
  g.box(0, 0.899, ledge + 0.288, counter, 0.03, 0.021, metal, brass);
  g.box(0, 0.085, ledge + 0.276, counter, 0.094, 0.048, metal, iron);
  // The stove and the bar leave a working aisle, with one return on corners.
  const side = h.corner || 1;
  if (h.corner && h.d > 4.5) {
    g.box(side * (a - 0.71), 0.476, -1.92, 0.498, 0.949, 1.25, wood, k.oak);
    g.box(side * (a - 0.71), 0.966, -1.96, 0.625, 0.079, 1.161, wood, 0xbc7c42);
    stool(g, side * (a - 0.163), -2.04, lacquer);
  }
  const { seats } = placesAtBar(h);
  for (const { index: j, x, stool: present } of seats) {
    if (present) stool(g, x, -0.348, cafe ? 0x924b3b : lacquer);
    // Nobody eats noodles where there is no bowl. Who drinks holds the cup.
    const who = present && h.guests?.find(([seat]) => seat === j)?.[1];
    const served = who && (who !== "salaryman" || (t === 4 && j % 2 === 0));
    if (served) g.guest(x, 0, -0.348, PI, who);
    if (cafe) {
      coffeeSet(g, x, 1.0075, ledge, h.variant + j);
    } else if (j % 2 === 0) {
      if (t === 0) yakitori(g, x, 1.0075, ledge + 0.085, h.variant + j);
      else bowl(g, x, 1.0075, ledge + 0.085, h.variant + j);
      if (t === 4) g.smoke(x, 1.138, ledge + 0.085, "bowl");
    }
    if (j % 2 === 1) condiments(g, x, 1.0075, ledge - 0.09, cafe);
    if (!served || who !== "elder") cup(g, x + 0.24, ledge + 0.13);
  }
  g.box(
    0,
    1.29,
    z - 0.139,
    h.w - 0.34,
    2.573,
    0.144,
    plaster,
    cafe ? 0x72412d : 0x9a6f4a,
  );
  g.box(0, 0.427, z + 0.26, h.w - 0.54, 0.851, 0.626, wood, k.oak);
  g.box(0, 0.872, z + 0.27, h.w - 0.452, 0.052, 0.658, metal, 0xb9ac95);
  const p = -0.209 * h.w;
  cooker(g, h, k, t, z, p);
  if (cooks(h, t)) cook(g, p, h.variant);
  pass(g, h, k, t, ledge);
  shelves(g, h, k, t, z, p);
  const work = h.w * 0.31;
  for (let j = 0; j < 2; j++) {
    const y = 1.145 + j * 0.467;
    g.box(work, y, z + 0.118, h.w * 0.251, 0.051, 0.365, wood, k.pine);
    for (let i = -1; i <= 1; i++) {
      const x = work + i * 0.273;
      if (j === 0 && i !== 1)
        g.isolated(9, () => pile(g, x, y + 0.0255, z + 0.135, 3, t, i + 1));
      else cupboard(g, x, y + 0.0255, z + 0.141, t);
    }
  }
  const { count, pitch, centre } = ticketSpace(h.w);
  g.isolated(7, () => {
    for (let i = 0; i < count; i++) {
      const x = centre + (i - (count - 1) * 0.5) * pitch;
      const ticket = menuRow(t, i, h.variant);
      const H = min(pitch * 3.47, 0.76),
        W = pitch - 0.018;
      const y = 1.926 + 0.011 * Math.cos(i * 13.9 + h.variant);
      g.box(x, y, z - 0.046, W, H, 0.043, wood, 0xb57940);
      label(
        g,
        x,
        y,
        z - 0.023,
        W - 0.014,
        H - 0.024,
        ticket,
        MAT.menu,
        0xedc088,
      );
      g.rod(
        [x, y + H * 0.453, z - 0.024],
        [x, y + H * 0.453, z - 0.018],
        0.017,
        metal,
        brass,
        7,
      );
    }
  });
  service(g, h, k, t);
  g.box(0, 2.425, -1.35, counter, 0.059, 0.139, tube, 0xffcf81);
  g.source(p, 1.74, z + 0.977, 0xffc583, 2.1, 2.85);
  g.source(0.96, 1.88, z + 0.752, 0xffb159, 3.69, 2.74);
  g.source(0, 1.925, -0.675, 0xffb95d, 3.38, 3.02);
}
// The steel splashback, order rail and cooker share one datum.
// A pan, coffee boiler or grill occupies the same service bay.
function cooker(g, h, k, t, z, p) {
  const steel = 0x6d7278;
  const ramen = t === 4,
    coffee = t === 2;
  g.at(p, 0, z, 0, () => {
    g.box(0, 1.53, -0.006, 1.516, 1.29, 0.138, metal, 0x535256);
    for (let j = -2; j <= 2; j++) {
      g.box(
        j * 0.285,
        1.474,
        0.062,
        0.28,
        1.137,
        0.014,
        metal,
        j === 0 ? 0x7d7772 : 0x706966,
      );
    }
    for (const s of [-1, 1])
      g.box(s * 0.734, 1.49, 0.082, 0.022, 1.17, 0.064, metal, iron);
    g.box(0, 2.222, 0.222, 1.546, 0.243, 0.687, metal, iron);
    g.box(0, 2.082, 0.515, 1.521, 0.084, 0.144, metal, steel);
    g.box(0, 2.037, 0.453, 1.175, 0.032, 0.069, filament, 0xffcb71);
    g.box(0, 1.847, 0.232, 1.522, 0.046, 0.039, metal, steel);
    for (const s of [-1, 1])
      g.rod(
        [s * 0.714, 1.852, 0.056],
        [s * 0.714, 1.852, 0.253],
        0.032,
        metal,
        iron,
      );
    if (coffee) {
      boiler(g);
    } else {
      // Recessed burner with a raised trivet and brass gas taps.
      g.box(0, 0.962, 0.319, 1.449, 0.134, 0.534, metal, black);
      g.box(0, 0.947, 0.587, 1.421, 0.089, 0.033, metal, steel);
      for (let j = -2; j <= 2; j++)
        g.rod(
          [j * 0.262, 0.951, 0.601],
          [j * 0.262, 0.951, 0.637],
          0.048,
          metal,
          brass,
          6,
        );
      if (ramen) stockpots(g, cooks(h, t));
      else charcoal(g, h.variant);
      ladles(g, h.variant);
    }
    g.source(0, 1.797, 0.666, 0xffbb60, 1.711, 1.568);
  });
}
function pass(g, h, k, t, ledge) {
  const coffee = t === 2,
    W = h.w - 0.95;
  const width = min(2.121, W * 0.53),
    offset = 0.048 * W;
  // A narrow lacquered ledge on the staff side. Orders clip to the
  // rail in the sequence they came in, with room for one more.
  g.at(offset, 1.01, ledge - 0.304, 0, () => {
    const base = coffee ? timber : 0x8e291b;
    g.box(0, 0.093, 0, width, 0.19, 0.085, wood, k.oak);
    g.box(0, 0.209, 0, width + 0.046, 0.047, 0.209, wood, base);
    g.box(0, 0.19, 0.105, width + 0.048, 0.015, 0.018, metal, brass);
    const count = 3 + (h.variant % 3);
    for (let j = 0; j < count; j++) {
      const u = (j + 0.522) * 0.126 - width * 0.5,
        H = 0.093 + 0.053 * g.random();
      g.box(
        u,
        0.184 - H * 0.5,
        0.051,
        0.096,
        H,
        0.008,
        lining,
        j % 3 ? ivory : 0xf9aa8a,
      );
      g.box(u, 0.167, 0.058, 0.091, 0.014, 0.011, lining, lacquer);
      for (let i = 0; i < 2; i++)
        g.box(
          u,
          0.135 - i * 0.017,
          0.057,
          0.061 - 0.012 * i,
          0.009,
          0.006,
          lining,
          iron,
        );
    }
    pitcher(g, width * 0.381, coffee);
  });
}
