// The menu is laid out in the coordinate system of the bowl. Liquid is
// recessed. Nori, egg, pork, onion and the exposed loops break the surface.
import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
import { disk, cord } from "../buildings/little-forms.mjs";
const { sin, cos, PI } = Math;
const TAU = 2 * PI;
const bone = 0xfff0d7,
  red = 0xb42215;
const { porcelain, topping, ceramicTrim } = MAT;

export function donburi(
  g,
  x,
  y,
  z,
  body = bone,
  lip = red,
  full = false,
  show = true,
) {
  // The axis of the bowl passes through its foot. When stacked only
  // the top bowl needs the inner wall.
  const profile = [
    [0, 0.047, 0x56372b],
    [0.009, 0.049, full ? 0x31201d : 0x9b7052],
    [0.015, 0.05],
    [0.031, 0.072],
    [0.051, 0.088],
    [0.077, 0.101],
    [0.09, 0.106],
    [0.1, 0.109, lip],
    [0.103, 0.11, lip],
    [0.106, 0.108, bone],
  ];
  if (show)
    profile.push(
      [0.106, 0.104, bone],
      [0.102, 0.102, bone],
      [0.089, 0.097, bone, ceramicTrim],
      [0.08, 0.094, bone],
    );
  if (!full && show)
    profile.push(
      [0.052, 0.08, bone],
      [0.029, 0.056, 0xe5c098],
      [0.024, 0.039, 0xddb488],
    );
  turned(
    g,
    x,
    y,
    z,
    profile,
    porcelain,
    body,
    full ? 36 : show ? 15 : 11,
    !show || full,
  );
}
function seaweed(g, x, y, z, a) {
  g.at(x, y, z, a, () => {
    let last = [];
    const w = 7,
      h = 5;
    for (let j = 0; j <= h; j++) {
      const v = j / h,
        row = [];
      for (let i = 0; i <= w; i++) {
        const u = i / w;
        const flare =
          sin(u * 18 + v * 1.6) * 0.0032 + sin(v * 9 + u * 24) * 0.0015;
        row.push([
          0.061 * (u - 0.5) + 0.004 * v,
          0.079 * v + 0.006 * (u - 0.5) + 0.0023 * g.random(),
          -0.013 * v + flare + 0.008 * (u - 0.5) ** 2,
        ]);
      }
      if (j)
        for (let k = 0; k < w; k++) {
          const f = [last[k], last[k + 1], row[k + 1], row[k]];
          const opt = {
            u: k / w,
            v: (j - 1) / h,
            width: 1 / w,
            height: 1 / h,
            id: 0.28,
          };
          g.face(...f, MAT.nori, 0x41491b, opt);
          g.face(...f.reverse(), MAT.nori, 0x2a3616, opt);
        }
      last = row;
    }
  });
}
export function allium(g, x, y, z, N = 10) {
  for (let i = 0; i < N; i++) {
    const a = i * 2.39,
      b = 0.00525 * Math.sqrt(i),
      R = 0.0049 + g.random() * 0.002;
    const x0 = x + cos(a) * b,
      z0 = z + sin(a) * b,
      H = y + 0.003 + 0.009 * (1 - i / N);
    const ink = i % 3 === 0 ? 0x59801c : 0x8db134;
    let prev;
    const c = 0.33 * sin(i * 7),
      s = 0.45 * cos(i * 4);
    for (let j = 0; j <= 7; j++) {
      const alpha = (TAU * j) / 7;
      const U = R * cos(alpha),
        V = -R * sin(alpha),
        Y = H + c * U + s * V;
      const row = [
        [x0 + U, Y - 0.005, z0 + V],
        [x0 + U, Y, z0 + V],
        [x0 + 0.59 * U, Y + 0.0005, z0 + 0.59 * V],
        [x0 + 0.59 * U, Y - 0.005, z0 + 0.59 * V],
      ];
      if (j) {
        for (let k = 0; k < 3; k++)
          g.face(
            prev[k],
            row[k],
            row[k + 1],
            prev[k + 1],
            topping,
            [ink, 0xc9dc6b, 0x537721][k],
          );
      }
      prev = row;
    }
  }
}
function pork(g, x, y, z, a) {
  g.at(x, y, z, a, () => {
    // Concentric seams of fat with a moving centre. The edge dips
    // through the stock at the back of each slice.
    const N = 14,
      profile = [
        [1, 0.0, 0x6a200e],
        [0.94, 0.003, 0x983415],
        [0.83, 0.004, 0xdc8b5a],
        [0.77, 0.0046, 0xf3be8c],
        [0.52, 0.005, 0xb96846],
        [0.43, 0.0051, 0xf2bc8e],
        [0.24, 0.0054, 0xc06c48],
        [0.05, 0.0056, 0xd99069],
      ];
    let prev;
    for (let [r, dy, col] of profile) {
      const row = [];
      for (let k = 0; k < N; k++) {
        const t = (k * TAU) / N,
          rr = r * (1 + sin(t * 3) * 0.035 + cos(5 * t) * 0.023);
        const u = rr * 0.031 * cos(t),
          v = -rr * 0.024 * sin(t);
        row.push([
          u + 0.003 * (1 - r),
          dy + v * 0.11 + (r === 1 ? -0.012 : 0),
          v,
        ]);
      }
      if (prev)
        for (let k = 0; k < N; k++) {
          const next = (k + 1) % N;
          g.face(prev[k], prev[next], row[next], row[k], topping, col);
        }
      prev = row;
    }
    for (let k = 2; k < N; k++)
      g.face(prev[0], prev[k - 1], prev[k], null, topping, 0xf2bc8e);
  });
}
function egg(g, x, y, z, a) {
  g.at(x, y, z, a, () => {
    // A narrow seam between the set white and a convex, soft yolk.
    const N = 22;
    const rings = [
      [0.27, -0.015, 0x925629],
      [0.86, -0.003, 0xa55726],
      [1, 0.008, 0xb8764a],
      [0.981, 0.011, 0xffd39b],
      [0.94, 0.0114, bone],
      [0.6, 0.0115, 0xffedc9],
      [0.55, 0.012, 0xffa90c],
      [0.47, 0.0146, 0xff8300],
      [0.32, 0.0175, 0xfd6100],
      [0.16, 0.0186, 0xff6600],
    ];
    let prev;
    for (const [r, dy, col] of rings) {
      const row = [];
      for (let k = 0; k < N; k++) {
        const t = (k * TAU) / N;
        let v = -r * 0.022 * sin(t);
        const u =
          (0.029 - 0.003 * (r < 0.6)) * r * cos(t) * (1 + 0.05 * cos(t)) +
          0.003 * (r < 0.6);
        row.push([u, dy - 0.22 * v + 0.12 * u, v]);
      }
      if (prev)
        for (let k = 0; k < N; k++) {
          const next = (k + 1) % N;
          if (r >= 0.58)
            g.face(prev[k], prev[next], row[next], row[k], topping, col);
          else {
            const corners = [prev[k], prev[next], row[next], row[k]];
            const normals = corners.map(([u, , v]) => {
              const dx = (u - 0.003) * 49 - 0.12,
                dz = v * 64 + 0.22;
              const f = 1 / Math.hypot(dx, 1, dz);
              return [dx * f, f, dz * f];
            });
            g.face(...corners, MAT.sauce, col, { normals });
          }
        }
      prev = row;
    }
    for (let k = 2; k < N; k++)
      g.face(prev[0], prev[k - 1], prev[k], null, MAT.sauce, 0xff6600);
  });
}
// A bowl with its broth and nothing else: the rest is in the cook's hands.
export function broth(g, x, y, z, variant) {
  const light = variant % 3 === 1;
  g.at(x, y, z, 0, () => {
    donburi(g, 0, 0, 0, light ? 0x35485d : bone, light ? 0xd29337 : red, true);
    disk(g, 0, 0.086, 0, 0.0975, MAT.broth, 0xffe6c6, 36, +light, variant);
  });
}
export function ramen(g, x, y, z, variant, held = false) {
  const light = variant % 3 === 1;
  g.at(x, y, z, 0, () => {
    donburi(g, 0, 0, 0, light ? 0x35485d : bone, light ? 0xd29337 : red, true);
    disk(
      g,
      0,
      0.086,
      0,
      0.0975,
      MAT.broth,
      0xffe6c6,
      36,
      +light,
      variant * 0.54,
    );
    pork(g, -0.049, 0.087, 0.007, -0.1);
    pork(g, -0.019, 0.09, 0.024, 0.38);
    egg(g, 0.04, 0.087, -0.012, -0.32);
    seaweed(g, -0.035, 0.08, -0.053, 0.18);
    allium(g, -0.003, 0.086, -0.031, 12);
    for (let j = 0; j < 5; j++) {
      const path = [];
      for (let i = 0; i <= 11; i++) {
        const t = i / 11,
          phase = 1.84 * j;
        path.push([
          0.004 + 0.052 * t,
          0.084 +
            sin(t * PI) * (0.004 + 0.002 * sin(17 * t + phase)) +
            0.001 * j,
          0.031 + j * 0.006 + 0.006 * sin(13 * t + phase),
        ]);
      }
      cord(g, path, 0.00133, topping, 0xf9cb72, 4);
    }
    if (!held)
      for (const side of [-1, 1]) {
        g.rod(
          [-0.128, 0.10835, 0.068 + side * 0.005],
          [0.138, 0.1099, 0.049 + side * 0.006],
          0.005,
          MAT.wood,
          0x621907,
          7,
          1.58,
        );
        g.rod(
          [0.12, 0.1098, 0.0505 + side * 0.00595],
          [0.123, 0.10982, 0.0502 + side * 0.00596],
          0.008,
          MAT.metal,
          0xd89a45,
          7,
        );
      }
  });
}
