import { MAT } from "../buildings/joinery.mjs";
const { cos, sin, PI, hypot, sqrt, max, min, round } = Math;
const unit = (v) => {
  const f = 1 / hypot(...v);
  return v.map((q) => q * f);
};

// A steep, split schist block. Columns above a non-circular footprint
// share the hinge of a cleft; the two shoulders shear at different heights.
export function shard(g, R, x, y, z, rx, rz, h, tilt, tone, small = false) {
  const n = small ? 6 : 11;
  const boss = R() * 0.24 + 0.61,
    brow = R() * 0.26 + 0.44,
    shiftX = R() * 0.32 - 0.14,
    shiftZ = R() * 0.34 - 0.17;
  const id = R();
  const rim = Array.from({ length: n }, (_, i) => {
    const a = (2 * PI * (i + R() * 0.425)) / n;
    const scale = 0.853 + R() * 0.237;
    return [
      Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), 0.75) * scale,
      Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), 0.72) * scale,
      R() * 0.126 - 0.062,
      R() * 0.36 - 0.18,
      R() * 0.44 - 0.212,
    ];
  });
  let prev;
  const sections = small
    ? [
        [1, -0.28],
        [0.95, 0.35],
        [0.55, 0.88],
        [0, 0.95],
      ]
    : [
        [1, -0.21],
        [0.997, 0.087],
        [0.904, 0.337],
        [boss, brow],
        [boss * 0.803, 0.77],
        [0.484, 0.899],
        [0.259, 0.973],
        [0, 1.008],
      ];
  for (const [w, t] of sections) {
    const row = rim.map(([u, v, f, k, q], i) => {
      const h0 = t + f * (1 + 0.87 * t) * w;
      const a = w * (1 + k * (t > 0.47 ? 1 : 0.2) + R() * 0.061);
      const xx = (u * a + tilt * h0 + w * q * 0.185 + shiftX * t * t) * rx;
      const zz = (v * a + shiftZ * t + q * w * 0.216) * rz;
      const lift = h0 + w * t * (0.14 * v + 0.051 * u);
      return [x + xx, y + h * lift, z + zz];
    });
    if (prev)
      for (let i = 0; i < n; ++i) {
        const j = (i + 1) % n;
        const shade = 0.731 + R() * 0.21 + 0.242 * t;
        g.face(
          prev[i],
          row[i],
          w ? row[j] : prev[j],
          w ? prev[j] : null,
          MAT.cleft,
          tone,
          { id, shade },
        );
      }
    prev = row;
  }
}

// A tuft surface with a scalloped outline. Do not disturb the position
// of the stones when changing the number of segments used by the moss.
export function cushion(g, R, x, y, z, rx, rz, h, col, n = 12, leaf = false) {
  const id = R(),
    a = R() * 2 * PI;
  const rim = Array.from({ length: n }, (_, i) => {
    const t = (2 * PI * i) / n;
    const r =
      0.968 +
      0.065 * cos(3 * t + a) +
      0.041 * sin(7 * t - 0.764 * a) +
      0.098 * (R() - 0.46);
    return [cos(t) * r, sin(t) * r, 0.78 + 0.441 * R()];
  });
  let prev, nn;
  const rings =
    n < 9
      ? [
          [1.024, -0.23],
          [0.772, 0.577],
          [0, 1],
        ]
      : [
          [1, -0.16],
          [0.944, 0.323],
          [0.787, 0.751],
          [0.46, 0.94],
          [0, 1.023],
        ];
  for (const [q, b] of rings) {
    const normals = [];
    const row = rim.map(([u, v, l]) => {
      const f = 1 + (l - 1) * q * 0.47;
      normals.push(
        unit([u * q, max(0.13, b * 0.83) * min(3, rx / h), (v * q * rx) / rz]),
      );
      return [x + q * rx * u * f, y + h * b * f, z + q * rz * v * f];
    });
    if (prev)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ns = q
          ? [nn[i], normals[i], normals[j], nn[j]]
          : [nn[i], normals[i], nn[j]];
        g.face(
          prev[i],
          row[i],
          q ? row[j] : prev[j],
          q ? prev[j] : null,
          leaf ? MAT.leaf : MAT.cushion,
          col,
          { shade: 0.568 + b * 0.486 + R() * 0.084, id, normals: ns },
        );
      }
    prev = row;
    nn = normals;
  }
}
const mossTones = [
  0x829440, 0x809031, 0x606f21, 0x607124, 0x959645, 0x687824, 0x6d8131,
  0x7d8b27,
];
const rocks = [0x696665, 0x605e59, 0x6c6561, 0x6a6457, 0x5c5b61, 0x635f5d];
const pick = (l, R) => l[Math.floor(l.length * R())];

