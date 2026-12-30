// The front and rear counters share the same family of bottles. Each
// paper label follows a short arc of the bottle rather than floating
// in front of it. The shichimi seal and soy mark are drawn locally.
import { MAT } from "../buildings/joinery.mjs";
import { turned } from "../buildings/turned.mjs";
import { cord, oval } from "../buildings/little-forms.mjs";
import { donburi, allium } from "./donburi.mjs";
import { demitasse } from "./kissaten.mjs";
import { choose } from "./shop-props.mjs";
const { steel, metal, porcelain, wood, glaze, lining, dial } = MAT;
const black = 0x251919,
  grey = 0x999590,
  brass = 0xb68940,
  ivory = 0xffefcf,
  red = 0xb42114;

function seal(g, x, y, z, r, h, id) {
  let last;
  const N = 11;
  for (let j = 0; j <= N; j++) {
    const a = (j / N - 0.5) * 1.6 - 0.13;
    const p = [x + r * Math.sin(a), y, z + r * Math.cos(a)];
    const q = [p[0], y + h, p[2]];
    if (j)
      g.face(last[0], p, q, last[1], dial, 0xf5dfcc, {
        id,
        u: (j - 1) / N,
        v: 0,
        width: 1 / N,
        height: 1,
      });
    last = [p, q];
  }
}
function bottle(g, x, y, z, r, H, c, tag = 0) {
  turned(
    g,
    x,
    y,
    z,
    [
      [0, r - 0.004],
      [0.006, r, black],
      [H - 0.021, r],
      [H - 0.008, r * 0.86],
      [H, r * 0.46],
      [H + 0.022, r * 0.44],
      [H + 0.026, r * 0.55, black],
      [H + 0.048, r * 0.56, tag === 15 ? red : 0x493729],
      [H + 0.051, r * 0.45, black],
    ],
    glaze,
    c,
    16,
  );
  if (tag === 15)
    g.rod(
      [x, y + H + 0.041, z],
      [x + 0.038, y + H + 0.044, z + 0.006],
      0.011,
      glaze,
      red,
      6,
      0.86,
    );
  if (tag) seal(g, x, y + 0.019, z, r + 0.001, 0.61 * H, tag);
  else
    turned(
      g,
      x,
      y + 0.027,
      z,
      [
        [0, r + 0.001],
        [H * 0.36, r + 0.001],
      ],
      lining,
      0xd7b583,
      16,
      true,
    );
}
function chopsticks(g, x, y, z, coffee) {
  const r = 0.043;
  turned(
    g,
    x,
    y,
    z,
    [
      [0, 0.039],
      [0.009, 0.042, black],
      [0.115, r],
      [0.119, r + 0.002, brass],
      [0.124, r],
      [0.124, r - 0.006, brass],
      [0.089, r - 0.007, 0x231913],
    ],
    glaze,
    0x834326,
    12,
  );
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i,
      b = 0.008 * Math.sqrt(i);
    const v = b * Math.cos(a),
      u = b * Math.sin(a);
    const H = y + (coffee ? 0.183 : 0.231) + g.random() * 0.022;
    const end = [x + v * 1.52, H, z + u * 1.52];
    g.rod(
      [x + v * 0.93, y + 0.087, z + u * 0.93],
      end,
      coffee ? 0.004 : 0.006,
      coffee ? steel : wood,
      i % 3 === 0 ? 0xc68a4d : 0xf9d797,
      5,
      1.22,
    );
    if (coffee && i % 2 === 0)
      oval(
        g,
        end[0],
        H,
        end[2],
        0.009,
        0.015,
        0.003,
        steel,
        grey,
        6,
        3,
        a,
        0.17,
      );
  }
}
export function condiments(g, x, y, z, coffee) {
  g.isolated(11, () => {
    const p = x - 0.123,
      q = x + 0.114;
    for (const a of [p, q]) g.pad(a, y, z, 0.107, 0.116, 0.83);
    chopsticks(g, p, y, z, coffee);
    if (coffee) {
      turned(
        g,
        q,
        y,
        z,
        [
          [0, 0.037],
          [0.012, 0.045],
          [0.104, 0.043],
          [0.112, 0.045, grey],
          [0.128, 0.027, brass],
          [0.134, 0.006, grey],
        ],
        steel,
        brass,
      );
      g.rod(
        [q, y + 0.131, z],
        [q + 0.009, y + 0.169, z],
        0.011,
        steel,
        grey,
        7,
      );
    } else {
      turned(
        g,
        q,
        y,
        z,
        [
          [0, 0.029],
          [0.008, 0.036],
          [0.061, 0.041],
          [0.096, 0.028],
          [0.111, 0.022],
          [0.119, 0.022, black],
          [0.122, 0.027, red],
          [0.146, 0.024, red],
        ],
        glaze,
        0x3e1a15,
        12,
      );
      g.rod(
        [q, y + 0.138, z],
        [q + 0.037, y + 0.144, z],
        0.014,
        glaze,
        red,
        6,
        0.68,
      );
      seal(g, q, y + 0.024, z, 0.041, 0.046, 15);
    }
  });
}
export function sauces(g, t, { pitch, width, n }) {
  const centre = Math.max(1, Math.floor(n / 3)) * pitch - width * 0.5;
  g.isolated(12, () => {
    for (let j = 0; j < 3; j++) {
      const x = centre + (j - 1) * 0.095;
      const c =
        t === 2
          ? [0x63380e, 0x9b483b, 0x321f13]
          : [0x972d12, 0x963c19, 0x291e1a];
      bottle(
        g,
        x,
        1.0075,
        -1.166,
        0.037,
        0.143 + (j % 2) * 0.028,
        c[j],
        t === 2 ? 0 : [23, 0, 15][j],
      );
      g.pad(x, 1.0075, -1.166, 0.102, 0.107, 0.82);
    }
  });
}
export function pitcher(g, a, coffee) {
  g.isolated(11, () => {
    const y = 0.2325;
    turned(
      g,
      a,
      y,
      0,
      [
        [0, 0.067],
        [0.009, 0.071, black],
        [0.025, 0.072],
        [0.191, 0.08],
        [0.211, 0.076],
        [0.226, 0.075],
        [0.228, 0.081, grey],
        [0.235, 0.08, grey],
        [0.249, 0.055, grey],
        [0.254, 0.012, grey],
      ],
      coffee ? steel : glaze,
      coffee ? grey : 0x452224,
      16,
    );
    cord(
      g,
      [
        [a - 0.067, y + 0.196, 0],
        [a - 0.098, y + 0.196, 0],
        [a - 0.114, y + 0.19, 0],
        [a - 0.119, y + 0.178, 0],
        [a - 0.119, y + 0.052, 0],
        [a - 0.111, y + 0.039, 0],
        [a - 0.094, y + 0.035, 0],
        [a - 0.068, y + 0.035, 0],
      ],
      0.01,
      steel,
      grey,
      6,
    );
    for (let j = 0; j < 3; j++) {
      const x = a - 0.258 - j * 0.091;
      if (j === 0 && !coffee) {
        bottle(g, x, y, 0, 0.033, 0.1, 0x843511, 23);
        continue;
      }
      const h = 0.077 + (j % 2) * 0.029;
      turned(
        g,
        x,
        y,
        0,
        [
          [0, 0.033],
          [0.006, 0.034],
          [h, 0.034],
          [h + 0.005, 0.035, black],
          [h + 0.023, 0.035, brass],
          [h + 0.026, 0.03, grey],
        ],
        glaze,
        [0x41241a, 0xc69540, 0x643a13][j],
        10,
      );
      for (let i = -1; i <= 1; i++)
        g.rod(
          [x + i * 0.009, y + h + 0.025, 0],
          [x + i * 0.009, y + h + 0.0265, 0],
          0.004,
          metal,
          black,
          4,
        );
    }
  });
}
export function barShelf(g, x, y, z, cap, coffee) {
  g.isolated(4, () =>
    bottle(
      g,
      x,
      y,
      z,
      0.051,
      cap,
      coffee ? 0x462613 : 0x473320,
      coffee ? 0 : 15,
    ),
  );
}

