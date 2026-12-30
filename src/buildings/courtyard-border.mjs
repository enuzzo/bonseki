import { stepStone } from "./gate.mjs";
import { MAT } from "./joinery.mjs";
import { cushion } from "../land/islets.mjs";
const { cos, sin, PI, min, max, hypot, sqrt, round } = Math;
const boxGreen = [0x687d2d, 0x899543, 0x7f9d41, 0x91a94e, 0x55692b, 0x60812d];
const straw = [0xb89762, 0xa37e49, 0x8c704d, 0x947347, 0x987342];
const pick = (l, R) => l[Math.floor(l.length * R())];

function screen(g, a, b, h, R, layers) {
  const left = -a * 0.619,
    right = a * 0.633,
    z = -b + 0.029;
  const n = 2 * Math.ceil((right - left) / 0.112);
  const w = (right - left) / n,
    t = h / layers,
    thickness = min(0.008, w * 0.155);
  g.box(
    (left + right) * 0.5,
    h * 0.475,
    z - 1.664 * thickness,
    right - left,
    h * 0.973,
    0.01,
    MAT.bamboo,
    0x8c6536,
  );
  for (let k = 0; k < n; k++) {
    const x = left + (k + 0.5) * w;
    g.box(
      x,
      h * 0.464,
      z + 0.003,
      w * 0.269,
      h * 0.977,
      thickness * 1.51,
      MAT.bamboo,
      pick(straw, R),
    );
  }
  // A half course of overlap every other row, each strip bends out where
  // it crosses the upright lath. Both faces remain visible from above.
  for (let j = 0; j < layers; j++) {
    const tint = pick(straw, R);
    for (let k = 0; k < n; k++) {
      const side = (k + j) % 2 ? 1 : -1,
        x = left + k * w + 0.5 * w;
      const lo = t * j,
        hi = (j + 0.955) * t;
      const u = z + thickness * (0.665 + 0.983 * side);
      g.face(
        [x - w * 0.5, lo, z],
        [x - w * 0.31, lo, u],
        [x - w * 0.31, hi, u],
        [x - w * 0.5, hi, z],
        MAT.bamboo,
        tint,
        { shade: 0.778 },
      );
      g.face(
        [x - w * 0.31, lo, u],
        [x + w * 0.31, lo, u],
        [x + w * 0.31, hi, u],
        [x - w * 0.31, hi, u],
        MAT.bamboo,
        tint,
      );
      g.face(
        [x + w * 0.31, lo, u],
        [x + w * 0.5, lo, z],
        [x + w * 0.5, hi, z],
        [x + w * 0.31, hi, u],
        MAT.bamboo,
        tint,
        { shade: 0.806 },
      );
      if (side < 0)
        g.face(
          [x + w * 0.5, lo, z - 0.018],
          [x - w * 0.5, lo, z - 0.018],
          [x - w * 0.5, hi, z - 0.018],
          [x + w * 0.5, hi, z - 0.018],
          MAT.bamboo,
          tint,
        );
    }
  }
  for (const side of [-1, 1]) {
    const back = z + 0.012 * side;
    for (const H of [0.062, h - 0.107])
      g.rod([left, H, back], [right, H, back], 0.026, MAT.bamboo, 0x997853, 6);
  }
  g.rod([left, h, z], [right, h, z], 0.049, MAT.bamboo, 0x987345, 8);
  for (const x of [left, (left + right) / 2, right]) {
    const top = h + 0.068 + R() * 0.017;
    const d = min(0.066, h * 0.238);
    g.rod([x, -0.143, z], [x, top, z], d, MAT.bamboo, pick(straw, R), 10);
    g.rod([x, top, z], [x, top + 0.001, z], d * 0.71, MAT.bamboo, 0x5a402a, 9);
    g.rod([x, 0.049, z], [x, 0.064, z], d + 0.008, MAT.wood, 0x643a16, 9);
    g.rod(
      [x, h - 0.076, z],
      [x, h - 0.062, z],
      d + 0.007,
      MAT.bamboo,
      0x745a31,
      9,
    );
    for (let j = -1; j <= 1; j++) {
      const y = h - 0.025 + 0.008 * j;
      g.rod([x, y, z], [x, y + 0.0062, z], d + 0.012, MAT.wood, 0x55391c, 8);
    }
    for (const f of [-1, 1])
      g.rod(
        [x - 0.03, h + 0.016 * f, z + 0.018],
        [x + 0.032, h - 0.051 * f, z + 0.032],
        0.006,
        MAT.wood,
        0x493522,
        4,
      );
  }
}

