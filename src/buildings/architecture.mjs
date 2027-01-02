import { teaLantern, cottonRail, porchSteps } from "./tea-door.mjs";
import { shopEditions } from "../shops/editions.mjs";
import { storefront } from "../shops/shopfront.mjs";
import { dress } from "../shops/dress.mjs";
import { lighthouse } from "./faro.mjs";
import { mansion } from "./mansion.mjs";
import { skyscraper } from "./skyscraper.mjs";
import { coastHouse } from "./coast-house.mjs";
import { riviera, surroundings } from "./riviera.mjs";
import { talo } from "./talo.mjs";
import { grade } from "./grades.mjs";
import { sixMats } from "./six-mats.mjs";
import { tileSheet } from "./kawara.mjs";
import { joinery, MAT } from "./joinery.mjs";
import {
  dimensionsOf,
  foundation,
  footHouse,
  frame as lotFrame,
} from "../streets/lot.mjs";
const { min, max, ceil, round, PI, abs, cos, sin } = Math;
const {
  stone,
  wood,
  tile,
  ridge,
  glass,
  shoji,
  metal,
  brick,
  lamp,
  concrete,
  plaster,
  blind,
  moss,
  deck,
  clear,
  lining,
} = MAT;
const iron = 0x323535,
  bronze = 0x8c6339,
  soot = 0x31271e,
  pale = 0xded6bd,
  lime = 0xe7d9bb;
const trimTones = [0x476665, 0x964e38, 0x785339, 0x344c55, 0x84905b];
const roofTones = [0xa34b2b, 0x68544d, 0xaf5939, 0x46525c, 0x68705b];
const stucco = [0xf1dfbc, 0xf5ebd6, 0xdf926d, 0xbbc5c6, 0xadba98];
const tileTones = [0x3e4547, 0x6a6860, 0x815344, 0x343b47, 0x55605c];
function skins(h) {
  const v = h.variant - 1;
  const wall = h.finish || 0;
  return {
    oak: [0x593522, 0x48352a, 0x71442b, 0x4f3026][v % 4],
    pine: [0x916345, 0xa26c3f, 0x885136, 0x704128][v % 4],
    tint: stucco[wall],
    trim: trimTones[wall || v % 5],
    roof: h.style === 1 ? tileTones[wall] : roofTones[wall || v % 4],
    textile: [0x324763, 0x914029, 0x895438, 0x2d594d][(v + wall) % 4],
  };
}
// A genuine recess and a separate plane of glazing. Its normal points
// outside the room and stays in the facade's local space.
function pane(g, x, y, z, w, h, m = glass, c = 0xa7bab5, opt) {
  g.face(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    m,
    c,
    opt,
  );
}
function frame(g, x, y, z, w, h, t, d, col, material = wood) {
  for (const s of [-1, 1]) {
    g.box(x + (s * (w - t)) / 2, y, z, t, h, d, material, col);
    g.box(x, y + (s * (h - t)) / 2, z, w - 2 * t, t, d, material, col);
  }
}
function lampion(g, x, y, z, h = 0.44, c = 0xffcb76) {
  g.lantern(x, y, z, h);
  // A plain one of ochre paper at a private door.
  g.object("chochin_round", x, y + h * 0.62, z, x, (h * 1.05) / 0.45, 0.4);
}
// The floor of a shop, inside its threshold. In squares of half a metre, because
// each corner takes the light of the lamps above it.
function shopFloor(g, w, d, [material, colour]) {
  const m = ceil(w / 0.5),
    n = ceil(d / 0.5),
    at = (i, j) => [w * (i / m - 0.5), 0.006, d * (0.5 - j / n)];
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      const four = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      g.face(...four, material, colour, {
        id: 0.5,
        mapAt: four.map(([x, , z]) => [x, -z]),
      });
    }
}
// Foundation is inset a few centimetres. The mass seen on a steep bank
// breaks open into braced piles anchored individually on the rock below.
function substructure(g, h, site, k, gate) {
  const { box, rod } = g;
  const { lo, piers, piles } = site;
  const { w, d, style } = h;
  const cast = style === 2 || style >= 4;
  const slab = cast ? concrete : stone;
  if (piles) {
    for (const [x, z, y] of piers) {
      const t = cast ? 0.35 : 0.23;
      if (y < -0.22)
        box(
          x,
          (y - 0.43) / 2,
          z,
          t,
          -y - 0.03,
          t,
          cast ? concrete : wood,
          cast ? 0xb7b4a9 : k.oak,
        );
      box(x, y + 0.075, z, t + 0.21, 0.36, t + 0.21, stone, 0x908a7e);
      if (y < -0.5) box(x, -0.344, z, t + 0.09, 0.145, t + 0.09, metal, iron);
    }
    for (let i = 1; i < piers.length; i++) {
      const [a, z, y] = piers[i - 1],
        [b, v, t] = piers[i];
      if (z !== v) continue;
      box((a + b) / 2, -0.32, z, b - a + 0.18, 0.19, 0.18, wood, k.oak);
      if (max(y, t) < -1.75 && !cast) {
        const end = max(y, t, -2.61) + 0.36;
        rod([a, end, z], [b, -0.44, z], 0.097, wood, k.pine);
        rod([a, -0.44, z - 0.065], [b, end, z - 0.065], 0.084, wood, k.pine);
      }
    }
  } else {
    const height = -lo + 0.115;
    box(
      0,
      -0.135 - height * 0.5,
      0,
      w - 0.24,
      height,
      d - 0.24,
      slab,
      cast ? 0xb7afa4 : 0xa99c86,
    );
    if (-lo > 0.9 && style === 0)
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const n = ceil(height / 0.28);
          for (let j = 0; j < n; j++)
            box(
              x * (w / 2 - 0.23),
              -0.15 - ((j + 0.5) * height) / n,
              z * (d / 2 - 0.23),
              j % 2 ? 0.28 : 0.38,
              height / n - 0.012,
              j % 2 ? 0.38 : 0.28,
              stone,
              0xc0ad90,
            );
        }
  }
  box(0, -0.133, 0, w, 0.215, d, slab, cast ? 0xd4cdc1 : 0x958975);
  box(
    0,
    -0.026,
    0,
    w + 0.022,
    0.057,
    d + 0.022,
    style === 0 || style === 3 ? stone : deck,
    style === 0 || style === 3 ? 0xc7b99f : k.pine,
  );
  if (h.shop)
    g.isolated(0, () => shopFloor(g, w - 0.2, d - 0.2, dress(h).under));
  if (site.dock) {
    // Dock cantilever is carried by two diagonal brackets. A steel
    // ladder dips below the waterline in place of a floating tread.
    box(0, -0.069, d / 2 + 0.348, 1.69, 0.105, 0.739, deck, k.pine);
    for (const dir of [-1, 1]) {
      const x = 0.611 * dir;
      box(x, -0.168, d / 2 + 0.196, 0.103, 0.119, 1.04, wood, k.oak);
      rod(
        [x, -0.185, d / 2 + 0.573],
        [x, -0.494, d / 2 - 0.229],
        0.11,
        wood,
        k.oak,
      );
      rod(
        [dir * 0.255, 0.299, d / 2 + 0.745],
        [dir * 0.255, -2.015, d / 2 + 0.745],
        0.043,
        metal,
        0x776b4d,
        7,
      );
      rod(
        [dir * 0.255, 0.299, d / 2 + 0.745],
        [dir * 0.255, 0.299, d / 2 + 0.489],
        0.043,
        metal,
        0x776b4d,
        7,
      );
      rod(
        [dir * 0.255, 0.299, d / 2 + 0.489],
        [dir * 0.255, -0.026, d / 2 + 0.489],
        0.043,
        metal,
        0x776b4d,
        7,
      );
    }
    for (let i = 0; i < 7; i++)
      box(
        0,
        -0.154 - i * 0.279,
        d / 2 + 0.745,
        0.51,
        0.041,
        0.092,
        metal,
        0x856649,
      );
  } else {
    for (const [x, z, wid, deep, top, level] of site.treads) {
      const tread = gate ? MAT.cutStone : slab;
      const bottom = min(top - 0.094, level - 0.129);
      box(
        x,
        (bottom + top - 0.054) / 2,
        z,
        wid - 0.047,
        top - 0.054 - bottom,
        deep - 0.035,
        tread,
        cast ? 0xa9a397 : 0x938776,
      );
      box(
        x,
        top - 0.028,
        z,
        wid,
        0.057,
        deep,
        tread,
        cast ? 0xd4cdc1 : 0xc2b7a3,
      );
    }
  }
}

