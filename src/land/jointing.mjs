// Rock is a solid cut by joints. Two steep families and one of gentle sheets
// divide it again and again, each cut ending against an older one, as joints
// do: hence blocks of every size, whole faces beside broken zones, and no
// course that runs through like in a wall. The cuts depend on the seed and on
// the rock, never on the terrain, so a brush only decides which blocks stand.
import { hashCell } from "./landform.mjs";
const { floor, sin, cos, exp, max, min, sqrt, log, PI, imul } = Math;
const rad = PI / 180;

const corner = (u, v, w, seed) => {
  let h =
    imul(u, 0x5692161d) ^
    imul(v, 0x4f1bbcdc) ^
    imul(w, 0x2c1b3c6d) ^
    imul(seed, 0x632be5ab);
  h = imul(h ^ (h >>> 15), 0x7feb352d);
  return ((h ^ (h >>> 14)) >>> 0) / 2147483648 - 1;
};
export function lattice3(x, y, z, seed) {
  const i = floor(x),
    j = floor(y),
    k = floor(z);
  let a = x - i,
    b = y - j,
    c = z - k;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  c = c * c * (3 - 2 * c);
  const near =
    (corner(i, j, k, seed) * (1 - a) + corner(i + 1, j, k, seed) * a) *
      (1 - b) +
    (corner(i, j + 1, k, seed) * (1 - a) + corner(i + 1, j + 1, k, seed) * a) *
      b;
  const far =
    (corner(i, j, k + 1, seed) * (1 - a) + corner(i + 1, j, k + 1, seed) * a) *
      (1 - b) +
    (corner(i, j + 1, k + 1, seed) * (1 - a) +
      corner(i + 1, j + 1, k + 1, seed) * a) *
      b;
  return near * (1 - c) + far * c;
}

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Blocks in one of these cells belong to each other; the cells are the master
// joints, which cross everything.
const cell = [10.5, 12, 9];

