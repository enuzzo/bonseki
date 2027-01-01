// The pot, rim, lid and handles are all dimensioned from the diameter.
// A strainer's wire grid follows the curvature of its body.
import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
import { cord, disk } from "../buildings/little-forms.mjs";
const { steel, metal, mesh, wood, stock } = MAT;
const dark = 0x291e1a,
  steelGrey = 0x918e8c,
  silver = 0xdedbd2;

function strainer(g, x, y, z, basket) {
  const N = 14,
    r = basket ? 0.061 : 0.079;
  const dx = basket ? 0.005 : 0,
    dy = basket ? 0 : 0.066;
  const top = 1.871;
  cord(
    g,
    [
      [x, top - 0.036, 0.197],
      [x, top, 0.212],
      [x, top + 0.004, 0.244],
      [x, top - 0.007, 0.263],
      [x, top - 0.055, 0.262],
      [x + dx, y + dy, basket ? z + r : z],
    ],
    0.006,
    steel,
    silver,
    5,
  );
  const t = (top - y - dy - 0.055) * 0.78;
  g.rod(
    [x, top - 0.054, 0.262],
    [
      x + dx * 0.78,
      top - 0.054 - t,
      0.262 + 0.78 * ((basket ? z + r : z) - 0.262),
    ],
    0.018,
    wood,
    0xd78e37,
    7,
    0.81,
  );
  if (basket) {
    const Y = y - 0.143;
    const s = (2 * Math.PI * r) / N;
    let a, b;
    for (let i = 0; i <= N; i++) {
      const c = Math.cos((2 * Math.PI * i) / N),
        d = -Math.sin((2 * Math.PI * i) / N);
      const u = [x + c * (r - 0.006), Y, z + d * (r - 0.006)],
        v = [x + c * r, y, z + d * r];
      if (i) {
        const opts = { id: 0.44, u: (i - 1) * s, width: s, height: y - Y };
        g.face(a, u, v, b, mesh, 0x95948c, opts);
        g.face(u, a, b, v, mesh, 0x716969, opts);
      }
      a = u;
      b = v;
    }
    for (const [h, R] of [
      [Y, r - 0.006],
      [Y + 0.07, r - 0.003],
      [y, r],
    ]) {
      turned(
        g,
        x,
        h,
        z,
        [
          [-0.004, R - 0.002],
          [-0.003, R + 0.004],
          [0.003, R + 0.004],
          [0.004, R - 0.004],
          [-0.004, R - 0.002],
        ],
        steel,
        silver,
        12,
        true,
      );
    }
    disk(g, x, Y, z, r - 0.004, steel, steelGrey, 12);
  } else {
    let last;
    for (let i = 0; i <= N; i++) {
      const u = r * Math.cos((i * 2 * Math.PI) / N),
        v = r * Math.sin((i * 2 * Math.PI) / N);
      const p = [x + u, y + v, z + 0.15 * v];
      if (last) {
        const o = [x, y, z - 0.022];
        const uv = ([a, b]) => [a - x + r, b - y + r];
        g.face(last, p, o, null, mesh, 0xab9e81, {
          id: 0.11,
          mapAt: [uv(last), uv(p), uv(o)],
        });
        g.rod(last, p, 0.007, steel, silver, 5);
      }
      last = p;
    }
  }
}

export function ladles(g, variant) {
  g.isolated(19, () => {
    for (let j = -2; j <= 2; j++) {
      const y =
        (j === 0 ? 1.666 : 1.559) + (((j + 2) * 7 + variant) % 3) * 0.035;
      strainer(g, j * 0.261 + 0.017, y, 0.156, j % 2 === 0);
    }
  });
}
// A cook at work holds the ladle that otherwise waits in the broth.
export function stockpots(g, busy = false) {
  g.isolated(27, () => {
    for (let j = -1; j < 2; j++) {
      const x = j * 0.464,
        z = 0.324,
        open = j === 0;
      const r = open ? 0.1955 : 0.1425,
        h = open ? 0.42 : 0.253;
      const y = 1.054 + h;
      turned(
        g,
        x,
        1.029,
        z,
        [
          [0, r - 0.014],
          [0.025, r - 0.014],
        ],
        metal,
        0x332a27,
        12,
      );
      const p = [
        [0, r - 0.014],
        [0.011, r - 0.006, 0x5d4939],
        [0.021, r - 0.001, silver],
        [0.034, r - 0.001],
        [0.037, r, 0x543b24],
        [h - 0.011, r],
        [h, r + 0.002, steelGrey],
        [h + 0.004, r + 0.01, silver],
        [h + 0.012, r + 0.009, silver],
        [h + 0.017, r - 0.002, silver],
        [h + 0.013, r - 0.004, silver],
      ];
      if (open) p.push([h - 0.063, r - 0.005, 0x696965]);
      turned(g, x, 1.054, z, p, steel, j < 0 ? 0xc1a080 : 0x9c9b9a, 20, true);
      for (const s of [-1, 1]) {
        const k = x + s * r;
        const points = [
          [k - 0.019 * s, y - 0.072, z - 0.045],
          [k + 0.019 * s, y - 0.045, z - 0.045],
          [k + 0.054 * s, y - 0.041, z - 0.042],
          [k + 0.061 * s, y - 0.041, z - 0.032],
          [k + 0.061 * s, y - 0.041, z + 0.032],
          [k + 0.054 * s, y - 0.041, z + 0.042],
          [k + 0.019 * s, y - 0.045, z + 0.045],
          [k - 0.019 * s, y - 0.072, z + 0.045],
        ];
        cord(g, points, 0.007, steel, silver, 6);
        for (const u of [-0.045, 0.045])
          g.rod(
            [k - 0.015 * s, y - 0.063, z + u],
            [k + 0.002 * s, y - 0.063, z + u],
            0.027,
            steel,
            steelGrey,
            8,
          );
      }
      if (open) {
        disk(g, x, y - 0.027, z, r - 0.0035, stock, 0xd28929, 20);
        // The wooden shaft crosses the lip on the serving side. Keep its
        // lower end immersed, even from a low oblique angle.
        if (!busy)
          g.rod(
            [x + 0.076, y - 0.113, z + 0.062],
            [x + 0.214, y + 0.147, z + 0.165],
            0.016,
            wood,
            0x9b4824,
            7,
            1.31,
          );
        // The broth never stops: its steam climbs past the lanterns to the eaves.
        g.smoke(x, y - 0.025, z, "broth");
      } else {
        turned(
          g,
          x,
          y + 0.012,
          z,
          [
            [0, r - 0.007],
            [0.013, r - 0.002, silver],
            [0.022, r - 0.007],
            [0.056, r - 0.041],
            [0.064, r - 0.057],
            [0.068, 0.033],
          ],
          steel,
          0xb7b9b8,
          16,
        );
        turned(
          g,
          x,
          y + 0.079,
          z,
          [
            [0, 0.034],
            [0.009, 0.035],
            [0.015, 0.023],
            [0.029, 0.026],
            [0.041, 0.033],
            [0.05, 0.032],
            [0.055, 0.025],
          ],
          MAT.glaze,
          dark,
          10,
        );
      }
    }
  });
}
