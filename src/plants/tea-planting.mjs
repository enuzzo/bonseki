import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
const { cos, sin, PI, pow } = Math;
const earthen = MAT.terracotta;
const angle = PI * (3 - Math.sqrt(5));

function blade(g, base, tip, left, right, col, rise = 0.005) {
  const id = g.random();
  // Loft two narrow, arched lobes around a central vein. Width peaks
  // closer to the stalk. Every leaflet has a tapered, slightly curled tip.
  const point = (t, b, raise) => {
    const vein = base.map(
      (v, i) => v + (tip[i] - v) * t + (i === 1 ? raise : 0),
    );
    return [
      vein,
      ...[left, right].map((pt) =>
        pt.map((v, i) => vein[i] + (v - (base[i] + tip[i]) * 0.5) * b),
      ),
    ];
  };
  const [m, a, b] = point(0.362, 1, rise);
  const [n, c, d] = point(0.689, 0.735, rise * 0.89);
  for (const [u, v, w, q, shade] of [
    [base, m, a, null, 0.85],
    [base, b, m, null, 0.684],
    [m, n, c, a, 1.08],
    [m, b, d, n, 0.91],
    [n, tip, c, null, 1.185],
    [n, d, tip, null, 1.04],
  ]) {
    g.face(u, v, w, q, MAT.pinna, col, { shade, id });
    if (q) g.face(v, u, q, w, MAT.pinna, col, { shade: shade * 0.779, id });
    else g.face(u, w, v, null, MAT.pinna, col, { shade: shade * 0.779, id });
  }
}

function loam(g, s, y, r, d, round) {
  const soil = [
    0x644231, 0x956146, 0x754836, 0x483a31, 0xb3835a, 0x766050, 0x596040,
  ];
  const colors = [0x5c7026, 0x667c2f, 0x777e34];
  const rim = (a, b) => {
    if (!round) return [a * r, b * d];
    const l = Math.sqrt(Math.abs(a)),
      t = b * PI;
    return [l * r * cos(t), l * r * sin(t)];
  };
  // Grit and one or two asymmetric mats of moss sit on the potting mix.
  g.isolated(0, () => {
    for (let i = 0; i < 88; i++) {
      const [x, z] = rim(2 * g.random() - 1, 2 * g.random() - 1);
      const moss =
        !round &&
        (Math.hypot(x - 0.098, z + 0.016) < 0.073 ||
          Math.hypot(x + 0.118, z - 0.071) < 0.047);
      const w = s * (0.009 + 0.016 * g.random()) * (moss ? 1.664 : 1);
      const col = moss ? colors[i % 3] : soil[i % 7];
      const y0 = y * s;
      const top = [x * s, y0 + w * 0.477, z * s];
      const pts = Array.from({ length: 5 }, (_, k) => {
        const t = k * PI * 0.4 + i;
        return [
          x * s + cos(t) * w * 0.823,
          y0 - 0.003,
          z * s + sin(t) * w * 0.66,
        ];
      });
      for (let k = 0; k < 5; k++)
        g.face(top, pts[(k + 1) % 5], pts[k], null, MAT.moss, col, {
          id: k * 0.164,
        });
    }
  });
}

