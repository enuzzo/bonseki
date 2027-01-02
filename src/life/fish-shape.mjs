import * as T from "three";
// Local +X is the nose. Positions are fractions of total length, including
// the lobes of the caudal fin. A station gives distance from the snout,
// lateral radius, height of the dorsal line and height of the belly.
const profiles = [
  // Common carp, deep at the shoulders with a long dorsal fin.
  [
    [0, 0.018, 0.002, -0.027],
    [0.026, 0.041, 0.039, -0.049],
    [0.09, 0.065, 0.067, -0.062],
    [0.18, 0.086, 0.092, -0.088],
    [0.27, 0.102, 0.127, -0.101],
    [0.35, 0.107, 0.136, -0.105],
    [0.46, 0.096, 0.128, -0.1],
    [0.57, 0.07, 0.099, -0.078],
    [0.66, 0.044, 0.067, -0.048],
    [0.745, 0.022, 0.035, -0.028],
    [0.803, 0.011, 0.036, -0.034],
  ],
  // Trout have a strong spindle-shaped peduncle and an adipose fin.
  [
    [0, 0.008, 0.004, -0.013],
    [0.057, 0.029, 0.03, -0.034],
    [0.15, 0.048, 0.057, -0.054],
    [0.28, 0.074, 0.083, -0.071],
    [0.39, 0.077, 0.085, -0.073],
    [0.51, 0.062, 0.074, -0.068],
    [0.64, 0.046, 0.054, -0.057],
    [0.74, 0.026, 0.034, -0.035],
    [0.82, 0.017, 0.024, -0.024],
    [0.85, 0.012, 0.03, -0.03],
  ],
  // The reef grazer's apparently large side profile is narrow from above.
  [
    [0, 0.012, 0.014, -0.01],
    [0.054, 0.03, 0.067, -0.036],
    [0.148, 0.057, 0.168, -0.128],
    [0.25, 0.076, 0.228, -0.196],
    [0.39, 0.074, 0.231, -0.217],
    [0.5, 0.054, 0.204, -0.204],
    [0.63, 0.036, 0.142, -0.134],
    [0.73, 0.024, 0.079, -0.067],
    [0.814, 0.012, 0.046, -0.036],
  ],
  [
    [0, 0.009, 0.006, -0.007],
    [0.055, 0.03, 0.032, -0.023],
    [0.187, 0.061, 0.071, -0.059],
    [0.33, 0.069, 0.083, -0.079],
    [0.45, 0.062, 0.073, -0.077],
    [0.57, 0.043, 0.063, -0.051],
    [0.717, 0.024, 0.022, -0.02],
    [0.816, 0.011, 0.009, -0.008],
  ],
  // Sea bream: an oval plate with a steep forehead.
  [
    [0, 0.014, 0.0, -0.022],
    [0.05, 0.034, 0.055, -0.05],
    [0.14, 0.058, 0.13, -0.105],
    [0.25, 0.07, 0.178, -0.15],
    [0.38, 0.068, 0.185, -0.158],
    [0.5, 0.053, 0.16, -0.136],
    [0.62, 0.035, 0.108, -0.09],
    [0.72, 0.022, 0.056, -0.047],
    [0.805, 0.012, 0.04, -0.036],
  ],
  // Damselfish: small, high, with a deeply forked tail.
  [
    [0, 0.012, 0.006, -0.014],
    [0.05, 0.032, 0.05, -0.046],
    [0.14, 0.056, 0.125, -0.11],
    [0.26, 0.07, 0.168, -0.152],
    [0.39, 0.066, 0.168, -0.15],
    [0.51, 0.048, 0.135, -0.118],
    [0.62, 0.03, 0.085, -0.073],
    [0.71, 0.018, 0.045, -0.04],
    [0.77, 0.011, 0.038, -0.036],
  ],
];
export function anatomy(k) {
  const carp = k === 0,
    trout = k === 1,
    tang = k === 2 || k > 3,
    swift = k === 3;
  const contour = profiles[k],
    n = 14,
    points = [],
    part = [],
    tri = [];
  function v(t, y, z, feature = 0, u = 0, w = 0) {
    part.push(feature, u, w);
    points.push(0.39 - t, y, z);
    return points.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    tri.push(a, b, d, b, c, d);
  }
  function ring(t, w, top, bottom) {
    const first = points.length / 3;
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      const j = v(
        t,
        (top + bottom) * 0.5 + (top - bottom) * 0.5 * Math.cos(a),
        Math.sin(a) * w,
      );
      if (first) {
        const l = first + ((i + 1) % n);
        quad(j - n, j, l, l - n);
      }
    }
  }
  for (let i = 0; i < contour.length - 1; i++) {
    const a = contour[i],
      b = contour[i + 1],
      before = contour[Math.max(0, i - 1)],
      after = contour[Math.min(contour.length - 1, i + 2)];
    ring(...a);
    ring(
      ...a.map((v, j) => 0.5625 * (v + b[j]) - 0.0625 * (before[j] + after[j])),
    );
  }
  ring(...contour.at(-1));
  const tail = points.length / 3 - n;
  for (let i = 1; i < n - 1; i++)
    tri.push(0, i, i + 1, tail, tail + i + 1, tail + i);
  // Each strip runs from a fin root towards one ray. Spread and bend
  // vary along the membrane, allowing the two pectorals to row separately.
  function fin(id, rows) {
    const start = points.length / 3;
    for (let j = 0; j < rows.length; j++) {
      const [t, y, z, T1, Y, Z] = rows[j];
      for (let i = 0; i <= 3; i++) {
        const blend = i / 3;
        const a = v(
          t + blend * (T1 - t),
          y + blend * (Y - y),
          z + blend * (Z - z),
          id,
          j / (rows.length - 1),
          blend,
        );
        if (i && j) quad(a - 5, a - 4, a, a - 1);
      }
    }
    return start;
  }
  const pivot = contour.at(-1)[0],
    height = swift ? 0.153 : tang ? 0.133 : carp ? 0.121 : 0.098;
  fin(
    1,
    Array.from({ length: 15 }, (_, j) => {
      const a = j / 7 - 1;
      let end =
        1 -
        (swift
          ? 0.112
          : k === 5
            ? 0.15
            : trout
              ? 0.028
              : tang
                ? 0.051
                : 0.064) *
          (1 - Math.pow(Math.abs(a), 0.8));
      return [
        pivot - 0.022,
        contour.at(-1)[2] * 0.94 * a,
        0,
        end,
        height * a * (a > 0 ? 1 : 0.94),
        0.005 * Math.sin(a * 6),
      ];
    }),
  );
  fin(
    2,
    carp
      ? [
          [0.29, 0.116, 0, 0.319, 0.146, 0],
          [0.326, 0.115, 0, 0.369, 0.197, 0.001],
          [0.45, 0.101, 0, 0.476, 0.151, 0.002],
          [0.59, 0.074, 0, 0.62, 0.121, 0.005],
          [0.66, 0.055, 0, 0.728, 0.078, 0.008],
        ]
      : tang
        ? [
            [0.145, 0.151, 0, 0.182, 0.194, 0],
            [0.198, 0.161, 0, 0.265, 0.267, 0],
            [0.355, 0.19, 0, 0.424, 0.289, 0],
            [0.575, 0.134, 0, 0.64, 0.222, 0.005],
            [0.695, 0.071, 0, 0.772, 0.103, 0.005],
          ]
        : [
            [0.33, 0.062, 0, 0.345, 0.083, 0],
            [0.392, 0.068, 0, 0.428, 0.14, 0.001],
            [0.463, 0.069, 0, 0.48, 0.126, 0.002],
            [0.51, 0.052, 0, 0.575, 0.085, 0.003],
          ],
  );
  fin(
    2,
    tang
      ? [
          [0.32, -0.17, 0, 0.403, -0.263, 0],
          [0.52, -0.168, 0, 0.61, -0.238, 0.002],
          [0.69, -0.074, 0, 0.75, -0.126, 0.005],
        ]
      : [
          [0.586, -0.049, 0, 0.629, -0.086, 0],
          [0.636, -0.044, 0, 0.7, -0.105, 0],
          [0.684, -0.029, 0, 0.724, -0.068, 0.003],
        ],
  );
  if (trout)
    fin(2, [
      [0.673, 0.034, 0, 0.698, 0.05, 0],
      [0.708, 0.025, 0, 0.729, 0.071, 0.003],
      [0.739, 0.025, 0, 0.765, 0.055, 0],
    ]);
  if (swift)
    for (let i = 0; i < 5; i++) {
      const t = 0.609 + 0.04 * i,
        h = 0.046 - 0.009 * i;
      for (const sign of [-1, 1])
        tri.push(
          v(t, sign * h * 0.8, 0, 2),
          v(t + 0.021, (h + 0.026) * sign, 0.001, 2),
          v(t + 0.038, sign * h * 0.7, 0, 2),
        );
    }
  const eye = carp
    ? [0.092, 0.032, 0.062]
    : tang
      ? [0.146, 0.092, 0.05]
      : [0.088, 0.016, 0.034];
  for (const sign of [-1, 1]) {
    const w = carp ? 0.088 : tang ? 0.068 : 0.057;
    const spread = carp ? 0.212 : tang ? 0.154 : 0.132;
    const y = carp ? -0.031 : tang ? 0.006 : -0.026;
    fin(3, [
      [0.192, y + 0.017, sign * w * 0.86, 0.226, y + 0.005, sign * w],
      [
        0.204,
        y + 0.003,
        sign * w * 0.89,
        0.263,
        y - 0.008,
        sign * (spread * 0.86),
      ],
      [0.224, y - 0.003, sign * w * 0.74, 0.303, y - 0.022, sign * spread],
      [
        0.265,
        y - 0.017,
        sign * w * 0.68,
        0.363,
        y - 0.038,
        sign * (spread * 0.89),
      ],
      [
        0.28,
        y - 0.022,
        sign * w * 0.49,
        0.395,
        y - 0.046,
        sign * (spread * 0.59),
      ],
    ]);
    if (!tang)
      fin(4, [
        [0.411, -0.046, sign * 0.041, 0.44, -0.06, sign * 0.063],
        [
          0.462,
          -0.053,
          sign * 0.055,
          0.549,
          -0.103,
          sign * (carp ? 0.124 : 0.086),
        ],
        [0.49, -0.05, sign * 0.032, 0.579, -0.096, sign * 0.058],
      ]);
    // Iris and pupil, both modelled, so the far eye disappears at a shallow angle.
    const [base, y0, z0] = eye;
    const scale = carp ? 0.015 : tang ? 0.022 : 0.014;
    const start = points.length / 3;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 9; i++) {
        const a = (2 * Math.PI * i) / 9;
        const r = [1.29, 1, 0.62, 0.04][j] * scale;
        const id = v(
          base + r * Math.cos(a),
          y0 + r * Math.sin(a),
          sign * (z0 + scale * [0, 0.7, 0.98, 1.12][j]),
          5,
          1.29 - r / scale,
          j / 3,
        );
        if (j) {
          const b = i === 8 ? id - 8 : id + 1;
          quad(id - 9, b - 9, b, id);
        }
      }
    for (let i = 1; i < 8; i++)
      tri.push(start + 27, start + 27 + i, start + 28 + i);
    if (carp) {
      fin(4, [
        [0.008, -0.011, sign * 0.027, 0.049, -0.042, sign * 0.065],
        [0.013, -0.012, sign * 0.03, 0.049, -0.044, sign * 0.066],
      ]);
    }
  }
  const g = new T.InstancedBufferGeometry();
  g.setIndex(tri);
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("mark", new T.Float32BufferAttribute(part, 3));
  g.computeVertexNormals();
  return g;
}