function cottageWindow(g, x, y, w, height, k, shutters = false) {
  const { box } = g;
  const c = 0x9a7958;
  box(x, y, 0.024, w + 0.17, height + 0.18, 0.081, wood, soot);
  frame(g, x, y, 0.095, w + 0.12, height + 0.14, 0.105, 0.162, k.oak);
  pane(g, x, y, 0.075, w - 0.09, height - 0.06, glass, 0x8c9d92);
  for (const s of [-1, 1])
    box(
      x,
      y + (height * s) / 2,
      s < 0 ? 0.149 : 0.114,
      w + 0.26,
      0.095,
      s < 0 ? 0.225 : 0.178,
      wood,
      s < 0 ? k.pine : k.oak,
    );
  box(x, y, 0.101, 0.063, height, 0.082, wood, c);
  box(x, y + 0.11, 0.099, w - 0.09, 0.055, 0.065, wood, c);
  if (w > 1.18)
    for (const s of [-1, 1])
      box(x + (s * w) / 4, y, 0.094, 0.031, height - 0.08, 0.044, wood, c);
  if (shutters)
    for (const s of [-1, 1]) {
      const size = min(w * 0.435, 0.41),
        u = x + s * ((w + size) / 2 + 0.11);
      box(u, y, 0.112, size, height, 0.065, deck, k.trim);
      for (const f of [-1, 1])
        box(
          u,
          y + f * height * 0.34,
          0.153,
          size + 0.015,
          0.061,
          0.041,
          wood,
          k.trim,
        );
      g.rod(
        [u - size * 0.4, y - 0.35 * height, 0.16],
        [u + size * 0.4, y + 0.35 * height, 0.16],
        0.05,
        wood,
        k.trim,
      );
    }
}
function door(g, x, k) {
  const { box, rod } = g;
  box(x, 0.874, 0.036, 1.21, 1.77, 0.1, wood, soot);
  box(x, 0.955, 0.111, 0.96, 1.89, 0.06, deck, k.trim);
  for (let j = 0; j < 7; j++)
    box(
      x + (j - 3) * 0.131,
      0.981,
      0.157,
      0.122,
      1.886,
      0.052,
      wood,
      k.trim,
      0.86 + 0.22 * g.random(),
    );
  for (const s of [-1, 1])
    box(x + 0.54 * s, 0.88, 0.13, 0.14, 1.76, 0.18, stone, 0xc3ac8e);
  // Individual stones and a curved door head, including the keystone.
  for (let j = 0; j < 11; j++) {
    const a = (PI * j) / 11,
      b = (PI * (j + 1)) / 11,
      q = (a + b) / 2;
    rod(
      [x + 0.54 * cos(a), 1.76 + 0.54 * sin(a), 0.13],
      [x + 0.54 * cos(b), 1.76 + 0.54 * sin(b), 0.13],
      j === 5 ? 0.18 : 0.143,
      stone,
      j === 5 ? pale : 0xc2ab8f,
    );
    g.face(
      [x, 1.74, 0.146],
      [x + 0.485 * cos(a), 1.76 + 0.485 * sin(a), 0.147],
      [x + 0.485 * cos(b), 1.76 + 0.485 * sin(b), 0.147],
      null,
      wood,
      k.trim,
    );
  }
  for (const y of [0.42, 1.56]) {
    box(x - 0.142, y, 0.202, 0.702, 0.061, 0.038, metal, iron);
    box(x - 0.437, y, 0.212, 0.059, 0.21, 0.05, metal, iron);
  }
  box(x + 0.33, 1.033, 0.21, 0.098, 0.17, 0.038, metal, bronze);
  rod(
    [x + 0.33, 1.045, 0.203],
    [x + 0.33, 1.045, 0.294],
    0.067,
    metal,
    0xc59749,
    8,
  );
}
// One row overlaps its downhill neighbour, the break survives an oblique
// view while the individual seams are filtered with fragment derivatives.
function pitched(g, half, run, y, rise, k, japan = false) {
  const { box, rod, face } = g;
  const over = japan ? 0.7 : 0.355;
  const extent = half + over;
  const slope = rise / run;
  const drop = run + over;
  const rows = ceil(
    (drop * Math.sqrt(1 + slope * slope)) / (japan ? 0.305 : 0.228),
  );
  const step = drop / rows;
  // A continuous wall plate sits just under both lower roof edges.
  for (const s of [-1, 1])
    box(
      0,
      y - 0.167,
      s * (run - 0.063),
      half * 2 + 0.111,
      0.186,
      0.216,
      wood,
      k.oak,
    );
  function high(t) {
    return y + rise - t * slope;
  }
  for (const a of [0, PI])
    g.at(0, 0, 0, a, () => {
      face(
        [-extent, high(drop) - 0.081, drop],
        [extent, high(drop) - 0.081, drop],
        [extent, y + rise - 0.09, 0],
        [-extent, y + rise - 0.09, 0],
        wood,
        k.oak,
      );
      g.pitch(
        [-extent, high(drop) + 0.027, drop + 0.038],
        [extent, high(drop) + 0.027, drop + 0.038],
        [-extent, y + rise + 0.028, 0],
        japan ? 1 : 0.86,
      );
      // Soffit seen from below.
      face(
        [-extent, y + rise - 0.11, 0],
        [extent, y + rise - 0.11, 0],
        [extent, high(drop) - 0.1, drop],
        [-extent, high(drop) - 0.1, drop],
        wood,
        k.oak,
      );
      if (!japan)
        for (let i = 0; i < rows; i++) {
          const v = drop - i * step,
            u = v - step,
            a = high(v) + 0.048,
            b = high(u);
          const opts = {
            id: (i % 2) * 0.5 + 0.02 * g.random(),
            shade: 0.94 + 0.102 * g.random(),
            v: i,
          };
          face(
            [-extent, a, v],
            [extent, a, v],
            [extent, b, u],
            [-extent, b, u],
            tile,
            k.roof,
            opts,
          );
          face(
            [-extent, high(v) - 0.018, v],
            [extent, high(v) - 0.018, v],
            [extent, a, v],
            [-extent, a, v],
            ridge,
            k.roof,
            { shade: 0.64 },
          );
        }
      const e = high(drop);
      box(
        0,
        e - 0.068,
        drop - 0.02,
        extent * 2 + 0.046,
        0.162,
        0.13,
        wood,
        k.oak,
      );
      for (const side of [-1, 1]) {
        const x = side * extent;
        rod(
          [x, e - 0.053, drop + 0.045],
          [x, y + rise - 0.038, 0],
          0.17,
          wood,
          k.oak,
        );
        rod(
          [x, e + 0.043, drop + 0.04],
          [x, y + rise + 0.068, 0],
          japan ? 0.16 : 0.11,
          ridge,
          k.roof,
          8,
        );
      }
      if (japan) {
        const n = tileSheet(
          g,
          extent * 2,
          drop + 0.042,
          0,
          e,
          y + rise,
          k.roof,
        );
        for (let i = 0; i <= n; i++) {
          const x = extent * ((i / n) * 2 - 1);
          if (!(i % 2))
            box(x, e - 0.154, drop - 0.23, 0.094, 0.113, 0.43, wood, k.pine);
        }
      } else {
        rod(
          [-extent, e - 0.052, drop + 0.079],
          [extent, e - 0.052, drop + 0.079],
          0.09,
          metal,
          0x68584a,
          7,
        );
      }
    });
  const ends = extent + 0.068;
  rod(
    [-ends, y + rise + 0.087, 0],
    [ends, y + rise + 0.087, 0],
    japan ? 0.26 : 0.211,
    ridge,
    k.roof,
    10,
  );
  if (japan) {
    box(0, y + rise + 0.19, 0, ends * 2, 0.089, 0.215, ridge, k.roof);
    for (const s of [-1, 1])
      box(
        (ends - 0.1) * s,
        y + rise + 0.234,
        0,
        0.225,
        0.21,
        0.225,
        ridge,
        k.roof,
      );
  }
}
function gable(g, w, y, top, k, medieval) {
  const { box, rod, face } = g;
  face(
    [-w, y - 0.06, 0],
    [w, y - 0.06, 0],
    [0, y + top + 0.066, 0],
    null,
    plaster,
    k.tint,
  );
  box(0, y, 0.057, w * 2 + 0.1, 0.148, 0.166, wood, k.oak);
  for (const side of [-1, 1]) {
    rod([0, y + top, 0.065], [side * w, y, 0.065], 0.15, wood, k.oak);
    if (medieval)
      rod(
        [side * w * 0.313, y + 0.098, 0.053],
        [side * w * 0.72, y + 0.27 * top, 0.053],
        0.119,
        wood,
        k.oak,
      );
  }
  const posts = medieval ? 3 : 2;
  for (let i = -posts; i <= posts; i++) {
    const height = top * (1 - abs(i) / (posts + 1));
    box(
      (w * i) / (posts + 1),
      y + height * 0.5,
      0.052,
      medieval ? 0.111 : 0.092,
      height,
      0.116,
      wood,
      k.oak,
    );
  }
  if (medieval)
    cottageWindow(
      g,
      0,
      y + 0.406 * top,
      min(0.99, w * 0.37),
      min(1.15, 0.42 * top),
      k,
      false,
    );
}
function medieval(g, h, k) {
  const { w, d, floors } = h,
    { level, attic, walls } = dimensionsOf(h);
  const { box, rod, at } = g;
  for (let i = 0; i < floors; i++) {
    const anchor = i * level,
      W = w - (i ? 0.23 : 0.49),
      D = d - (i ? 0.25 : 0.73);
    box(0, anchor + level * 0.5, -0.047, W, level, D, plaster, k.tint);
    for (let side = 0; side < 4; side++) {
      const sign = side < 2 ? 1 : -1;
      const length = side % 2 ? D : W;
      at(
        side % 2 ? W * 0.5 * sign : 0,
        anchor,
        (side % 2 ? 0 : D * 0.5 * sign) - 0.047,
        (side * PI) / 2,
        () => {
          const front = !side && !i;
          box(0, 0.085, 0.044, length + 0.18, 0.17, 0.158, wood, k.oak);
          box(
            0,
            level - 0.116,
            0.047,
            length + 0.206,
            0.211,
            0.169,
            wood,
            k.oak,
          );
          const count = front
            ? max(3, round(length / 2.39) * 2 - 1)
            : max(2, round(length / 2.11));
          const bw = length / count;
          for (let j = 0; j <= count; j++) {
            const x = length * 0.5 - j * bw;
            box(x, level / 2, 0.055, 0.126, level, 0.131, wood, k.oak);
          }
          for (let j = 0; j < count; j++) {
            const x = length * 0.5 - (j + 0.5) * bw;
            if (front && j === (count - 1) / 2) {
              door(g, x, k);
              continue;
            }
            if (i || side !== 2 || j % 2 === 0) {
              const ww = min(1.16, bw * 0.58);
              cottageWindow(
                g,
                x,
                1.48,
                ww,
                1.27,
                k,
                bw > 2.28 && side % 2 === 0,
              );
            }
            if (i || j === 0 || j === count - 1) {
              const dir = j % 2 === 0 ? 1 : -1;
              rod(
                [x - 0.4 * bw * dir, 0.148, 0.053],
                [x + 0.4 * bw * dir, 0.769, 0.053],
                0.099,
                wood,
                k.oak,
              );
              if (i)
                rod(
                  [x + 0.4 * bw * dir, 0.148, 0.051],
                  [x - 0.4 * bw * dir, 0.769, 0.051],
                  0.099,
                  wood,
                  k.oak,
                );
            }
          }
          if (!i && floors > 1) {
            const n = ceil(length / 0.51);
            for (let j = 0; j < n; j++)
              box(
                ((j + 0.5) * length) / n - length * 0.5,
                level - 0.153,
                0.181,
                0.095,
                0.15,
                0.4,
                wood,
                k.pine,
              );
          }
          if (front && length > 4.5) {
            const x = 0.72;
            box(x, 2.24, 0.232, 0.061, 0.066, 0.38, metal, iron);
            lampion(g, x, 1.991, 0.393, 0.263);
          }
        },
      );
    }
  }
  const hw = (w - (floors > 1 ? 0.23 : 0.49)) * 0.5,
    hd = (d - (floors > 1 ? 0.25 : 0.73)) * 0.5;
  for (let s of [-1, 1])
    at(0, 0, hd * s - 0.047, s === 1 ? 0 : PI, () =>
      gable(g, hw, walls, attic, k, true),
    );
  at(0, 0, -0.047, PI / 2, () => pitched(g, hd, hw, walls + 0.196, attic, k));
  const cx = hw * (h.variant % 2 ? 0.46 : -0.46),
    cz = hd * 0.49;
  const to = walls + attic + 0.36,
    from = walls + 0.41 * attic;
  box(cx, (to + from) / 2, cz, 0.62, to - from, 0.69, brick, 0x995840);
  box(cx, to - 0.146, cz, 0.706, 0.082, 0.761, brick, 0x83533a);
  box(cx, to - 0.043, cz, 0.771, 0.094, 0.831, stone, 0x968471);
  for (let n of [-1, 1]) {
    rod(
      [cx, to, cz + 0.172 * n],
      [cx, to + 0.32, cz + 0.172 * n],
      0.226,
      brick,
      0x964a2b,
      10,
    );
    rod(
      [cx, to + 0.27, cz + 0.172 * n],
      [cx, to + 0.371, cz + 0.172 * n],
      0.262,
      ridge,
      0x7d432f,
      10,
    );
    box(cx, to + 0.373, cz + 0.172 * n, 0.142, 0.004, 0.142, metal, 0x261d1a);
  }
}