// Cyrtomium. Pinnae alternate on a narrow dark rachis and bend toward
// the tip. Lower fronds reach over the lip and newer ones stand upright.
export function hollyFern(g, s = 1) {
  const clay = g.random() > 0.34 ? 0xbe7143 : 0x995937;
  const soil = 0.211 * s;
  turned(
    g,
    0,
    0,
    0,
    [
      [-0.024, 0.113],
      [0.021, 0.116],
      [0.032, 0.137],
      [0.057, 0.162],
      [0.086, 0.182],
      [0.133, 0.198],
      [0.167, 0.203],
      [0.199, 0.204],
      [0.214, 0.214],
      [0.234, 0.213],
      [0.234, 0.185, 0xba9561],
      [0.211, 0.175, 0x52371f],
      [0.209, 0.156, 0x463621],
    ].map(([h, r, c]) => [h * s, r * s, c]),
    earthen,
    clay,
    26,
  );
  loam(g, s, 0.209, 0.154, 0.154, true);
  const phase = g.random() * 2 * PI;
  for (let j = 0; j < 9; j++) {
    const a = phase + j * angle,
      c = cos(a),
      d = sin(a);
    const reach = s * (0.37 - j * 0.026 + 0.046 * g.random());
    const h = s * (0.266 + 0.035 * j + 0.071 * g.random());
    const droop = s * (0.334 - 0.036 * j);
    const at = (t) => {
      const r = 0.033 * s + reach * pow(t, 1.39);
      return [
        c * r,
        soil - 0.019 * s + h * t + droop * t * (1.9 - 2.05 * t),
        d * r,
      ];
    };
    const n = 9 + (j % 3);
    let previous = at(0);
    for (let i = 1; i <= n; i++) {
      const t = 0.164 + (0.82 * i) / n + 0.021 * sin(a * 7 + i * 1.83);
      const end = at(t);
      g.rod(
        previous,
        end,
        s * 0.0061 * (1.12 - 0.69 * t),
        MAT.wood,
        0x49332b,
        4,
        0.85,
      );
      previous = end;
      for (const dir of [-1, 1]) {
        // A pinna follows the curve of its frond, then bends down. Its
        // width is normal to the local length, even for an upright frond.
        const u = t - 0.054 - 0.024 * dir + 0.013 * sin(4 * i + j);
        const root = at(u);
        const curl = sin(2.42 * i + a + 5 * dir);
        const l =
          s * (0.098 + 0.019 * curl) * (0.435 + 0.676 * sin(PI * pow(u, 1.34)));
        const tip = at(u + 0.105 + 0.033 * curl);
        const hue = [0x3c5a20, 0x557823, 0x6a8928, 0x395d27, 0x7d9940][
          (i + j) % 5
        ];
        tip[0] += dir * d * l + 0.017 * s * c;
        tip[1] -= l * (0.32 + 0.14 * curl);
        tip[2] -= dir * c * l - 0.017 * s * d;
        const dx = tip[0] - root[0],
          dz = tip[2] - root[2];
        const width = (0.18 * l) / Math.max(0.0001, Math.hypot(dx, dz));
        const side = (m) => [
          root[0] + dx * 0.555 + m * dz * width + c * l * 0.132,
          root[1] + (tip[1] - root[1]) * 0.5 + l * (0.026 + 0.059 * m * curl),
          root[2] + dz * 0.555 - m * dx * width + d * l * 0.132,
        ];
        blade(g, root, tip, side(-1), side(1), hue, 0.013 * s);
      }
    }
    const top = at(1.156);
    blade(
      g,
      previous,
      top,
      [
        previous[0] + s * (0.026 * c + 0.014 * d),
        previous[1],
        previous[2] + s * (0.026 * d - 0.014 * c),
      ],
      [
        previous[0] + s * (0.026 * c - 0.014 * d),
        previous[1],
        previous[2] + s * (0.026 * d + 0.014 * c),
      ],
      0x809749,
    );
  }
}

function flower(g, x, y, z, a, r, palette) {
  const c = cos(a),
    d = sin(a);
  // Local plane inclined towards the light. Five lobes flare from the
  // darker throat. Several closed buds remain among the fresh leaves.
  const f = 0.28 + 0.64 * g.random(),
    s = Math.sqrt(1 - f * f);
  const at = (u, v, h) => [
    x + r * (d * u - c * f * v + c * s * h),
    y + r * (s * v + f * h),
    z + r * (-c * u - d * f * v + d * s * h),
  ];
  const open = f > 0.35;
  g.isolated(5, () => {
    if (!open) {
      g.rod(
        at(0, 0, -0.52),
        at(0, 0, 0.027),
        0.328 * r,
        MAT.petal,
        palette[0],
        6,
        1.46,
      );
      g.rod(
        at(0, 0, 0.027),
        at(0, 0, 0.61),
        0.476 * r,
        MAT.petal,
        palette[1],
        6,
        0.175,
      );
      return;
    }
    for (let i = 0; i < 5; i++) {
      const k = i * PI * 0.4 + a;
      const petal = (l, w, h) =>
        at(cos(k) * l + sin(k) * w, sin(k) * l - cos(k) * w, h);
      const id = g.random();
      const wave = 0.052 * sin(a * 24 + i);
      const rows = Array.from({ length: 3 }, (_, j) =>
        Array.from({ length: 5 }, (_, n) => {
          const x = n * 0.5 - 1;
          const bend = Math.sqrt(1 - x * x);
          if (!j) return petal(0.164, 0.126 * x, -0.459 + 0.055 * x);
          if (j === 1)
            return petal(0.526, 0.414 * x, -0.044 + 0.102 * x * x + 0.057 * x);
          return petal(
            0.663 + 0.357 * bend,
            0.452 * x,
            0.127 + 0.234 * x * x + wave + 0.094 * x,
          );
        }),
      );
      for (let j = 0; j < 2; j++)
        for (let n = 0; n < 4; n++) {
          const a = rows[j][n],
            b = rows[j + 1][n],
            c = rows[j + 1][n + 1],
            d = rows[j][n + 1];
          const options = {
            id,
            u: n / 4,
            v: j * 0.5,
            width: 0.25,
            height: 0.5,
            shade: 0.914 + 0.156 * id,
          };
          g.face(a, d, c, b, MAT.petal, palette[1 + (i % 2)], options);
          g.face(d, a, b, c, MAT.petal, palette[1 + (i % 2)], {
            ...options,
            shade: 0.85,
          });
        }
      if (i < 3) {
        const t = petal(0.205, 0, 0.313 + 0.18 * id);
        g.rod(at(0, 0, -0.36), t, 0.022 * r, MAT.petal, 0xffddb5, 4, 0.79);
        g.rod(
          t,
          petal(0.223, 0, 0.38 + 0.18 * id),
          0.055 * r,
          MAT.petal,
          0xfff0cc,
          4,
        );
      }
    }
    g.rod(
      at(0, 0, -0.674),
      at(0, 0, -0.334),
      0.268 * r,
      MAT.petal,
      palette[0],
      6,
    );
  });
}

