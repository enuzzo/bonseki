// The same ink and cartridge appear at either end of the record shop.
import { MAT } from "../buildings/joinery.mjs";
import { stamp, sleeveCount } from "./editions.mjs";
import { turned } from "../buildings/turned.mjs";
const { metal, print, steel, lining } = MAT;
const dark = 0x26202a,
  bright = 0xe6d6ad;
const tags = [0xd74a25, 0xf2a331, 0xc3bb93, 0x68acd0];
export const issue = (variant, i) => (7 * variant + 5 * i) % sleeveCount;

// In polar coordinates the grooves stay concentric at grazing angles.
// Each ring is either upright against a sleeve or flat on a platter.
function disc(g, x, y, z, r, label, flat) {
  const n = 28,
    id = g.random();
  const point = (i, d) => {
    const a = (2 * Math.PI * i) / n,
      u = d * r * Math.cos(a),
      v = d * r * Math.sin(a);
    return flat ? [x + u, y, z + v] : [x + u, y - v, z];
  };
  for (let i = 0; i < n; i++)
    g.face(
      point(i, 0.012),
      point(i + 1, 0.012),
      point(i + 1, 1),
      point(i, 1),
      MAT.groove,
      label,
      { id, u: i / n, v: 0.012, width: 1 / n, height: 0.988 },
    );
}
export function displayAlbum(g, x, y, z, width, index, pitch) {
  g.isolated(3, () => {
    const w = Math.min(width, 0.311),
      r = w * 0.481;
    const shift = Math.min(0.145, (pitch - w) * 0.72);
    const loose = shift > 0.054 && (index * 3 + 2) % 7 < 3;
    const X = x - (loose ? shift / 2 : 0);
    g.at(X, y, z, (g.random() - 0.5) * 0.064, () => {
      g.box(0, w * 0.5, 0, w, w, 0.026, lining, 0xd3c4a0);
      g.face(
        [-w / 2, 0, 0.014],
        [w / 2, 0, 0.014],
        [w / 2, w, 0.014],
        [-w / 2, w, 0.014],
        print,
        0xfaf4df,
        stamp(index),
      );
      if (loose) disc(g, shift, r, -0.017, r, tags[index % 4], false);
    });
  });
}

export function deck(g, x, z, side) {
  // Consume exactly the draws of the original base, disc, spindle and arm.
  g.isolated(5, () => {
    g.at(x, 1, z, 0, () => {
      g.box(0, 0.033, 0, 0.482, 0.065, 0.406, metal, 0x534443);
      g.box(0, 0.063, 0.17, 0.477, 0.011, 0.061, steel, 0xd8c9b9);
      turned(
        g,
        0,
        0.065,
        -0.018,
        [
          [0, 0.165],
          [0.013, 0.166],
          [0.02, 0.16],
        ],
        steel,
        0x969da4,
        20,
      );
      disc(g, 0, 0.086, -0.018, 0.154, 0xcc4934, true);
      turned(
        g,
        0,
        0.086,
        -0.018,
        [
          [0, 0.006],
          [0.011, 0.005],
        ],
        steel,
        bright,
        6,
      );
      const S = 0.181 * side;
      turned(
        g,
        S,
        0.065,
        -0.145,
        [
          [0, 0.032],
          [0.038, 0.031],
          [0.041, 0.014],
          [0.062, 0.014],
        ],
        steel,
        bright,
        9,
      );
      g.rod(
        [S, 0.121, -0.15],
        [0.112 * side, 0.107, 0.041],
        0.012,
        steel,
        bright,
        7,
      );
      g.rod(
        [S, 0.122, -0.153],
        [0.195 * side, 0.124, -0.183],
        0.037,
        metal,
        dark,
        8,
      );
      g.box(0.112 * side, 0.104, 0.049, 0.021, 0.014, 0.042, metal, dark);
      g.rod(
        [0.112 * side, 0.099, 0.063],
        [0.112 * side, 0.086, 0.063],
        0.003,
        steel,
        bright,
      );
      for (const a of [0.136, 0.183]) {
        g.rod(
          [side * a, 0.041, 0.201],
          [side * a, 0.041, 0.219],
          0.037,
          steel,
          bright,
          10,
        );
        g.rod(
          [side * a, 0.041, 0.219],
          [side * a, 0.041, 0.223],
          0.029,
          metal,
          dark,
          10,
        );
      }
      g.box(
        -side * 0.177,
        0.041,
        0.205,
        0.048,
        0.009,
        0.006,
        MAT.filament,
        0xff8427,
      );
    });
  });
}
