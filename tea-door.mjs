import { MAT } from "./joinery.mjs";
import { turned } from "./turned.mjs";

// The verandah floor sits 29.95 cm above the foundation. The ordinary
// stair ends below the foundation, leaving an implausibly tall last
// step here. Account for the 5 cm thick approach stones as well.
export function porchSteps(site) {
  if (site.piles || site.dock || site.treads.length !== 1) return;
  const [x, z, w, d, , low] = site.treads[0];
  if (x !== 0 || low < -0.34 || low > -0.11) return;
  const step = (0.2995 - low - 0.048) / 3;
  const near = low + 0.048 + step;
  site.treads = [
    [x, z, w - 0.058, d, near + step, low],
    [x, z + 0.268, w + 0.021, d, near, low],
  ];
}

// A bent bamboo hoop and compressed paper at each pitch. The actual
// circumference changes with height, including in silhouette and shadow.
export function teaLantern(g, x, y, z, h, c) {
  g.lantern(x, y, z, h);
  g.isolated(8, () => {
    const black = 0x342827;
    const wire = 0x504438;
    const radius = (t) => h * (0.247 + 0.086 * Math.cos(Math.PI * t));
    const hoop = [];
    for (let i = 0; i < 18; i++) {
      const t = i / 18 - 0.5,
        u = t + 1 / 36;
      hoop.push(
        [t * h, radius(t)],
        [u * h - 0.0026, radius(u) + 0.0023],
        [u * h + 0.0022, radius(u) + 0.0023],
      );
    }
    hoop.push([h * 0.5, radius(0.5)]);
    turned(g, x, y, z, hoop, MAT.lamp, c, 16);
    for (const s of [-1, 1]) {
      const edge = y + s * h * 0.5;
      turned(
        g,
        x,
        edge,
        z,
        [
          [-0.023, 0.094],
          [-0.016, 0.111],
          [0.012, 0.112],
          [0.019, 0.098],
        ],
        MAT.metal,
        black,
        16,
      );
      turned(
        g,
        x,
        edge,
        z,
        [
          [-0.003, 0.112],
          [0.002, 0.112],
        ],
        MAT.wood,
        0x80562e,
        16,
      );
    }
    const join = [x, y + 0.5 * h + 0.085, z];
    for (const s of [-1, 1])
      g.rod(
        [x + s * 0.083, y + 0.5 * h + 0.018, z],
        join,
        0.011,
        MAT.metal,
        wire,
        6,
      );
    g.rod(join, [x, y + 0.93 * h, z], 0.017, MAT.metal, black, 6);
  });
}

// Each split cloth hangs from two straps. Brackets connect the pole
// to the lintel. Preserve the random stream of the original house.
export function cottonRail(g, width) {
  g.isolated(1, () => {
    const y = 2.173,
      z = 0.261,
      reach = width * 0.574;
    g.rod([-reach, y, z], [reach, y, z], 0.051, MAT.wood, 0xc59865, 12);
    for (const s of [-1, 1]) {
      const x = s * width * 0.536;
      g.rod(
        [x, 2.24, 0.121],
        [x, 2.181, z + 0.034],
        0.034,
        MAT.metal,
        0x3e3224,
        6,
      );
      for (const dx of [-0.008, 0, 0.008])
        g.rod(
          [x + dx - 0.004, y, z],
          [x + dx + 0.004, y, z],
          0.064,
          MAT.wood,
          0x654127,
          10,
        );
      g.rod(
        [s * reach, y, z],
        [s * (reach + 0.012), y, z],
        0.056,
        MAT.wood,
        0x733e27,
        12,
      );
    }
    for (const j of [-1, 0, 1])
      for (const side of [-1, 1]) {
        const x = width * (j / 3 + 0.108 * side);
        g.rod(
          [x - 0.018, y, z],
          [x + 0.018, y, z],
          0.063,
          MAT.wood,
          0xae7951,
          10,
        );
        g.box(x, y - 0.025, z + 0.018, 0.035, 0.057, 0.015, MAT.wood, 0x915e3c);
      }
  });
}