export function azalea(g, s = 1, ivory = false) {
  const pot = ivory ? 0x595146 : 0x64433a;
  const box = (x, y, z, w, h, d, m, t) =>
    g.box(x * s, y * s, z * s, w * s, h * s, d * s, m, t);
  for (const dir of [-1, 1]) {
    box(dir * 0.18, 0.032, 0, 0.066, 0.094, 0.262, earthen, 0x352922);
    box(dir * 0.25, 0.162, 0, 0.028, 0.067, 0.384, earthen, pot);
    box(0, 0.162, dir * 0.182, 0.487, 0.067, 0.026, earthen, pot);
  }
  box(0, 0.099, 0, 0.491, 0.094, 0.345, earthen, pot);
  box(0, 0.157, 0, 0.47, 0.031, 0.34, MAT.moss, 0x625332);
  loam(g, s, 0.1725, 0.214, 0.147, false);
  g.isolated(0, () => {
    for (let i = 0; i < 8; i++) {
      const a = angle * i;
      g.rod(
        [0, 0.236 * s, 0],
        [0.125 * s * cos(a), 0.161 * s, 0.109 * s * sin(a)],
        0.038 * s,
        MAT.wood,
        0x523e2a,
        6,
        0.25,
      );
    }
  });
  const flowerCols = ivory
    ? [0xf0af92, 0xffeee0, 0xfff9d0]
    : [0xe34c79, 0xffaac5, 0xff91b7];
  const lean = g.random() > 0.5 ? 1 : -1;
  let trunk = [0, 0.154 * s, 0];
  const phase = g.random() * PI;
  for (let i = 0; i < 6; i++) {
    const k = i / 5,
      a = i * angle + phase;
    const stem = [
      lean * 0.045 * s * sin(5 * k),
      s * (0.346 + 0.373 * k),
      s * 0.041 * cos(7 * k),
    ];
    const r = i === 5 ? 0.04 : 0.195 - 0.069 * k;
    const end = [
      stem[0] + r * cos(a) * s,
      stem[1] + s * 0.03,
      stem[2] + 0.78 * r * sin(a) * s,
    ];
    g.rod(trunk, stem, (0.069 - 0.049 * k) * s, MAT.wood, 0x59412c, 6, 0.83);
    g.rod(stem, end, (0.027 - 0.01 * k) * s, MAT.wood, 0x734730, 5, 0.51);
    trunk = stem;
    for (let j = 0; j < 8; j++) {
      const b = j * 0.25 * PI + a;
      const l = s * (0.077 + 0.065 * g.random());
      const pad = [
        end[0] + l * cos(b),
        end[1] + s * (0.027 + 0.041 * g.random()),
        end[2] + l * sin(b),
      ];
      g.rod(end, pad, 0.011 * s, MAT.wood, 0x625130, 4, 0.55);
      const scatter = (k, w, y, t) => [
        pad[0] + s * (cos(t) * k + sin(t) * w),
        pad[1] + y * s,
        pad[2] + s * (sin(t) * k - cos(t) * w),
      ];
      for (let k = 0; k < 6; k++) {
        const t = k * angle + b;
        const tip = scatter(0.069, 0, 0.04 * g.random(), t);
        blade(
          g,
          pad,
          tip,
          scatter(0.038, 0.019, -0.003, t),
          scatter(0.037, -0.014, 0.003, t),
          [0x547227, 0x6a892e, 0x416010, 0x658829, 0x7b9132][(i + j + k) % 5],
        );
      }
      if (g.random() < 0.54 + 0.33 * k)
        flower(
          g,
          pad[0],
          pad[1] + 0.034 * s,
          pad[2],
          b,
          (0.038 + 0.023 * g.random()) * s,
          flowerCols,
        );
    }
  }
}