export function pile(g, x, y, z, n, t, k) {
  if (t === 2) {
    for (let j = 0; j < n; j++)
      turned(
        g,
        x,
        y + j * 0.013,
        z,
        [
          [0, 0.053],
          [0.006, 0.054],
          [0.017, 0.082],
          [0.02, 0.083],
          [0.023, 0.081, j === n - 1 ? brass : ivory],
        ],
        porcelain,
        ivory,
        10,
        j !== n - 1,
      );
    if (k % 2 === 0)
      demitasse(g, x, y + 0.023 + (n - 1) * 0.013, z, brass, false, true);
  } else if (t === 0) {
    for (let j = 0; j < n; j++)
      turned(
        g,
        x,
        y + j * 0.024,
        z,
        [
          [0, 0.047],
          [0.004, 0.048],
          [0.016, 0.073],
          [0.031, 0.089],
          [0.034, 0.09, 0xdcbf89],
          [0.032, 0.084],
        ],
        porcelain,
        k % 2 ? 0x354849 : 0x536279,
        12,
        j !== n - 1,
      );
  } else {
    for (let j = 0; j < n; j++)
      donburi(
        g,
        x,
        y + j * 0.043,
        z,
        j === 0 || k % 3 === 2 ? 0x8e251f : ivory,
        k % 3 === 2 ? 0xf9dfaa : k % 2 ? 0x283654 : red,
        false,
        j === n - 1,
      );
  }
}