export function tip(g, x, y, z, theta, r, h, color, width = 0.43) {
  const dx = cos(theta) * r,
    dz = sin(theta) * r;
  const near = [x, y, z],
    far = [x + dx, y + h, z + dz];
  const a = [
    x + dx * 0.545 + dz * width,
    y + h * 0.54 + r * 0.134,
    z + dz * 0.545 - dx * width,
  ];
  const b = [
    x + dx * 0.545 - dz * width,
    y + h * 0.562 + r * 0.117,
    z + dz * 0.545 + dx * width,
  ];
  g.face(near, b, far, a, MAT.leaf, color, { id: 1.55 });
  g.face(near, a, far, b, MAT.leaf, color, { id: 1.37, shade: 0.681 });
}
function bush(g, R, x, y, z, r, h, detail) {
  const hue = pick(boxGreen, R);
  // Branch tips break the clipped surface. The interior retains volume
  // when the little leaves become smaller than a pixel.
  cushion(g, R, x, y, z, r, 0.79 * r, h, hue, 12, true);
  const count = round(detail * r * 575) + 28;
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / count,
      theta = 2.39996323 * i;
    const d = r * (0.976 - 0.37 * t * t) * sqrt(1 - t * t);
    const a = cos(theta),
      b = sin(theta);
    tip(
      g,
      x + d * a,
      y + t * h,
      z + 0.78 * d * b,
      theta + R() * 2 - 1,
      0.026 + R() * 0.034,
      0.018 + 0.043 * R(),
      pick(boxGreen, R),
    );
  }
}
function hedge(g, R, a, b, h, detail) {
  const n = max(5, round(4.774 * a)),
    span = (1.783 * a) / n,
    z = -b + 0.035;
  g.rod(
    [-0.917 * a, 0.026, z],
    [0.917 * a, 0.026, z],
    0.053,
    MAT.wood,
    0x462e1c,
    5,
  );
  for (let i = 0; i < n; ++i) {
    const x = (i + 0.5 - 0.5 * n) * span;
    const size = min(0.245, span * (0.691 + 0.153 * R())),
      H = h * (0.862 + 0.154 * R());
    g.rod(
      [x, -0.052, z],
      [x, H * 0.745, z],
      0.028,
      MAT.wood,
      0x6a4832,
      5,
      0.641,
    );
    for (const s of [-1, 1])
      g.rod(
        [x, 0.061, z],
        [x + s * size * 0.785, H * 0.844, z + size * 0.225],
        0.021,
        MAT.wood,
        0x644a38,
        4,
        0.417,
      );
    bush(g, R, x, 0.026, z + 0.044 * R(), size, H - 0.02, detail);
    if (i && i % 4 !== 1)
      bush(
        g,
        R,
        x - 0.3 * size,
        -0.017,
        z + size * 0.475,
        size * 0.753,
        H * 0.667,
        detail * 0.594,
      );
  }
}
export function courtyardBorder(g, R, site, detail) {
  const { a, b, r, id } = site;
  const h = min(0.492, r * 0.217);
  const behind = id % 3;
  if (site.open) {
    if (detail < 0.25) return;
    const sign = site.stones[0][0] > 0 ? 1 : -1;
    const d = min(0.366, r * 0.135);
    const x = sign * a * 0.651,
      z = -b * 0.852;
    bush(g, R, x, -0.06, z, d, d * 1.265, detail);
    for (const dir of [-1, 1]) {
      bush(
        g,
        R,
        x - dir * d * 0.975,
        -0.064,
        z + dir * d * 0.47,
        d * 0.831,
        d * (0.59 + 0.495 * R()),
        detail,
      );
    }
    return;
  }
  if (r < 0.91 || detail < 0.22) return;
  if (behind === 2 || r < 1.78) {
    screen(g, a, b, h, R, max(4, Math.round(h / 0.037)));
    const near = site.stones[0][0] > 0 ? 1 : -1;
    const steps = [
      [-0.583, 0.623, 0.262, 0.172],
      [-0.307, 0.782, 0.274, 0.197],
    ];
    // Set the slabs into the grass beyond the screen. The farthest
    // corner remains within the planted radius.
    for (const [x, z, width, depth] of steps) {
      g.at(near * x * r, -0.045, -z * r, (R() - 0.5) * 0.49, () =>
        stepStone(g, width * r, depth * r, 0.068, 0x847971),
      );
    }
  } else if (behind === 0) hedge(g, R, a, b, h * 0.511, detail);
  if (behind !== 0 || r < 1.78) {
    const u = a * 0.811 * (site.stones[0][0] > 0 ? 1 : -1),
      v = -b * 0.764;
    const d = min(0.253, r * 0.144);
    bush(g, R, u, -0.015, v, d, h * 0.84, detail);
    bush(g, R, u * 0.749, -0.015, v * 0.873, d * 0.677, h * 0.328, detail);
    bush(g, R, u, -0.015, v + d, d * 0.646, h * 0.546, detail);
  }
  // Soften the seam outside the dark frame where turf meets gravel.
  for (let i = 0; i < round(11 * r * detail); i++) {
    const back = R() < 0.143 ? 1 : -1;
    const x = (2 * R() - 1) * a * 0.859;
    const h = min(0.056, 0.033 * r);
    cushion(
      g,
      R,
      x,
      -0.036,
      back * (b + 0.017),
      0.89 * h + R() * h * 1.181,
      0.84 * h,
      h * 1.109,
      pick(boxGreen, R),
      6,
    );
  }
}
