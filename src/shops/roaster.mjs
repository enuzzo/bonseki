// A narrow charcoal insert inside the gas range. Lengths are those of
// the pieces and bamboo, not multiples of a slot in the kitchen.
import { MAT } from "../buildings/joinery.mjs";
import { oval } from "../buildings/little-forms.mjs";
import { allium } from "./donburi.mjs";
const { wood, metal, steel, porcelain, marinade, filament } = MAT;
const { cos, sin, PI } = Math;

function skewer(g, x, y, z, turn, kind, ready = false) {
  g.at(x, y, z, turn, () => {
    const length = 0.227 + 0.012 * g.random();
    g.rod([0, 0, -0.015], [0, 0, length], 0.0048, wood, 0xe9b265, 5, 1.22);
    const n = kind === 1 ? 4 : 5;
    const gap = 0.148 / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.44) * gap;
      if (!kind && (i === 1 || i === 3)) {
        const r = 0.0092 + 0.003 * g.random();
        g.rod(
          [0, 0, u - 0.014],
          [0, 0.001, u + 0.014],
          r * 2,
          marinade,
          i === 1 ? 0x9ca638 : 0xd9d482,
          7,
          1.14,
        );
        g.rod(
          [0, 0, u + 0.004],
          [0, 0.001, u + 0.006],
          r * 2.35,
          marinade,
          0x68401c,
          7,
        );
        continue;
      }
      const a = kind === 1 ? 0.018 : 0.013 + g.random() * 0.006;
      const base = kind === 1 ? 0xb75c2b : kind === 2 ? 0x9d4822 : 0xe79148;
      const tint = (i + kind) % 3 === 0 ? 0xc27937 : base;
      const h = ready ? 0.013 : 0.011 + 0.005 * g.random();
      const f = (g.random() - 0.5) * 0.8;
      oval(
        g,
        (g.random() - 0.5) * 0.005,
        0,
        u,
        a,
        h,
        gap * 0.56,
        marinade,
        tint,
        ready ? 8 : 6,
        4,
        f,
        kind === 1 ? 0 : f * 0.48,
      );
      if (kind !== 1 && (i % 2 || ready))
        oval(
          g,
          -0.009,
          0.002,
          u + 0.002,
          0.011,
          0.01,
          0.012,
          marinade,
          g.random() < 0.54 ? 0xf9bd72 : 0x7d280b,
          6,
          3,
          -f,
          f,
        );
      if (ready || i % 2 === 0)
        oval(
          g,
          0.001,
          0.012,
          u - 0.004,
          a * 0.77,
          0.002,
          0.0017,
          marinade,
          0x42180a,
          5,
          3,
          -0.13,
          f * 0.33,
        );
    }
  });
}
export function charcoal(g, variant) {
  g.isolated(71, () => {
    g.box(0, 1.049, 0.317, 1.352, 0.04, 0.418, metal, 0x26202a);
    for (const s of [-1, 1]) {
      g.box(0.663 * s, 1.082, 0.317, 0.025, 0.084, 0.423, metal, 0x342d31);
      g.box(0, 1.048, 0.317 + 0.2 * s, 1.316, 0.056, 0.023, steel, 0x59483e);
    }
    for (const centre of [0.216, 0.418]) {
      g.box(0, 1.074, centre, 1.286, 0.011, 0.154, filament, 0xb32c0a);
      for (let i = 0; i < 38; i++) {
        const n = g.random();
        g.box(
          0.0335 * (i - 18.5),
          1.079,
          centre + 0.009 * sin(3 * i),
          0.024 + n * 0.007,
          0.017 + n * 0.011,
          0.156,
          metal,
          n < 0.27 ? 0x78240b : 0x35222a,
        );
      }
      for (let i = 0; i < 7; i++) {
        const y = 1.115;
        g.rod(
          [-0.661, y, centre + (i - 3) * 0.033],
          [0.661, y, centre + (i - 3) * 0.033],
          0.009,
          steel,
          0x7d7061,
          5,
        );
      }
      for (let i = 0; i < 8; i++) {
        g.rod(
          [(i - 3.5) * 0.177, 1.111, centre - 0.1],
          [(i - 3.5) * 0.177, 1.111, centre + 0.1],
          0.008,
          metal,
          0x372d29,
          5,
        );
      }
    }
    for (let row = 0; row < 2; row++)
      for (let q = 0; q < 4; q++) {
        const type = (variant + row + q) % 3;
        for (let i = 0; i < 3 + ((variant + q) % 2); i++) {
          const x = (q - 1.5) * 0.309 + (i - 2) * 0.056 + (row ? 0.017 : -0.01);
          // Handles are kept away from the meat on the next row.
          skewer(
            g,
            x,
            1.132,
            row ? 0.372 : 0.316,
            (row ? 0 : PI) +
              0.061 * (g.random() - 0.5) +
              (q % 2 ? 0.054 : -0.024),
            type,
          );
        }
      }
    for (let i = 0; i < 24; i++) {
      const x = (i - 11.5) * 0.053;
      oval(
        g,
        x,
        1.087,
        0.51,
        0.025,
        0.014,
        0.025,
        i % 3 === 0 ? metal : filament,
        i % 3 === 0 ? 0x36211c : i % 2 ? 0xa82a04 : 0xf16a0f,
        5,
        3,
        i,
      );
    }
    g.vapour(0.16, 1.145, 0.312, 0.571, 0.791);
  });
}

export function yakitori(g, x, y, z, variant) {
  g.pad(x, y, z, 0.218, 0.14, 0.87);
  g.isolated(9, () => {
    g.at(x, y, z, -0.11 + 0.18 * (variant % 2), () => {
      const N = 18,
        edge = variant % 3 ? 0x426860 : 0x354352;
      let prev;
      for (const [w, d, H, c] of [
        [0.101, 0.05, 0, edge],
        [0.102, 0.05, 0.006, edge],
        [0.144, 0.079, 0.019, edge],
        [0.144, 0.079, 0.022, 0xd78e33],
        [0.137, 0.075, 0.022, edge],
        [0.113, 0.06, 0.008, 0xffe6c6],
      ]) {
        const row = [];
        for (let j = 0; j < N; j++) {
          const a = (j * 2 * PI) / N;
          const pow = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.53);
          row.push([w * pow(cos(a)), H, -d * pow(sin(a))]);
        }
        if (prev)
          for (let k = 0; k < N; k++) {
            const l = (k + 1) % N;
            g.face(prev[k], prev[l], row[l], row[k], porcelain, c);
          }
        prev = row;
      }
      for (let j = 2; j < N; j++)
        g.face(prev[0], prev[j - 1], prev[j], null, porcelain, 0xffe6c6);
      for (let j = 0; j < 2; j++) {
        oval(
          g,
          -0.038,
          0.008,
          -0.024 + j * 0.05,
          0.083,
          0.002,
          0.017,
          MAT.sauce,
          0x91290e,
          10,
          3,
        );
        skewer(
          g,
          -0.11,
          0.023,
          -0.026 + j * 0.051,
          1.54 + j * 0.035,
          (variant + j) % 3,
          true,
        );
      }
      allium(g, 0.062, 0.009, -0.001, 8);
      oval(
        g,
        0.086,
        0.02,
        -0.049,
        0.019,
        0.012,
        0.014,
        MAT.topping,
        0xfbd134,
        8,
        4,
        0.32,
        0.2,
      );
    });
  });
}