export function jointing(record, seed, facing = 0) {
  const [A, B, C] = record.joints;
  const steep = ({ turn, dip }) => {
    const a = facing + turn * rad,
      d = dip * rad;
    return [sin(a) * cos(d), sin(d), cos(a) * cos(d)];
  };
  const N = [
    steep(A),
    steep(B),
    [
      sin(facing) * sin(C.dip * rad),
      cos(C.dip * rad),
      cos(facing) * sin(C.dip * rad),
    ],
  ];
  const det = dot(N[0], cross(N[1], N[2]));
  const M = [cross(N[1], N[2]), cross(N[2], N[0]), cross(N[0], N[1])].map((v) =>
    v.map((k) => k / det),
  );
  const gaps = [A.gap, B.gap, C.gap],
    spreads = [A.spread, B.spread, C.spread];

  // No joint is a perfect plane: over a few metres it wavers by some degrees.
  function warp(x, y, z, out) {
    for (let k = 0; k < 3; k++)
      out[k] =
        0.24 * lattice3(x / 5.2 + 7 * k, y / 5.2, z / 5.2, seed + 61 + k) +
        0.42 * lattice3(x / 19, y / 19 + 3 * k, z / 19, seed + 71 + k);
    return out;
  }
  const w = [0, 0, 0];
  const toJoints = (x, y, z) => {
    warp(x, y, z, w);
    const p = [x + w[0], y + w[1], z + w[2]];
    return [dot(N[0], p), dot(N[1], p), dot(N[2], p)];
  };
  const toWorld = (u, v, t, out = [0, 0, 0]) => {
    const x = u * M[0][0] + v * M[1][0] + t * M[2][0],
      y = u * M[0][1] + v * M[1][1] + t * M[2][1],
      z = u * M[0][2] + v * M[1][2] + t * M[2][2];
    warp(x, y, z, w);
    // One step back is enough: every point goes through the same reckoning.
    warp(x - w[0], y - w[1], z - w[2], w);
    out[0] = x - w[0];
    out[1] = y - w[1];
    out[2] = z - w[2];
    return out;
  };

  // Master joints, shifted from a regular grid by up to a third of a cell.
  const lines = [new Map(), new Map(), new Map()];
  const master = (axis, i) => {
    let v = lines[axis].get(i);
    if (v === undefined) {
      v =
        cell[axis] *
        (i + 0.33 * (hashCell(i, axis + 5, seed + 19) / 2147483648 - 1));
      lines[axis].set(i, v);
    }
    return v;
  };
  const roots = new Map();
  function root(i, j, k) {
    const name = ((i + 512) * 1024 + j + 512) * 1024 + k + 512;
    let node = roots.get(name);
    if (!node) {
      node = {
        lo: [master(0, i), master(1, j), master(2, k)],
        hi: [master(0, i + 1), master(1, j + 1), master(2, k + 1)],
        key: hashCell(imul(i, 73) + k, j, seed + 401),
        depth: 0,
      };
      roots.set(name, node);
    }
    return node;
  }
  const slot = (axis, v) => {
    let i = floor(v / cell[axis]);
    while (master(axis, i) > v) i--;
    while (master(axis, i + 1) <= v) i++;
    return i;
  };

  // Children are made when somebody asks, and stay.
  // `force` breaks a block that would have stayed whole, along its longest side.
  function split(node, force = false) {
    if (node.kids || (node.kids === null && !force)) return node.kids;
    const { lo, hi, key } = node;
    const rnd = (k) => hashCell(key, k, 977) / 4294967296;
    const size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    // Slow variation over the cliff: some of it is whole, some is shattered.
    const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2);
    const zone = lattice3(c[0] / 6.5, c[1] / 6.5, c[2] / 5, seed + 131);
    const loose = exp(
      record.massive * (0.62 - 2.5 * zone) + 0.5 * (rnd(1) + rnd(2) - 1),
    );
    let axis = -1,
      most = force ? 0.8 : 1.45;
    for (let k = 0; k < 3; k++) {
      const gauss =
        sqrt(-2 * log(1 - 0.999 * rnd(3 + k))) * cos(2 * PI * rnd(6 + k));
      const gap = gaps[k] * loose * exp(0.55 * spreads[k] * gauss);
      const ratio = force ? size[k] : size[k] / gap;
      if (ratio > most && size[k] > 0.62) {
        axis = k;
        most = ratio;
      }
    }
    if (axis < 0 || node.depth > 17) return (node.kids = null);
    const lean = rnd(10) + rnd(11) - 1;
    const at = lo[axis] + size[axis] * (0.5 + 0.27 * lean);
    const left = hi.slice(),
      right = lo.slice();
    left[axis] = right[axis] = at;
    const next = node.depth + 1;
    return (node.kids = [
      { lo, hi: left, key: hashCell(key, 21, 5), depth: next },
      { lo: right, hi, key: hashCell(key, 22, 5), depth: next },
      axis,
      at,
    ]);
  }
  let last = null;
  function leafIn(q) {
    // Most questions come in groups about one block.
    if (
      last?.kids === null &&
      q[0] >= last.lo[0] &&
      q[0] < last.hi[0] &&
      q[1] >= last.lo[1] &&
      q[1] < last.hi[1] &&
      q[2] >= last.lo[2] &&
      q[2] < last.hi[2]
    )
      return last;
    let node = root(slot(0, q[0]), slot(1, q[1]), slot(2, q[2]));
    for (let kids; (kids = split(node));)
      node = q[kids[2]] < kids[3] ? kids[0] : kids[1];
    return (last = node);
  }
  // Every block that may touch the box, skipping what `far` rejects.
  function visit(box, far, found) {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 8; c++) {
      const q = toJoints(
        box[c & 1],
        box[2 + ((c >> 1) & 1)],
        box[4 + (c >> 2)],
      );
      for (let k = 0; k < 3; k++) {
        lo[k] = min(lo[k], q[k] - 0.6);
        hi[k] = max(hi[k], q[k] + 0.6);
      }
    }
    const walk = (node) => {
      const c = toWorld(
        (node.lo[0] + node.hi[0]) / 2,
        (node.lo[1] + node.hi[1]) / 2,
        (node.lo[2] + node.hi[2]) / 2,
        [0, 0, 0],
      );
      const r =
        0.56 *
          sqrt(
            (node.hi[0] - node.lo[0]) ** 2 +
              (node.hi[1] - node.lo[1]) ** 2 +
              (node.hi[2] - node.lo[2]) ** 2,
          ) +
        0.1;
      if (far(c, r)) return;
      const kids = split(node);
      if (kids) {
        walk(kids[0]);
        walk(kids[1]);
      } else {
        node.centre = c;
        node.reach = r;
        found(node);
      }
    };
    const middle = (n) =>
      toWorld(
        (n.lo[0] + n.hi[0]) / 2,
        (n.lo[1] + n.hi[1]) / 2,
        (n.lo[2] + n.hi[2]) / 2,
        [0, 0, 0],
      );
    // Breaks a block found earlier and returns the two parts, or nothing.
    visit.part = (node) => {
      const kids = split(node, true);
      if (!kids) return null;
      for (const n of [kids[0], kids[1]]) {
        n.kids = null;
        n.centre = middle(n);
        n.reach = node.reach;
      }
      return [kids[0], kids[1]];
    };
    for (let i = slot(0, lo[0]); i <= slot(0, hi[0]); i++)
      for (let j = slot(1, lo[1]); j <= slot(1, hi[1]); j++)
        for (let k = slot(2, lo[2]); k <= slot(2, hi[2]); k++)
          walk(root(i, j, k));
  }
  return { N, M, gaps, toJoints, toWorld, leafIn, visit, seed };
}