export function islet(g, rand, site, stone, index, detail) {
  const { a, b, r, size } = site;
  const [u, v, w, h] = stone;
  const d = r * w;
  const x = u * a,
    z = v * b;
  const height = h * r * size * (index === 0 ? 1 : index === 1 ? 0.79 : 0.949);
  const tilt = 0.17 + rand() * 0.223;
  const sign = u > 0 ? -1 : 1;
  const tone = pick(rocks, rand);
  const side = index === 0 ? 1.08 : 0.985;
  if (detail < 0.174) {
    shard(
      g,
      rand,
      x,
      0,
      z,
      d * 0.536,
      d * 0.453,
      height,
      tilt * sign,
      tone,
      true,
    );
    cushion(g, rand, x, 0, z, 0.976 * d, 0.716 * d, d * 0.096, 0x697129, 6);
    return;
  }
  shard(
    g,
    rand,
    x,
    0,
    z,
    d * 0.51 * side,
    d * 0.458,
    height,
    tilt * sign,
    tone,
  );
  shard(
    g,
    rand,
    x + d * sign * 0.405,
    0.0,
    z + 0.095 * d,
    d * 0.225,
    d * 0.199,
    height * 0.709,
    tilt * sign,
    tone,
  );
  shard(
    g,
    rand,
    x - 0.537 * d,
    0,
    z + d * 0.135,
    d * 0.286,
    d * 0.265,
    height * 0.313,
    sign * 0.094,
    pick(rocks, rand),
  );
  if (site.r > 1.41)
    shard(
      g,
      rand,
      x + 0.115 * d,
      0,
      z - 0.312 * d,
      d * 0.269,
      d * 0.185,
      height * 0.571,
      tilt * sign,
      tone,
    );
  cushion(
    g,
    rand,
    x,
    0,
    z,
    0.94 * d,
    0.695 * d,
    d * 0.099,
    0x5c6627,
    detail > 0.54 ? 27 : 12,
  );

  // Leafy runners and crumbly outliers overlap the low skirt, so that
  // loose quartz pebbles break the seam against the white gravel.
  const k = round((14 + 39 * d) * detail);
  for (let i = 0; i < k; i++) {
    const t = (2 * PI * (i + 0.315 * rand())) / k,
      j = 0.667 + rand() * 0.232;
    const px = x + d * j * cos(t),
      pz = z + 0.772 * d * j * sin(t);
    const m = d * (0.066 + 0.171 * rand());
    cushion(
      g,
      rand,
      px,
      0,
      pz,
      m,
      m * (0.71 + 0.28 * rand()),
      0.041 * d + m * 0.307,
      pick(mossTones, rand),
      7,
    );
    // The stalks are anchored below the crown of the same cushion.
    // Avoid a regular fringe by varying the count with real dimensions.
    if (d > 0.34 && detail > 0.49 && rand() < 0.69) {
      const hue = pick(mossTones, rand);
      for (let j = 0; j < Math.ceil(detail * m * 142); j++) {
        const theta = 2.39996323 * j,
          a = cos(theta),
          b = sin(theta),
          k = 0.211 + rand() * 0.644;
        const u = px + m * a * k,
          v = pz + m * 0.638 * b * k,
          h = (0.058 * d + m * 0.312) * (0.934 - 0.385 * k * k);
        const w = 0.0036 + rand() * 0.006;
        const A = [u - w * b, h * 0.41, v + w * a],
          B = [u + w * b, h * 0.41, v - w * a];
        const C = [u + w * a * 0.991, h + 0.006 + rand() * 0.018, v + w * b];
        g.face(A, B, C, null, MAT.leaf, hue, { id: 1.75, shade: 1.22 });
        g.face(B, A, C, null, MAT.leaf, hue, { id: 1.6, shade: 1.178 });
      }
    }
    if (rand() < 0.083) {
      const size = d * (0.036 + 0.052 * rand());
      shard(
        g,
        rand,
        x + d * (0.815 + rand() * 0.176) * cos(t),
        -0.008 * d,
        z + (0.694 + 0.116 * rand()) * d * sin(t),
        size,
        0.695 * size,
        size * 0.961,
        0.085,
        0x999389,
        true,
      );
    }
    if (d > 0.32 && rand() < 0.37) {
      for (let j = 0; j < 3; j++) {
        const sx = px + (rand() - 0.5) * 0.064 * d,
          sz = pz + (rand() - 0.5) * 0.112 * d;
        const root = [sx, d * 0.026, sz],
          tip = [
            sx + (rand() - 0.5) * 0.051 * d,
            d * (0.141 + rand() * 0.055),
            sz + (rand() - 0.5) * 0.06 * d,
          ];
        g.rod(root, tip, d * 0.0055, MAT.pinna, 0x919339, 3);
        g.rod(
          tip,
          [tip[0] - 0.009 * d, tip[1] + 0.016 * d, tip[2]],
          0.0091 * d,
          MAT.pinna,
          0xe4b045,
          4,
          0.64,
        );
      }
    }
  }
}
