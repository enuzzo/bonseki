import { MAT } from "./joinery.mjs";

// A diametral section crosses each row [height, radius]. An optional
// colour on a row belongs to the band ending there. Share the normals
// around a ring, yet keep the crease at a rolled rim or cushion seam.
export function turned(
  g,
  x,
  y,
  z,
  section,
  material,
  col,
  facets = 12,
  closed = false,
) {
  const ring = [],
    id = g.random();
  for (let i = 0; i < facets; i++) {
    const a = (2 * Math.PI * i) / facets;
    ring.push([Math.cos(a), -Math.sin(a)]);
  }
  function slice([h, r]) {
    return ring.map(([c, s]) => [x + c * r, y + h, z + s * r]);
  }
  let lower = slice(section[0]);
  const bottom = lower;
  for (let j = 1; j < section.length; j++) {
    const [h, r, tint = col, finish = material] = section[j];
    const band = finish === MAT.ceramicTrim;
    const [y0, r0] = section[j - 1],
      dy = h - y0,
      dr = r - r0;
    const run = Math.hypot(dy, dr);
    const normals = ring.map(([c, s]) => [
      (c * dy) / run,
      -dr / run,
      (s * dy) / run,
    ]);
    const upper = slice(section[j]);
    for (let i = 0; i < facets; i++) {
      const n = (i + 1) % facets;
      g.face(lower[i], lower[n], upper[n], upper[i], finish, tint, {
        id,
        u: i / facets,
        v: band ? 1 : y0,
        width: 1 / facets,
        height: band ? -1 : run,
        normals: [normals[i], normals[n], normals[n], normals[i]],
      });
    }
    lower = upper;
  }
  if (closed) return;
  for (let i = 2; i < facets; i++) {
    g.face(bottom[0], bottom[i], bottom[i - 1], null, material, col, { id });
    g.face(
      lower[0],
      lower[i - 1],
      lower[i],
      null,
      material,
      section.at(-1)[2] ?? col,
      { id },
    );
  }
}

export function barSeat(g, x, z, col) {
  g.pad(x, 0, z, 0.371, 0.352, 0.92, 0.571);
  g.isolated(5, () => {
    const m = MAT.steel;
    turned(
      g,
      x,
      0,
      z,
      [
        [-0.002, 0.166],
        [0.023, 0.166],
        [0.047, 0.139],
        [0.053, 0.052],
      ],
      m,
      0x44464c,
    );
    turned(
      g,
      x,
      0,
      z,
      [
        [0.048, 0.042],
        [0.083, 0.042],
        [0.087, 0.034],
        [0.571, 0.034],
        [0.599, 0.102],
      ],
      m,
      0x707078,
      10,
    );
    // One hollow, tube-section footrest, brazed to the column.
    for (const a of [0, 2.0944, 4.1888]) {
      const c = Math.cos(a),
        s = Math.sin(a);
      g.rod(
        [x + c * 0.026, 0.205, z + s * 0.026],
        [x + c * 0.116, 0.205, z + s * 0.116],
        0.012,
        m,
        0x827464,
        5,
      );
    }
    turned(
      g,
      x,
      0.205,
      z,
      [
        [0, 0.121],
        [0.009, 0.115],
        [0.008, 0.106],
        [0, 0.102],
        [-0.008, 0.106],
        [-0.009, 0.115],
        [0, 0.121],
      ],
      m,
      0xb6ab99,
      16,
      true,
    );
    turned(
      g,
      x,
      0,
      z,
      [
        [0.575, 0.134],
        [0.599, 0.167],
        [0.618, 0.167, 0x93806a],
      ],
      m,
      0x514b45,
      16,
    );
    turned(
      g,
      x,
      0,
      z,
      [
        [0.614, 0.158],
        [0.627, 0.174],
        [0.694, 0.174],
        [0.698, 0.175, 0xe19363],
        [0.704, 0.17],
        [0.716, 0.146],
        [0.718, 0.087],
      ],
      MAT.vinyl,
      col,
      16,
    );
  });
}