function screen(g, x, y, w, height, k, door = false, tight = false, room) {
  const { box } = g;
  const col = door ? k.pine : k.oak;
  box(x, y, 0.031, w, height, 0.062, wood, 0x31271e);
  pane(
    g,
    x,
    y,
    0.078,
    w - 0.084,
    height - 0.082,
    shoji,
    door ? 0xf9d694 : 0xffe6bb,
    { id: room ?? (door ? 0.88 : g.random() * 0.93) },
  );
  frame(g, x, y, 0.097, w, height, 0.068, 0.084, k.pine);
  const density = door ? 0.063 : tight ? 0.081 : 0.191;
  const n = round(w / density);
  for (let i = 1; i < n; i++)
    box(
      x + w * (i / n - 0.5),
      y,
      0.121,
      i % 5 ? (tight || door ? 0.022 : 0.027) : 0.045,
      height - 0.074,
      0.056,
      wood,
      col,
    );
  for (const s of tight ? [-1.28, 0.61, 1.31] : [-1, 0, 1])
    box(x, y + s * height * 0.246, 0.109, w - 0.083, 0.027, 0.067, wood, col);
  box(x, y - height * 0.42, 0.135, w, 0.155 * height, 0.07, deck, k.pine);
}
function verandaRoof(g, length, y, z, k) {
  const { face, box } = g;
  const end = z + 1.04,
    half = length / 2;
  const n = tileSheet(g, length, end + 0.047, z - 0.07, y, y + 0.284, k.roof);
  g.pitch(
    [-half, y + 0.013, end + 0.04],
    [half, y + 0.013, end + 0.04],
    [-half, y + 0.101, end - 0.31],
    0.43,
    n,
  );
  face(
    [-half, y + 0.189, z - 0.064],
    [half, y + 0.189, z - 0.064],
    [half, y - 0.09, end],
    [-half, y - 0.09, end],
    wood,
    k.oak,
  );
  box(0, y - 0.045, end, length + 0.04, 0.121, 0.133, wood, k.oak);
  for (let j = 0; j <= n; j++) {
    const x = (j / n - 0.5) * length;
    if (!(j % 2))
      box(x, y - 0.103, end - 0.172, 0.095, 0.102, 0.41, wood, k.pine);
  }
}
// A noren hangs from a rod. Bottom folds are freer than the stitched top.
// One random key per panel keeps the other details of saved houses stable.
function curtain(g, x, top, z, w, h, col) {
  const seed = g.random(),
    a = seed * 2 * PI;
  const at = (u, v) => {
    const wave = sin(14 * u + a) + 0.43 * sin(25 * u + 1.6 * a);
    const sway = 0.013 * cos(a + 5.4 * u) + 0.009 * sin(a + 1.7 * u);
    return [
      x + (u - 0.5) * w + 0.015 * v * sin(a),
      top - v * (h + sway),
      z + 0.009 * wave + v * (0.013 * wave + 0.046 + 0.022 * sin(7 * u + a)),
    ];
  };
  for (let i = 0; i < 16; i++) {
    const l = i / 16,
      r = (i + 1) / 16;
    for (let j = 0; j < 3; j++) {
      const t = j / 3,
        b = (j + 1) / 3;
      const A = at(l, b),
        B = at(r, b),
        C = at(r, t),
        D = at(l, t);
      const opts = {
        id: seed,
        u: x + w * (l - 0.5),
        v: -b * h,
        width: w / 16,
        height: h / 3,
      };
      g.face(A, B, C, D, MAT.cloth, col, opts);
      g.face(B, A, D, C, MAT.cloth, col, { ...opts, shade: 0.71 });
    }
  }
}

