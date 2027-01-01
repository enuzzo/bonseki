import { MAT } from "./joinery.mjs";
import { prizeShop, shopSign, bladeSign } from "../shops/editions.mjs";
import { maple } from "../plants/potted-maple.mjs";
import { roofTable } from "../shops/tea.mjs";
const { min, round, sin, cos, PI } = Math;
const { wood, metal, concrete, stone, deck, clear, tube, filament } = MAT;
import {
  FASCIA,
  emblem,
  fascia,
  hasBoards,
  zinc,
  black,
  iron,
  brass,
  ivory,
  timber,
  choose,
  cylinder,
  leaves,
  leaf,
  ivy,
  flower,
  balconyCat,
  condenser,
  clockFace,
  panel,
} from "../shops/shop-props.mjs";

// The shop's own sign again, on a steel sheet as large as the old billboard.
function nameplate(g, h, x, y, z, w, height) {
  const painted = hasBoards(h);
  if (!fascia(g, h.shop - 1, painted, x, y, z, w / FASCIA)) return false;
  g.box(x, y, z - 0.03, w, height, 0.05, metal, iron);
  return true;
}
function rooftopBar(g, h, k, y) {
  const w = min(h.w - 1.177, 3.615),
    d = min(2.577, h.d - 2.95);
  if (d < 1.967) return;
  const x = h.variant % 2 ? 0.115 : -0.075,
    z = 0.144 * h.d;
  g.at(x, y, z, 0, () => {
    for (const s of [-1, 1]) {
      for (const j of [-1, 1])
        g.box(
          (s * w) / 2,
          1.115,
          (j * d) / 2,
          0.067,
          2.234,
          0.069,
          metal,
          iron,
        );
      g.box((s * w) / 2, 2.228, 0, 0.089, 0.116, d + 0.144, wood, k.oak);
      g.box(0, 2.161, (s * d) / 2, w, 0.066, 0.088, metal, iron);
      for (let i = 0; i < 5; i++) {
        const X = (i - 2) * w * 0.209;
        const depth = (s * d) / 2;
        g.box(X, 2.023, depth, 0.021, 0.247, 0.021, metal, black);
        cylinder(
          g,
          X,
          1.815,
          depth,
          0.14,
          0.133,
          filament,
          i % 2 ? 0xff994c : 0xffe59f,
          6,
          0.83,
        );
        if (i % 2) g.source(X, 1.875, depth, 0xffab5b, 2.52, 2.183);
        g.pad(
          X,
          0,
          depth,
          0.136,
          0.153,
          0,
          1.985,
          1.724,
          0.47,
          i % 2 ? 0xff994c : 0xffe59f,
        );
      }
    }
    if (h.variant % 3 === 0)
      for (let j = 0; j < 4; j++)
        g.box(
          0,
          2.334,
          (j - 1.5) * d * 0.284,
          w + 0.243,
          0.076,
          0.148,
          wood,
          k.pine,
        );
    else {
      for (let j = 0; j < 3; j++)
        g.box(
          w * (j - 1) * 0.349,
          2.315,
          0,
          0.051,
          0.056,
          d + 0.196,
          metal,
          zinc,
        );
      g.face(
        [-w / 2, 2.36, d / 2],
        [w / 2, 2.36, d / 2],
        [w / 2, 2.36, -d / 2],
        [-w / 2, 2.36, -d / 2],
        clear,
        0xffffff,
      );
    }
    roofTable(g, 0, 0, 0, g.random() * 0.42, k);
  });
}
// Roof access and a sheltered rack for outdoor equipment. A louvre has
// a real dark recess with blades, not the same decal as the compressor.
function headhouse(g, h, k, y, side) {
  const w = min(h.w * 0.489, 2.381),
    d = min(h.d * 0.281, 1.593);
  const x = side * (h.w / 2 - 0.304 - w / 2),
    z = -h.d / 2 + 0.319 + d / 2;
  const H = h.variant % 2 ? 1.934 : 2.136;
  g.at(x, y, z, 0, () => {
    g.wall(0, H / 2, 0, w, H, d, MAT.corrugated, 0x8b9490, { street: false });
    g.box(0, H + 0.071, 0, w + 0.28, 0.166, d + 0.234, metal, 0x444755);
    for (let j = 1; j <= 6; j++)
      g.box(
        w * (j / 7 - 0.5),
        H + 0.16,
        0,
        0.027,
        0.017,
        d + 0.235,
        metal,
        iron,
      );
    const entry = -side * w * 0.191;
    g.box(entry, 0.893, d * 0.5, 0.837, 1.786, 0.113, metal, 0x3e4c54);
    g.box(
      entry,
      1.24,
      d * 0.5 + 0.068,
      0.592,
      0.584,
      0.038,
      filament,
      h.variant % 3 ? 0xffaf69 : 0x68d4ca,
    );
    for (const s of [-1, 1])
      g.box(
        entry + 0.11 * s,
        1.242,
        d * 0.5 + 0.091,
        0.029,
        0.584,
        0.022,
        metal,
        iron,
      );
    g.box(
      entry + 0.314,
      0.84,
      d * 0.5 + 0.081,
      0.118,
      0.049,
      0.097,
      metal,
      zinc,
    );
    g.box(
      entry,
      0.072,
      d * 0.5 + 0.228,
      0.973,
      0.148,
      0.395,
      concrete,
      0xa9a892,
    );
    g.source(entry, 1.321, d * 0.5 + 0.53, 0xffb472, 2.321, 2.451);
    const outer = side * (w * 0.5 + 0.054);
    g.box(outer, 1.216, 0, 0.068, 0.608, d * 0.66, metal, black);
    for (let i = 0; i <= 6; i++)
      g.box(
        outer + 0.03 * side,
        0.965 + i * 0.086,
        0,
        0.074,
        0.038,
        d * 0.616,
        metal,
        0x7d777a,
      );
    for (let i = 0; i <= 2; i++)
      g.box(
        w * (0.322 - i * 0.063) * side,
        H * 0.455,
        d * 0.5 + 0.056,
        0.053,
        H * 0.911,
        0.064,
        metal,
        zinc,
      );
  });
}
// A small azalea or maple in a raised trough. Bending woody forks hold
// folded clusters with a lit face and a cooler lower surface.
// The pitch underneath remains continuous for snow. The joints in the
// wearing course expose it along a five-millimetre reveal. Short faces
// also resolve the pools of warm light at the feet of chairs and plants.
function roofFinish(g, h, k, y, wooden) {
  const a = h.w + 0.036,
    b = h.d + 0.018;
  const count = Math.ceil(a / (wooden ? 0.276 : 0.692));
  const rows = Math.ceil(b / (wooden ? 1.434 : 0.692));
  const r = a / count,
    d = b / rows;
  for (let j = 0; j < rows; j++) {
    const Z = j * d - b * 0.5;
    for (let i = 0; i < count; i++) {
      const x = i * r - a * 0.5;
      const col = wooden ? ((i + j) % 3 === 1 ? k.pine : 0x9b7052) : 0x959daa;
      g.face(
        [x, y, Z],
        [x, y, Z + d - 0.007],
        [x + r - 0.006, y, Z + d - 0.007],
        [x + r - 0.006, y, Z],
        wooden ? deck : MAT.roofPaver,
        col,
        { id: g.random(), shade: 0.81 + 0.18 * g.random(), box: true },
      );
    }
  }
}
function roofGarden(g, h, k, y, s) {
  const X = h.w / 2,
    Z = h.d / 2;
  const length = min(h.d * 0.452, 2.411),
    w = 0.292;
  const x = s * (X - 0.264);
  // Fixed between the two rear corner fittings with a drip tray and
  // return pipe. A spill of leaves crosses the parapet below the box.
  g.at(x, y, 0.019, (s * PI) / 2, () => {
    g.box(0, 0.154, 0, length, 0.304, w, metal, k.trim);
    g.box(0, 0.304, 0, length + 0.021, 0.055, w + 0.045, metal, k.oak);
    g.box(0, 0.336, 0, length - 0.063, 0.017, w - 0.015, stone, 0x44332b);
    for (let j = 0; j < 6; j++) {
      const X = length * ((j + 0.5) / 6 - 0.5);
      const H = 0.17 + 0.23 * g.random();
      for (let m = 0; m < 8; m++)
        leaf(
          g,
          X,
          0.34,
          0,
          2.399 * m,
          0.132 + 0.091 * g.random(),
          H * (0.78 + 0.22 * g.random()),
          0.051,
          choose(g, leaves),
        );
      if (j % 2 === 0)
        flower(
          g,
          X,
          0.316 + H,
          0.019,
          0.097,
          choose(g, [
            [0xf3b5ce, 0xdd557a, 0xffdae2],
            [0xb59af7, 0x554196, 0xb394bf],
          ]),
        );
      if (j === 1 || j === 5) {
        g.rod([X, 0.34, 0], [X, 0.34, 0.414], 0.013, wood, 0x4a5421);
        ivy(g, X, 0.339, 0.413, 0.629 + 0.66 * g.random());
      }
    }
    for (const i of [-1, 1]) {
      g.box(i * length * 0.38, 0.237, 0.202, 0.069, 0.294, 0.07, metal, iron);
      g.box(
        i * length * 0.38,
        0.393,
        0.204,
        0.088,
        0.035,
        0.065,
        filament,
        0xffd697,
      );
      g.source(i * length * 0.38, 0.584, 0.232, 0xffcb71, 0.815, 1.327);
    }
  });
}
function balcony(g, h, k, j, level, bright) {
  // Geometric blinds fall to independent heights. A row can be open at
  // one end to leave sight of the cupboard and the hanging light behind.
  const W = h.w - 0.973,
    D = h.d - 1.373,
    X = h.w / 2;
  const s = h.variant % 2 ? 1 : -1,
    shift = s * (j % 2 ? -0.338 : 0.32);
  const n = Math.max(2, Math.ceil(W / 1.69)),
    w = W / n,
    code = (h.variant * 7 + j) % 9;
  const y = j * level;
  const light = (h.variant + j) % 5 ? 0xffbe73 : 0xade0ff;
  for (const side of [1, -1]) {
    const back = side < 0;
    g.at(shift, y, 0.11 + side * D * 0.5, back ? Math.PI : 0, () => {
      const r = back ? code + 1 : code;
      if (bright) {
        g.source(
          -s * W * 0.109,
          1.932,
          -0.522,
          light,
          back ? 2.619 : 3.26,
          2.87,
        );
        g.source(s * W * 0.241, 0.632, -1.422, 0xffc079, 1.923, 2.52);
      }
      if (r % 5 === 3) return;
      for (let i = 0; i < n; i++) {
        if ((r + i) % 4 === 1) continue;
        const x = w * ((i + 0.5) / n - 0.5) * n;
        const H =
          0.302 +
          (0.668 * (((i % 2) + r * 7) % 7)) / 6 +
          (r % 3 === 0 ? 1.081 : 0.21);
        const y = 2.697 - H;
        const ice = (h.variant + i + j) % 6 === 1;
        const shade = ice ? 0xc6d4da : 0xf9d3a7;
        // Lit paper is suspended inside the real window. The lower part
        // stays transparent and reveals the actual room from the alley.
        const l = x - w * 0.5 + 0.039,
          u = x + w * 0.5 - 0.039;
        g.face(
          [l, y, -0.09],
          [u, y, -0.09],
          [u, 2.697, -0.09],
          [l, 2.697, -0.09],
          MAT.shoji,
          shade,
          {
            id: bright ? 0.66 + 0.258 * g.random() : 0.081,
            width: 1,
            height: 1,
          },
        );
        g.box(x, y - 0.013, -0.089, w - 0.07, 0.031, 0.042, wood, k.oak);
        if (r % 3 === 0) {
          for (let m = 1; m <= 4; m++)
            g.box(
              x,
              y + (m * H) / 5,
              -0.076,
              w - 0.069,
              0.026,
              0.034,
              wood,
              k.oak,
            );
          g.box(x, y + H / 2, -0.057, 0.029, H, 0.026, wood, k.pine);
        }
      }
    });
  }
  // A maintenance gallery against the blind concrete return. Keep
  // clear of the main hanging signs and the end of each timber shutter.
  const side = -s;
  if (!h.corner || side !== h.corner)
    g.at(X * side, y, 0, (side * Math.PI) / 2, () => {
      const p = -side * 0.22 * h.d,
        L = min(1.87, h.d * 0.35);
      const v = h.variant + j;
      if (v % 3 === 1) {
        for (const a of [-1, 1])
          g.box(
            p + a * L * 0.33,
            0.521,
            0.092,
            0.057,
            0.062,
            0.609,
            metal,
            iron,
          );
        condenser(g, p, 0.906, 0.196, 1.013);
        g.box(p - 0.492, 1.556, 0.138, 0.066, 0.829, 0.064, metal, zinc);
        g.box(p - 0.388, 1.971, 0.14, 0.275, 0.066, 0.078, metal, zinc);
      } else {
        const ht = 1.124;
        g.box(p, 1.568, 0.061, L, ht, 0.167, metal, iron);
        const n = 3;
        for (let k = 0; k < n; k++) {
          const x = p + L * ((k + 0.5) / n - 0.5);
          const w = L / n - 0.059;
          g.face(
            [x - w / 2, 1.058, 0.152],
            [x + w / 2, 1.058, 0.152],
            [x + w / 2, 2.078, 0.152],
            [x - w / 2, 2.078, 0.152],
            MAT.shoji,
            ivory,
            {
              id: bright ? 0.412 + 0.449 * g.random() : 0.103,
              width: 1,
              height: 1,
            },
          );
          g.box(x, 1.67, 0.17, w, 0.027, 0.039, metal, iron);
        }
        g.box(p, 1.01, 0.167, L + 0.105, 0.067, 0.302, metal, iron);
        g.box(p, 2.181, 0.168, L + 0.189, 0.078, 0.469, metal, k.trim);
        if (bright) g.source(p, 1.446, 0.269, light, 1.497, 1.829);
      }
    });
}