export function cupboard(g, x, y, z, t) {
  g.isolated(3, () => {
    const tint = choose(g, [0x7d4921, 0x411910, 0x17342a, 0x812d18, 0x1d1b14]);
    bottle(
      g,
      x,
      y,
      z,
      0.062,
      g.random() * 0.079 + 0.158,
      tint,
      t === 2 ? 0 : 15,
    );
  });
}

export function shelves(g, h, k, t, z, p) {
  const n = Math.min(5, Math.floor(((h.w - 0.47) * 0.43) / 0.31));
  const end = h.w * 0.5 - 0.459;
  const endLeft = end - 0.277 * (n - 1) - 0.143;
  const w = Math.min(0.459, endLeft - (p + 0.788)),
    x = endLeft - 0.5 * w;
  // Leave the preparation board to the left of the first stack and
  // independent of the above shelf, including the narrow four-metre bay.
  g.isolated(6, () => {
    const a = z + 0.426;
    g.box(x, 0.93, a, w, 0.064, 0.243, wood, 0xb87b49);
    if (t === 2) {
      for (let j = 0; j < 2; j++) {
        const X = x + (2 * j - 1) * 0.097;
        turned(
          g,
          X,
          0.962,
          a,
          [
            [0, 0.061],
            [0.007, 0.067],
            [0.096, 0.066],
            [0.122, 0.073],
            [0.128, 0.071, brass],
            [0.146, 0.068, black],
          ],
          MAT.beans,
          j ? 0x572915 : 0x8e4019,
          12,
        );
      }
    } else {
      // Recessed ingredient tray. The white bases and cut green ends
      // run along the grain of the stems.
      for (let j = 0; j < 2; j++) {
        const fx = x - 0.109 + j * 0.208;
        g.box(fx, 0.972, a, 0.194, 0.024, 0.192, wood, 0x7c4921);
        for (const s of [-1, 1]) {
          g.box(fx + s * 0.093, 0.993, a, 0.011, 0.036, 0.184, wood, 0xc28b51);
          g.box(fx, 0.993, a + s * 0.092, 0.19, 0.036, 0.011, wood, 0xb4793d);
        }
        if (!j) {
          for (let i = 0; i < 7; i++) {
            const l = fx + (i - 3) * 0.022;
            g.rod(
              [l, 0.993, a - 0.073],
              [l, 0.993, a + 0.027],
              0.018,
              MAT.topping,
              i % 2 ? 0x587a2a : 0x80942b,
              6,
            );
            g.rod(
              [l, 0.993, a + 0.027],
              [l, 0.993, a + 0.072],
              0.018,
              MAT.topping,
              0xd1d97d,
              6,
            );
          }
        } else {
          for (let i = -1; i <= 1; i++) {
            oval(
              g,
              fx + i * 0.043,
              0.996,
              a,
              0.039,
              0.022,
              0.078,
              MAT.topping,
              i % 2 ? 0x7d9d35 : 0x445923,
            );
            allium(g, fx + i * 0.043, 1.015, a, 6);
          }
        }
      }
    }
  });
  const lo = p + 0.775,
    hi = 0.1845 * h.w - 0.018,
    span = Math.min(0.706, hi - lo);
  const c = (lo + hi) * 0.5;
  g.box(c, 1.263, z + 0.111, span, 0.053, 0.359, wood, k.oak);
  for (let j = 0; j < 4; j++) {
    const u = c + (0.25 * (j + 0.5) - 0.5) * span,
      H = 0.113 + 0.074 * g.random();
    const shade = choose(g, [0x603322, 0x985e1d, 0x586127, 0x7a351c]);
    g.isolated(3, () => {
      turned(
        g,
        u,
        1.2895,
        z + 0.105,
        [
          [0, 0.054],
          [0.009, 0.056],
          [H - 0.024, 0.059],
          [H, 0.054],
          [H + 0.006, 0.061, brass],
          [H + 0.021, 0.06, 0x584236],
        ],
        t === 2 ? MAT.beans : glaze,
        t === 2 ? 0x472012 : shade,
        12,
      );
      if (t !== 2)
        turned(
          g,
          u,
          1.309,
          z + 0.105,
          [
            [0, 0.06],
            [0.036, 0.06],
          ],
          lining,
          0xe8c98c,
          12,
          true,
        );
    });
  }
  for (let j = 0; j < n; j++) {
    const layers = 3 + (j % 3);
    const dx = end - 0.277 * j;
    // Keep the edge clear of the vertical cabinets even on a corner.
    const z0 = z + 0.415;
    g.isolated(layers * 2, () => {
      pile(g, dx, 0.898, z0, layers, t, j);
      g.pad(dx, 0.898, z0, 0.133, 0.133, 0.73);
    });
  }
}