// Recessed opening in the plaster, with thick pale bars and two sills.
function slit(g, x, bw, k, position) {
  const w = bw * 0.56,
    h = 0.743,
    y = 1.425;
  g.box(x, y, 0.009, w, h, 0.018, wood, 0x231e19);
  pane(g, x, y, 0.021, w - 0.045, h - 0.044, shoji, 0xdda779, {
    id: position ? 0.364 : 0.055,
  });
  frame(g, x, y, 0.029, w + 0.024, h + 0.036, 0.034, 0.049, k.tint, plaster);
  const l = Math.max(3, round(w / 0.143));
  for (let j = 1; j < l; j++) {
    const u = x + w * (j / l - 0.5);
    g.box(u, y, 0.061, 0.069, h - 0.006, 0.072, plaster, k.tint);
    for (const a of [-1, 1])
      g.box(
        u,
        y + a * (h / 2 - 0.044),
        0.061,
        0.094,
        0.069,
        0.077,
        plaster,
        k.tint,
      );
  }
}
function balcony(g, x, w, k, style) {
  // Project only in front of the room it serves. The returns and runners
  // join the sill to genuine uprights.
  g.box(x, 0.512, 0.242, w + 0.194, 0.093, 0.494, wood, k.pine);
  for (const side of [-1, 1]) {
    const u = x + (side * w) / 2;
    g.box(u, 0.717, 0.203, 0.093, 0.733, 0.283, wood, k.oak);
    g.box(u, 0.881, 0.312, 0.062, 0.374, 0.219, wood, k.pine);
    g.box(u, 1.068, 0.3, 0.103, 0.096, 0.426, wood, k.pine);
  }
  g.box(x, 1.068, 0.448, w + 0.214, 0.096, 0.096, wood, k.oak);
  g.box(x, 0.718, 0.441, w + 0.16, 0.073, 0.079, wood, k.oak);
  const rails = Math.max(3, round(w / (style ? 0.188 : 0.645)));
  if (!style) g.box(x, 0.909, 0.443, w + 0.138, 0.034, 0.057, wood, k.pine);
  for (let j = 0; j <= rails; j++)
    g.box(
      x + w * (j / rails - 0.5),
      0.798,
      0.446,
      style ? 0.034 : 0.068,
      0.494,
      0.056,
      wood,
      k.pine,
    );
}
function machiya(g, h, k, gate) {
  const { w, d, floors } = h,
    { level, attic, walls } = dimensionsOf(h);
  const { box, rod, at } = g;
  const W = w - 0.57;
  if (h.shop)
    at(0, 0, d * 0.5 - 0.583, 0, () => verandaRoof(g, w + 0.18, 2.404, 0, k));
  for (let f = h.shop ? 1 : 0; f < floors; f++) {
    const h0 = f * level,
      D = d - (f ? 0.89 : 1.55),
      Z = f ? 0 : -0.217;
    box(0, h0 + level * 0.5, Z, W, level, D, plaster, k.tint);
    box(0, h0 + 0.047, Z, W + 0.22, 0.106, D + 0.24, wood, k.oak);
    box(0, h0 + level - 0.176, Z, W + 0.24, 0.206, D + 0.29, wood, k.oak);
    for (const s of [-1, 1]) {
      at(0, h0, Z + (s * D) / 2, s === 1 ? 0 : PI, () => {
        const entry = f === 0 && s === 1;
        const n = entry
          ? max(3, round(W / 3.6) * 2 + 1)
          : max(2, round(W / 1.82));
        const bw = W / n;
        const look = (h.variant - 1 + f + Number(s < 0)) % 4;
        const left = f && n >= 3 && look !== 3 ? 1 : 0;
        const right = f && n >= 4 && look !== 2 ? 1 : 0;
        for (let i = 0; i <= n; i++) {
          const x = W / 2 - i * bw;
          box(x, level / 2, 0.063, 0.133, level, 0.157, wood, k.oak);
          if (i === n) continue;
          const door = entry && i === (n - 1) / 2;
          const u = x - 0.5 * bw;
          if (f) {
            if (i < left || i >= n - right) {
              if (i === 0 || look === 0) slit(g, u, bw, k, i === 0);
              continue;
            }
            const near = i === left && f === 1 && s === 1;
            screen(
              g,
              u,
              1.395,
              bw - 0.133,
              1.566,
              k,
              false,
              look === 2,
              near ? 0.75 : undefined,
            );
            g.box(u, 0.346, 0.064, bw - 0.125, 0.517, 0.109, deck, k.pine);
          } else if (
            !door &&
            (entry || n > 2) &&
            (i === 0 || i === n - 1) &&
            (i === 0) !== (look === 2)
          ) {
            // An unglazed bay and a low rain screen leave a solid mass at
            // the corner, instead of an uninterrupted band of paper.
            if (look === 1) slit(g, u, bw, k, false);
            g.box(u, 0.692, 0.057, bw - 0.124, 0.807, 0.099, deck, k.oak);
            g.box(u, 1.113, 0.069, bw - 0.095, 0.068, 0.134, wood, k.pine);
          } else {
            const coarse = entry && abs(i - (n - 1) / 2) === 1;
            const y = door ? 1.19 : coarse ? 1.282 : 1.524;
            screen(
              g,
              u,
              y,
              bw - 0.147,
              door ? 1.989 : coarse ? 1.824 : 1.243,
              k,
              door,
              coarse,
              entry && coarse ? (u > 0 ? 0.31 : 0.14) : undefined,
            );
            if (!coarse && !door)
              g.box(u, 0.598, 0.06, bw - 0.132, 0.662, 0.09, deck, k.oak);
          }
        }
        if (f === 0) {
          box(0, 0.134, 0.53, W + 0.445, 0.181, 1.183, wood, k.oak);
          box(0, 0.261, 0.515, W + 0.47, 0.077, 1.253, deck, k.pine);
          const posts = 2 * max(1, round(W / 6));
          for (let j = 0; j <= posts; j++) {
            const x = W * (j / posts - 0.5);
            if (!entry || abs(x) > 0.46) {
              box(x, 1.376, 0.842, 0.128, 2.218, 0.128, wood, k.oak);
              box(x, 0.393, 0.842, 0.182, 0.183, 0.182, stone, 0xa69e90);
              box(x, 2.261, 0.842, 0.324, 0.14, 0.18, wood, k.pine);
            }
          }
          box(0, 2.39, 0.842, W + 0.572, 0.148, 0.178, wood, k.oak);
          if (entry) {
            const fabric = min(1.44, bw);
            if (gate) cottonRail(g, fabric);
            else
              rod(
                [-fabric * 0.55, 2.173, 0.261],
                [fabric * 0.55, 2.173, 0.261],
                0.046,
                wood,
                k.pine,
                8,
              );
            for (let j = -1; j < 2; j++)
              curtain(
                g,
                (j * fabric) / 3,
                2.185,
                0.271,
                fabric * 0.322,
                (h.variant % 2 ? 1.19 : 0.76) + abs(j) * 0.021,
                h.variant % 4 === 1 ? 0xeedebc : k.textile,
              );
            for (const j of [-1, 1])
              (gate ? teaLantern : lampion)(
                g,
                (fabric * 0.5 + 0.35) * j,
                1.95,
                0.783,
                0.452,
                j > 0 ? 0xffbc69 : 0xe67843,
              );
          }
          if (floors > 1) verandaRoof(g, W + 0.748, 2.51, 0.238, k);
        } else {
          balcony(
            g,
            (right - left) * bw * 0.5,
            (n - left - right) * bw - 0.028,
            k,
            look % 2 === 0,
          );
        }
        box(0, 2.265, 0.088, W + 0.17, 0.128, 0.156, wood, k.pine);
      });
      at((s * W) / 2, h0, Z, (s * PI) / 2, () => {
        const n = max(2, round(D / 1.84)),
          bw = D / n;
        for (let i = 0; i <= n; i++) {
          const x = D / 2 - i * bw;
          box(x, 1.36, 0.063, 0.117, 2.72, 0.128, wood, k.oak);
          if (i < n) {
            if (!f || i % 2 === 0)
              box(
                x - bw / 2,
                0.485,
                0.063,
                bw - 0.093,
                0.892,
                0.088,
                deck,
                k.pine,
              );
            if ((i + h.variant) % 3 !== 1)
              screen(g, x - 0.5 * bw, 1.584, bw * 0.688, 1.043, k);
          }
        }
        box(0, 1.003, 0.061, D + 0.121, 0.08, 0.157, wood, k.oak);
      });
    }
  }
  const hw = W * 0.5,
    hd = (d - (floors > 1 ? 0.89 : 1.55)) * 0.5,
    zc = floors > 1 ? 0 : -0.217;
  for (const s of [-1, 1])
    at(hw * s, 0, zc, (s * PI) / 2, () => gable(g, hd, walls, attic, k, false));
  at(0, 0, zc, 0, () => pitched(g, hw, hd, walls + 0.167, attic, k, true));
}