function gardenRoof(g, h, k, level) {
  const { w, d, variant: v } = h,
    y = h.floors * level + 0.037;
  const X = w / 2,
    Z = d / 2,
    t = h.shop - 1;
  const s = v % 2 ? 1 : -1,
    { badge, primary: colour, secondary: second } = shopSign(h),
    tint = prizeShop(t, v) ? colour : second;
  const terrace =
    (t === 2 || v % 5 === 0 || t === 0 || (t === 3 && s === 1)) && d > 5.04;
  const signboard =
    (v % 3 === 0 || t === 1 || t === 7 || v % 7 === 1) && !terrace;
  const lounge = terrace || v % 4 === 0 || t === 5;
  roofFinish(g, h, k, y, terrace && v % 2 === 0);
  for (const i of [-1, 1]) {
    const L = i === 1 ? w : d;
    for (const n of [-1, 1]) {
      g.at(
        i === 1 ? 0 : X * n,
        y,
        i === 1 ? Z * n : 0,
        i === 1 ? (n > 0 ? 0 : PI) : (n * PI) / 2,
        () => {
          if (terrace || v % 4 === 2 || (i === 1 && n === 1)) {
            const bars = round(L / 1.16);
            for (let j = 0; j <= bars; j++)
              g.box(
                (L - 0.053) * (j / bars - 0.5),
                0.588,
                0,
                0.033,
                0.945,
                0.032,
                metal,
                iron,
              );
            for (const j of [0.39, 0.707, 1.063])
              g.box(0, j, 0, L, 0.032, 0.039, metal, j > 1 ? zinc : iron);
          }
          // Conduit anchored to the parapet returns around real corners.
          if ((signboard && n * h.corner >= 0) || (n === 1 && v % 5 === 1)) {
            g.box(
              0,
              -0.139,
              0.239,
              L + 0.479,
              0.049,
              0.043,
              tube,
              i === 1 ? colour : tint,
            );
            g.box(0, -0.199, 0.231, L + 0.473, 0.064, 0.043, metal, iron);
            for (const a of [-1, 1])
              g.source(
                a * L * 0.422,
                -0.161,
                0.377,
                i === 1 ? colour : tint,
                1.566,
                1.889,
              );
          }
        },
      );
    }
  }
  if (lounge) headhouse(g, h, k, y, s);
  if (d > 5.04 && w > 4.44 && (lounge || v % 3 === 0))
    roofGarden(g, h, k, y, s);
  // Keep one passage to the service hatch in every configuration.
  const rear = -Z + 0.669;
  const X1 = -s * (X - 0.817);
  g.at(X1, y, rear, 0, () => {
    condenser(g, 0, 0.357, 0);
    g.box(0, 0.084, 0.359, 0.091, 0.092, 0.715, metal, iron);
    g.box(s * 0.36, 0.084, 0.712, 0.753, 0.091, 0.126, metal, zinc);
    if (!lounge) {
      condenser(g, s * 1.35, 0.373, 0.063, 0.95);
      for (const u of [0.212, 0.371]) {
        g.box(s * 0.921, 0.084, 0.648 + u, 2.033, 0.061, 0.084, metal, zinc);
        g.box(s * 1.889, 0.084, 0.593 + u, 0.089, 0.073, 0.198, metal, zinc);
      }
    }
  });
  if (terrace) rooftopBar(g, h, k, y);
  else if (v % 3 === 2 || t === 5)
    roofTable(g, -s * 0.057 * w, y, min(Z - 1.465, 0.133 * d), -0.23, k);
  if (!lounge && s > 0) {
    // Skylight with separate mullions and a low metal upstand.
    g.box(0.286 * w, y + 0.131, -0.19 * d, 1.226, 0.267, 1.241, metal, iron);
    for (let i = 0; i < 3; i++)
      g.box(
        0.286 * w,
        y + 0.274,
        -0.19 * d + (i - 1) * 0.369,
        1.13,
        0.027,
        0.337,
        filament,
        i === 0 ? 0xc1ac82 : 0xfbc468,
      );
    g.source(0.286 * w, y + 0.457, -0.19 * d, 0xffcf88, 2.27, 1.864);
  }
  const mapleTree = !terrace && v % 3 !== 0 && d > 4.02;
  if (mapleTree)
    maple(
      g,
      -s * (X - 0.794),
      y,
      Z - 0.841,
      1.936 + (v % 3) * 0.321,
      v % 2 === 0,
    );
  else if (!signboard) {
    g.object(
      v % 2 ? "door_pots_a" : "door_pots_b",
      s * (X - 1.02),
      y,
      Z - 0.389,
      0,
      1,
      g.random(),
    );
  }
  if (v % 3 === 1) {
    const x = -s * (X - 0.296),
      z = -Z + 0.416;
    g.box(x, y + 1.231, z, 0.042, 2.45, 0.039, metal, iron);
    for (let i = 0; i < 4; i++)
      g.box(
        x,
        y + 1.924 + 0.152 * i,
        z,
        1.116 - 0.175 * i,
        0.036,
        0.038,
        metal,
        zinc,
      );
    g.box(x, y + 0.146, z, 0.316, 0.231, 0.341, concrete, iron);
    cylinder(g, x, y + 2.457, z, 0.062, 0.047, filament, 0xff4732, 6);
  }
  if (signboard) {
    const W = min(w - 0.553, 3.349);
    g.at(0.043 * s * w, y, Z - 0.26, 0, () => {
      if (!nameplate(g, h, 0, 1.162, 0, W, 0.872))
        panel(g, 0, 1.162, 0, W, 0.872, badge, true);
      for (const i of [-1, 1]) {
        const x = i * 0.401 * W;
        g.box(x, 0.444, 0, 0.073, 0.911, 0.084, metal, iron);
        g.rod([x, 0.016, -0.696], [x, 1.184, -0.065], 0.054, metal, iron);
        g.isolated(0, () => {
          for (const z of [-0.701, 0]) {
            g.box(x, 0.013, z, 0.142, 0.03, 0.164, metal, zinc);
            for (const s of [-1, 1])
              cylinder(
                g,
                x + 0.047 * s,
                0.026,
                z + 0.047 * s,
                0.019,
                0.016,
                metal,
                iron,
                6,
              );
            g.pad(x, 0, z, 0.149, 0.174, 0.855, 0.94);
          }
        });
      }
      g.source(0, 1.032, -0.518, colour, 2.82, 3.886);
      const ink = prizeShop(t, v) ? 0xffc857 : colour;
      for (let j = 0; j < 9; j++)
        g.pad(
          W * (j - 4) * 0.101,
          0,
          -0.061,
          0.312,
          0.18,
          0,
          1.597,
          0.726,
          j % 2 ? 0.176 : 0.101,
          ink,
        );
    });
  } else if (!terrace && v % 3 === 1) {
    const p = h.corner || s;
    g.at((X - 0.266) * p, y + 0.696, -d * 0.044, (p * PI) / 2, () => {
      const L = min(2.893, d * 0.597);
      if (!nameplate(g, h, 0, 0.23, 0, L, 0.771))
        panel(g, 0, 0.23, 0, L, 0.771, badge, true);
      for (const x of [-0.372 * L, 0.372 * L])
        g.box(x, -0.328, 0, 0.073, 0.743, 0.071, metal, black);
      g.source(0, 0.27, -0.517, colour, 3.2, 2.837);
    });
  }
}