function glazing(g, len, level, k, offset, isEntry, shade) {
  const { box } = g;
  const n = max(2, ceil(len / 1.69)),
    w = len / n;
  const top = level - 0.363;
  for (let j = 0; j < n; j++) {
    const x = len * (j / n - 0.5) + w / 2;
    const solid = j === Math.floor((offset + len * 0.5) / w);
    if (solid && isEntry) {
      box(x, top / 2, 0.064, w - 0.033, top, 0.104, deck, k.pine);
      box(x - 0.243, 1.119, 0.155, 0.029, 0.824, 0.039, metal, bronze);
    } else {
      pane(g, x, top / 2, 0.038, w - 0.019, top, clear, 0xa2c2bf, {
        id: 0.205 + 0.551 * g.random(),
      });
      if (shade && j === (offset < 0 ? 0 : n - 1)) {
        const slats = round(w / 0.129);
        for (let i = 0; i < slats; i++)
          box(
            x + w * ((i + 0.5) / slats - 0.5),
            top / 2,
            0.235,
            0.058,
            top,
            0.229,
            wood,
            k.pine,
          );
      }
    }
  }
  for (let j = 0; j <= n; j++)
    box(len * (j / n - 0.5), top / 2, 0.056, 0.044, top, 0.103, metal, iron);
  for (let s of [-1, 1])
    box(0, ((s + 1) * top) / 2, 0.053, len + 0.036, 0.074, 0.11, metal, iron);
}
// Depth behind the glazing must vary with the viewpoint. A service spine
// leaves an actual view through the room, with a different end wall per bay.
function apartment(g, W, D, sign, variant, storey, k) {
  const { box, rod } = g;
  const left = -sign;
  const A = W / 2,
    B = D / 2;
  const timber = storey % 2 ? 0xa57452 : 0xb28862;
  const core = W * 0.32;
  const cx = left * W * 0.272;
  const back = -B * 0.47;
  box(0, 0.026, 0, W, 0.05, D, lining, 0xd4c0a3);
  box(0, 2.733, 0, W, 0.048, D, lining, 0x927c64);
  box(cx, 1.376, back, core, 2.661, B * 0.627, deck, timber);
  box(
    sign * W * 0.094,
    1.367,
    back - B * 0.215,
    W * 0.472,
    2.671,
    0.151,
    lining,
    0xc0ad91,
  );
  box(cx, 1.35, back + B * 0.328, core - 0.03, 2.562, 0.021, lining, 0x916045);
  if (W > 4) {
    const x = sign * W * 0.133,
      z = back - B * 0.215 + 0.118;
    box(x, 1.525, z, 1.316, 1.01, 0.058, wood, 0x473025);
    box(x, 1.525, z + 0.036, 1.252, 0.95, 0.021, lining, 0xded3ba);
    box(x - 0.142, 1.496, z + 0.055, 0.65, 0.729, 0.021, lining, k.trim);
    box(x + 0.216, 1.36, z + 0.063, 0.406, 0.451, 0.026, lining, 0xad6d40);
    for (let i = 0; i < 4; i++) {
      const t = core - 0.167,
        pz = back + B * 0.328 + 0.121;
      box(cx, 0.639 + i * 0.503, pz, t, 0.047, 0.269, wood, k.oak);
      if (i === 2 || i === 1) {
        const n = Math.min(8, Math.floor(t / 0.099));
        for (let j = 0; j < n; j++) {
          const height = 0.18 + g.random() * 0.215;
          box(
            cx - t / 2 + 0.065 + j * 0.091,
            0.663 + i * 0.503 + height / 2,
            pz,
            0.085,
            height,
            0.204,
            lining,
            [0x485453, 0xc8b48c, 0x775641, 0xa29182][(j + variant + i) % 4],
          );
        }
      }
    }
  }
  const span = min(2.71, W * 0.483),
    x = sign * W * 0.167,
    z = B * 0.064;
  const upholstery = storey % 2 ? 0xb7afa4 : 0xd9ccb5;
  box(
    x,
    0.063,
    z + 0.21,
    span * 1.14,
    0.026,
    min(D * 0.59, 1.7),
    lining,
    0x84644a,
  );
  box(x, 0.209, z, span, 0.132, 0.644, wood, k.oak);
  if (storey % 2 && D > 3.25 && W > 4) {
    // Beds on the private storeys, a folded cover and two pillows.
    box(x, 0.197, z + 0.079, span, 0.258, 1.987, wood, 0x724b34);
    box(x, 0.394, z + 0.079, span - 0.041, 0.223, 1.965, lining, 0xe8dfce);
    box(x, 0.543, z + 0.291, span, 0.125, 1.24, lining, k.trim);
    box(x, 0.602, z - 0.93, span + 0.11, 0.973, 0.13, lining, 0x886b51);
    for (const s of [-1, 1])
      box(
        x + s * span * 0.223,
        0.572,
        z - 0.627,
        span * 0.412,
        0.178,
        0.389,
        lining,
        0xe1dfd7,
      );
  } else {
    box(x, 0.544, z - 0.291, span, 0.544, 0.157, lining, upholstery);
    const n = max(2, round(span / 0.849));
    for (let i = 0; i < n; i++)
      box(
        x + ((i + 0.5 - n / 2) * span) / n,
        0.358,
        z + 0.064,
        span / n - 0.021,
        0.172,
        0.631,
        lining,
        upholstery,
      );
    for (const s of [-1, 1]) {
      box(
        x + s * (span * 0.5 - 0.062),
        0.428,
        z,
        0.12,
        0.348,
        0.722,
        lining,
        upholstery,
      );
      box(
        x + s * span * 0.32,
        0.597,
        z - 0.127,
        min(0.39, span * 0.27),
        0.309,
        0.149,
        lining,
        s > 0 ? k.textile : 0xbd834f,
      );
    }
    if (B > 1.327) {
      const size = span * 0.519;
      box(x, 0.371, 0.929, size, 0.059, 0.476, wood, 0x7d5036);
      for (const s of [-1, 1])
        box(
          x + s * size * 0.411,
          0.208,
          0.929,
          0.058,
          0.318,
          0.355,
          metal,
          iron,
        );
      box(x, 0.434, 0.946, 0.275, 0.047, 0.216, lining, pale);
      rod(
        [x - 0.309, 0.401, 0.931],
        [x - 0.309, 0.568, 0.931],
        0.126,
        lining,
        0xe4d6c3,
        8,
        0.694,
      );
    }
  }
  // Pendant on a suspension cable. The underside is the source.
  const lx = sign * min(A * 0.71, A - 0.26),
    lz = B * 0.476;
  rod([lx, 2.741, lz], [lx, 1.911, lz], 0.019, metal, iron);
  rod([lx, 1.913, lz], [lx, 1.754, lz], 0.216, metal, bronze, 10, 1.969);
  rod([lx, 1.758, lz], [lx, 1.694, lz], 0.357, lamp, 0xffd294, 10, 0.83);
}
function modern(g, h, k) {
  const { w, d, floors } = h,
    { level, walls } = dimensionsOf(h);
  const { box, at, rod } = g;
  const sign = h.variant % 2 ? 1 : -1;
  const skim =
    h.finish === 3
      ? 0x7d8482
      : h.finish === 2
        ? 0xb68068
        : h.finish === 4
          ? 0x939f92
          : 0xe2dfd6;
  const concreteHue = h.finish === 0 ? 0xcbc8bf : skim;
  for (let f = h.shop ? 1 : 0; f < floors; f++) {
    const y = f * level,
      z = f ? 0.11 : -0.337;
    const W = w - (f ? 0.973 : 1.581),
      D = d - (f ? 1.373 : 1.968);
    const q = (f % 2 ? -0.338 : 0.32) * sign;
    // Over a shop of the alleys people live on mats.
    at(q, y, z, 0, () =>
      h.shop
        ? sixMats(g, W, D, sign, h.variant, f, (f + h.variant) % 4 !== 2)
        : apartment(g, W, D, sign, h.variant, f, k),
    );
    // Upper cantilever has a formed roof fascia, a shadow line, and a
    // separate soffit in timber. At low sun the layers read as three edges.
    box(0, y + level - 0.181, 0, w + 0.436, 0.3, d + 0.448, concrete, skim);
    box(0, y + level - 0.364, 0, w + 0.23, 0.074, d + 0.31, deck, k.pine);
    box(0, y + level - 0.035, 0, w + 0.482, 0.064, d + 0.49, metal, 0x958f82);
    for (const s of [-1, 1]) {
      at(q, y, z + (s * D) / 2, s > 0 ? 0 : PI, () => {
        glazing(g, W, level, k, -sign * W * 0.258, !f, s < 0 || f % 2 === 0);
        box(0, level - 0.432, 0.209, W + 0.032, 0.096, 0.2, wood, k.oak);
        box(
          0,
          level - 0.426,
          0.32,
          W * 0.93,
          0.032,
          0.027,
          lamp,
          0xffdca8,
          0.48,
        );
      });
      at(q + (s * W) / 2, y, z, PI * 0.5 * s, () => {
        glazing(g, D, level, k, -D * 0.2, false, f % 2 === 0);
        const cut = D * (f % 2 ? 0.28 : -0.24);
        g.wall(
          cut,
          1.436,
          0.154,
          min(2.21, D * 0.372),
          2.88,
          0.301,
          MAT.stucco,
          concreteHue,
          { street: !f },
        );
      });
    }
    const edge = -sign * (w * 0.5 - 0.146);
    const shearD = d * (f % 2 ? 0.466 : 0.683);
    const rear = -d / 2 + 0.102;
    g.wall(
      edge,
      y + 1.42,
      rear + shearD / 2,
      0.222,
      2.86,
      shearD,
      MAT.stucco,
      concreteHue,
      { street: !f },
    );
    const gap = d * 0.82 - shearD;
    if (gap > 0.155) {
      const battens = ceil(gap / 0.167);
      for (let j = 0; j < battens; j++)
        box(
          edge,
          y + 1.384,
          rear + shearD + ((j + 0.5) * gap) / battens,
          0.23,
          2.773,
          0.081,
          wood,
          j % 3 ? k.pine : k.oak,
        );
    }
    box(
      edge + sign * 0.263,
      y + 1.422,
      0.11,
      0.281,
      2.85,
      d * 0.372,
      deck,
      k.oak,
    );
    if (f > 0) {
      const offset = sign * (w * 0.5 - 0.343),
        reach = d * 0.5 - 1.11;
      for (let j = 0; j < 3; j++)
        box(
          offset,
          y + 0.874,
          reach - j * 0.261,
          0.177,
          1.79,
          0.139,
          wood,
          k.pine,
        );
      const n = ceil(w / 1.29);
      for (const s of [-1, 1]) {
        for (let j = 0; j <= n; j++)
          box(
            w * (j / n - 0.5),
            y + 0.521,
            (d * 0.5 + 0.058) * s,
            0.032,
            1.04,
            0.032,
            metal,
            iron,
          );
        box(
          0,
          y + 1.05,
          (d * 0.5 + 0.058) * s,
          w + 0.049,
          0.042,
          0.054,
          metal,
          iron,
        );
        for (const dy of [0.31, 0.558, 0.819])
          box(0, y + dy, (d * 0.5 + 0.058) * s, w, 0.014, 0.014, metal, iron);
      }
    }
    for (const s of [-1, 1]) {
      const x = (w / 2 - 0.353) * s;
      rod(
        [x, y + 0.026, d / 2 - 0.224],
        [x, y + level - 0.385, d / 2 - 0.224],
        0.102,
        metal,
        iron,
        8,
      );
    }
  }
  box(0, walls + 0.003, 0, w + 0.164, 0.063, d + 0.21, concrete, 0x89857a);
  const lip = 0.143;
  for (const s of [-1, 1]) {
    box(
      0,
      walls + 0.103,
      (d / 2 + 0.102) * s,
      w + 0.416,
      0.213,
      lip,
      concrete,
      skim,
    );
    box(
      (w / 2 + 0.11) * s,
      walls + 0.103,
      0,
      lip,
      0.217,
      d + 0.095,
      concrete,
      skim,
    );
  }
  g.pitch(
    [-w * 0.5 - 0.147, walls, d * 0.5 + 0.147],
    [w * 0.5 + 0.147, walls, d * 0.5 + 0.147],
    [-w * 0.5 - 0.147, walls, -d * 0.5 - 0.147],
    0.83,
  );
  if (h.shop) return;
  const w1 = min(2.31, w * 0.31);
  box(
    -sign * w * 0.279,
    walls + 0.229,
    -d * 0.267,
    w1,
    0.402,
    1.152,
    concrete,
    concreteHue,
  );
  box(
    -sign * w * 0.279,
    walls + 0.431,
    -d * 0.267,
    w1 + 0.135,
    0.064,
    1.191,
    metal,
    iron,
  );
  for (let i = -4; i <= 4; i++)
    box(
      -sign * w * 0.279,
      walls + 0.474,
      -d * 0.267 + 0.109 * i,
      w1 * 0.91,
      0.053,
      0.063,
      metal,
      0x656969,
    );
  // A deep strip planter and low flowers counterbalance the shaded core.
  const length = min(w - 0.84, w * 0.63);
  box(
    w * 0.127 * sign,
    walls + 0.17,
    d / 2 - 0.466,
    length,
    0.292,
    0.617,
    concrete,
    skim,
  );
  box(
    w * 0.127 * sign,
    walls + 0.329,
    d / 2 - 0.466,
    length - 0.11,
    0.042,
    0.526,
    stone,
    0x46402a,
  );
  for (let j = 0; j < round(length * 5); j++) {
    const x = w * 0.127 * sign + (g.random() - 0.5) * (length - 0.25),
      z = d / 2 - 0.466 + (g.random() - 0.5) * 0.367;
    const H = 0.15 + g.random() * 0.286;
    for (let f = 0; f < 3; f++) {
      const a = j * 76.5 + f * 2.39;
      rod(
        [x, walls + 0.337, z],
        [x + 0.154 * cos(a), walls + 0.337 + H * 0.69, z + 0.167 * sin(a)],
        0.108,
        moss,
        [0x556b30, 0x95a755, 0x778437][f],
        4,
        0.13,
      );
    }
  }
}
export function buildHome(h, site, gate = false) {
  const g = joinery(h.variant * 613 + h.id * 397, !!h.shop);
  const k = skins(h);
  if (h.style === 6) {
    coastHouse(g, h, site);
    return g.finish();
  }
  if (h.style === 7) {
    riviera(g, h, site);
    return g.finish();
  }
  if (h.style === 8) {
    talo(g, h);
    return g.finish();
  }
  substructure(g, h, site, k, gate);
  if (h.shop) storefront(g, h, k, site);
  [medieval, machiya, modern, lighthouse, mansion, skyscraper][h.style](
    g,
    h,
    k,
    gate,
  );
  return g.finish();
}
export function buildDistrict(
  houses,
  level,
  at,
  shadeFoot,
  known,
  light,
  stage,
  gates,
) {
  const editions = shopEditions(houses ?? []);
  const sites = (houses ?? []).map((h) => foundation(h, at, level, stage));
  const leaning = (houses ?? []).map((h, i) => ({ h, base: sites[i].base }));
  return (houses ?? []).map((h, i) => {
    const site = sites[i];
    if (h.style === 7) site.around = surroundings(h, site.base, at, leaning);
    const gate = h.style === 1 && !!gates?.has(h.id);
    if (gate) porchSteps(site);
    footHouse(h, site, shadeFoot);
    if (light) {
      const q = lotFrame(h);
      const spill = (x, z, a, r, p) => light(...q.world(x, z), a, p, r, q.phi);
      // A low-resolution irradiance footprint. A tall suspended home casts
      // less light on the terrain. The actual glass is rendered separately.
      const power = 1 / (1 + 0.08 * site.entry * site.entry);
      if (h.style === 6) {
        // Glass on three sides, open to the terrace.
        for (const x of [-2, 1.2, 4.4]) spill(x, 2.2, 2.4, 3.2, 0.9);
        for (const z of [-5, -2.2]) spill(-4.6, z, 1.8, 2.6, 0.7);
        spill(-0.75, 3.1, 1.6, 1.4, 0.9);
      } else spill(0, q.b + 0.52, 2.1, 3.2, 0.95 * power);
      for (const s of h.style === 6 ? [] : [-1, 1]) {
        for (let x = -q.a + 1; x < q.a; x += 2.25)
          spill(x, s * q.b, 1.81, 2.36, 0.74 * power);
        for (let z = -q.b + 1; z < q.b; z += 2.28)
          spill(s * q.a, z, 1.96, 1.59, 0.48 * power);
      }
    }
    const edition = editions.get(h.id);
    const decorated =
      edition != null && edition !== h.variant % 3 ? { ...h, edition } : h;
    const { x, z, angle, id, ...details } = decorated;
    const key = JSON.stringify([
      details,
      gate,
      site.lo,
      site.piles,
      site.piers,
      site.treads,
      site.dock,
      site.around,
    ]);
    const mesh =
      known?.[id] === key ? null : grade(buildHome(decorated, site, gate));
    return { h, y: site.base, key, mesh };
  });
}