function vinylSign(g) {
  g.rod([0, 0, -0.038], [0, 0, 0.038], 0.707, metal, black, 24);
  for (const s of [-1, 1])
    g.at(0, 0, 0, s === 1 ? 0 : PI, () => {
      let p;
      for (let i = 0; i <= 24; i++) {
        const q = [
          0.333 * cos((i * PI) / 12),
          0.333 * sin((i * PI) / 12),
          0.047,
        ];
        if (p) g.rod(p, q, 0.021, tube, i < 13 ? 0xf5409c : 0x42c8fa, 4);
        p = q;
      }
      g.rod([0, 0, 0.04], [0, 0, 0.056], 0.245, filament, 0xdb3756, 18);
      g.rod([0, 0, 0.052], [0, 0, 0.058], 0.039, metal, black, 8);
      g.rod([0.178, 0.202, 0.085], [0.143, 0.076, 0.085], 0.018, metal, ivory);
      g.rod([0.143, 0.076, 0.085], [0.068, -0.074, 0.085], 0.018, metal, ivory);
      g.rod([0.073, -0.064, 0.085], [0.053, -0.103, 0.085], 0.038, metal, zinc);
      g.source(0, 0.034, 0.222, 0xf14c88, 0.796, 1.116);
    });
}
function upstairs(g, h, k, level) {
  const X = h.w / 2,
    Z = h.d / 2,
    v = h.variant,
    t = h.shop - 1;
  const { badge, primary: colour } = shopSign(h);
  const s = v % 2 ? 1 : -1,
    storeys = h.floors - 1;
  for (let j = 1; j <= storeys; j++) {
    const y = level * j,
      b = h.style === 1;
    const lounger = (j + v) % 4 !== 2;
    if (!b) balcony(g, h, k, j, level, lounger);
    if (!b && lounger) {
      // The pendant in the living room illuminates actual furniture.
      const x = s * 0.682 * (X - 0.49) + s * (j % 2 ? -0.338 : 0.32);
      g.source(
        x,
        y + 1.618,
        0.476 * (Z - 0.686) + 0.11,
        (j + v) % 5 ? 0xffc284 : 0x9acaec,
        4.55,
        3.138,
      );
      if ((v + j) % 2 === 0) {
        const x = s * (X - 0.91);
        g.at(x, y + 0.013, Z - 0.283, 0, () => {
          g.box(0, 0.145, 0.408, 0.924, 0.282, 0.37, metal, k.trim);
          for (let i = 0; i < 3; i++) {
            const u = (i - 1) * 0.293;
            for (let k = 0; k < 8; k++)
              leaf(
                g,
                u,
                0.271,
                0.415,
                k * 2.399,
                0.135,
                0.257 * g.random(),
                0.048,
                choose(g, leaves),
              );
            flower(g, u, 0.431, 0.417, 0.108, [0xec9e9d, 0xc45d7e, 0x765799]);
          }
          ivy(g, -s * 0.285, 0.268, 0.613, 0.667 + g.random() * 0.498);
          if ((j + v) % 4 === 0)
            ivy(g, s * 0.167, 0.267, 0.607, 0.453 + g.random() * 0.387);
          g.source(0.163, 0.714, 0.663, 0xf9b66f, 1.134, 1.432);
        });
      }
    }
    if (j === 1 && (t === 3 || t === 5) && !b) {
      g.at(s * (X - 1.16), y + 0.025, Z + 0.251, 0, () => {
        g.box(0, 1.088, 0, 0.814, 0.093, 0.418, wood, k.pine);
        for (const a of [-0.271, 0.271])
          g.rod([a, 0.826, -0.191], [a, 1.066, 0.165], 0.032, metal, iron);
        balconyCat(g, 0, 1.131, 0.031, s * 0.5);
        g.source(0, 1.612, 0.493, 0xffd393, 0.879, 0.906);
      });
    }
    if (j === 1 && h.corner && v % 2 === 1) {
      // A round clock projects into the alley beside the shop blade.
      g.at(
        -h.corner * (X - 0.299),
        y + (t === 3 ? 0.737 : 0.352),
        Z + 0.43,
        PI / 2,
        () => {
          g.box(0.29, 0.259, 0, 0.439, 0.052, 0.062, metal, iron);
          if (t === 3) {
            vinylSign(g);
            return;
          }
          clockFace(g, 0, 0, 0, 0.288);
          g.at(0, 0, 0, PI, () => clockFace(g, 0, 0, 0, 0.286));
          g.source(0, 0.024, 0.288, 0xffbb75, 0.519, 0.893);
        },
      );
    }
    if (!b && (j + v) % 3 === 1) {
      const x = -s * (X - 0.712);
      g.at(x, y + 0.627, -Z - 0.42, PI, () => condenser(g, 0, 0, 0, 0.925));
      g.box(x, y + 0.628, -Z - 0.194, 0.098, 0.082, 0.313, metal, iron);
      g.box(x, y + 1.194, -Z - 0.249, 0.107, 1.161, 0.102, metal, zinc);
      g.box(
        x + s * 0.487,
        y + 1.74,
        -Z - 0.249,
        0.994,
        0.077,
        0.102,
        metal,
        zinc,
      );
    }
  }
  // The tall fascia alternates between a projecting lightbox and
  // a framed billboard on the exposed gable of a corner building.
  if (h.corner && storeys > 0 && !(h.style === 1)) {
    const a = h.corner;
    g.at(X * a, 0, 0, (a * PI) / 2, () => {
      const top = level * h.floors;
      const height = min(6.896, top - 3.916);
      const z = 0.317;
      const offset = a * (Z - 0.513);
      const y = top - 0.477 - height / 2;
      if (height > 0.9 && (v % 3 !== 0 || h.floors > 2)) {
        for (const p of [-1, 1])
          g.box(
            offset,
            y + p * height * 0.379,
            -0.075,
            0.169,
            0.08,
            0.742,
            metal,
            iron,
          );
        const blade = bladeSign(h, v % 2 === 0);
        panel(g, offset, y, z, 0.82, height, blade.id);
        for (const sign of [-1, 1])
          g.box(
            offset + sign * 0.411,
            y,
            z,
            0.033,
            height,
            0.096,
            tube,
            blade.glow,
          );
        g.source(offset, y, z + 0.246, blade.glow, 5.126, 4.387);
      }
      if (h.floors >= 3 && v % 3 !== 2) {
        const w = min(2.844, h.d * 0.438);
        const sx = -a * Z * 0.252;
        g.box(sx, top - 1.599, -0.082, w, 1.362, 0.536, metal, iron);
        if (fascia(g, t, hasBoards(h), sx, top - 1.95, 0.186, w / FASCIA))
          emblem(g, t, sx, top - 1.27, 0.186, 1);
        else panel(g, sx, top - 1.597, 0.227, w, 1.268, badge);
        g.source(sx, top - 1.649, 0.538, colour, 3.722, 3.255);
      }
    });
  }
}

export function rooftop(g, h, k, level) {
  const { w, d, variant: v } = h,
    y = h.floors * level;
  const X = w / 2,
    Z = d / 2;
  if (h.style === 2) gardenRoof(g, h, k, level);
  upstairs(g, h, k, level);
  // The outside downpipe remains visible from the back and the roof.
  const end = h.style === 1 ? y - 0.41 : y + 0.107;
  for (const s of [-1, 1]) {
    const x = (X - 0.226) * s;
    g.box(x, end / 2, -Z - 0.224, 0.091, end, 0.089, metal, iron);
    g.box(x, 0.133, -Z - 0.084, 0.099, 0.156, 0.329, metal, iron);
    g.box(x, end, -Z + 0.038, 0.093, 0.092, 0.601, metal, iron);
    for (let k = 1; k < h.floors; k++)
      g.box(x, level * k, -Z - 0.224, 0.13, 0.089, 0.133, metal, brass);
  }
}
