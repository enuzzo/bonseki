import { MAT } from "../buildings/joinery.mjs";
import { black, iron, brass, cylinder, panel } from "./shop-props.mjs";

const { sin, cos, PI, min } = Math;
const { metal, signCase, tube, steel, pearl, filament } = MAT;
const satin = 0xcac1ab,
  ivory = 0xffe6be,
  glow = 0xffbe5b;

// The trade figure is a folded case with a spun barrel. Build at full
// width on the front of the metalwork. Its zero plane is the back panel.
function rangefinder(g, x, y, z, u, amber) {
  g.at(x, y, z, 0, () => {
    const depth = 0.182 * u;
    const enamel = amber ? 0x60b5a2 : 0x488b79;
    const part = (x, y, z, w, h, d, m, c) =>
      g.box(x * u, y * u, z * u, w * u, h * u, d * u, m, c);
    const drum = (x, y, d, h, c) =>
      cylinder(g, x * u, y * u, 0.092 * u, d * u, h * u, metal, c, 12);
    // Rolled edges, rounded in plan. Use one alloy per pressed strip.
    function folded(lo, hi, inset, mat, col, lids = false) {
      const shape = [];
      const r = 0.068 + inset;
      for (const [a, b, t] of [
        [1, 1, 0],
        [-1, 1, 1],
        [-1, -1, 2],
        [1, -1, 3],
      ]) {
        for (let i = 0; i < 4; i++) {
          const phase = (t + i / 3) * PI * 0.5;
          shape.push([
            (a * 0.432 + cos(phase) * r) * u,
            depth * 0.5 + (b * 0.023 + sin(phase) * r) * u,
          ]);
        }
      }
      const ring = (i, y) => [shape[i][0], y * u, shape[i][1]];
      const id = g.random();
      for (let i = 0; i < shape.length; i++) {
        const j = (i + 1) % shape.length;
        const a = ring(i, lo),
          b = ring(i, hi),
          c = ring(j, hi),
          d = ring(j, lo);
        g.face(a, b, c, d, mat, col, { id });
        if (lids) {
          g.face(a, d, [0, a[1], depth / 2], null, mat, col, { id });
          g.face(c, b, [0, b[1], depth / 2], null, mat, col, { id });
        }
      }
    }
    folded(-0.332, -0.289, 0.005, steel, satin, true);
    folded(-0.289, 0.139, 0, signCase, enamel);
    folded(0.139, 0.158, 0, tube, glow);
    folded(0.158, 0.328, 0.005, steel, satin, true);
    // Wind key, shutter and film dial have a visible seat from above.
    for (const side of [-1, 1]) {
      const x = side * 0.355;
      drum(x, 0.328, 0.137, 0.018, black);
      drum(x, 0.346, 0.17, 0.047, satin);
      drum(x, 0.393, 0.123, 0.008, iron);
      drum(x, 0.401, 0.081, 0.006, satin);
    }
    drum(-0.207, 0.327, 0.066, 0.028, black);
    drum(-0.207, 0.355, 0.079, 0.014, satin);
    part(0.014, 0.336, 0.092, 0.146, 0.024, 0.165, metal, iron);
    // Separate windows for the viewfinder and its rangefinder.
    for (const s of [-1, 1]) {
      const x = 0.21 + 0.103 * s;
      part(x, 0.242, 0.193, 0.178, 0.124, 0.022, metal, black);
      part(
        x,
        0.242,
        0.207,
        0.142,
        0.088,
        0.008,
        pearl,
        s > 0 ? 0x284c3b : 0x9d5420,
      );
      part(x - 0.043, 0.257, 0.212, 0.012, 0.042, 0.004, filament, ivory);
    }
    const stud = (r, z0, z1, m, c) =>
      g.rod(
        [-0.326 * u, 0.24 * u, z0 * u],
        [-0.326 * u, 0.24 * u, z1 * u],
        r * u,
        m,
        c,
        12,
      );
    stud(0.086, 0.181, 0.201, steel, brass);
    stud(0.068, 0.201, 0.208, filament, 0xe53918);
    // One skin across the concentric flanges. The outer normals of
    // the meniscus turn from the rim to the pole to catch moving light.
    const steps = 24,
      base = -0.061;
    const pt = (i, r, z) => [
      cos((i * 2 * PI) / steps) * r * u,
      (base + sin((i * 2 * PI) / steps) * r) * u,
      z * u,
    ];
    const normal = (i, k) => [
      cos((i * 2 * PI) / steps) * k,
      sin((i * 2 * PI) / steps) * k,
      Math.sqrt(1 - k * k),
    ];
    const glass = amber ? 0x401b0c : 0x101633;
    const rings = [
      [0.255, 0.181],
      [0.255, 0.211, metal, black],
      [0.232, 0.228, steel, satin],
      [0.224, 0.245, metal, iron],
      [0.224, 0.309, metal, black],
      [0.216, 0.326, steel, satin],
      [0.216, 0.349, metal, iron],
      [0.199, 0.362, steel, satin],
      [0.181, 0.362, tube, 0xff932d],
      [0.146, 0.357, metal, black],
      [0.131, 0.332, metal, iron],
      [0.121, 0.332, steel, brass, 0.65],
      [0.075, 0.352, pearl, glass, 0.399],
      [0.012, 0.362, pearl, glass, 0.064],
    ];
    for (let i = 0; i < steps; i++) {
      const j = i + 1;
      for (let a = 1; a < rings.length; a++) {
        const [r0, z0, , , k0] = rings[a - 1],
          [r1, z1, m, c, k1] = rings[a];
        const normals =
          m === pearl
            ? [normal(i, k0), normal(j, k0), normal(j, k1), normal(i, k1)]
            : undefined;
        g.face(
          pt(i, r0, z0),
          pt(j, r0, z0),
          pt(j, r1, z1),
          pt(i, r1, z1),
          m,
          c,
          { id: 0.48, normals },
        );
      }
      g.face(
        pt(i, 0.012, 0.362),
        pt(j, 0.012, 0.362),
        pt(i, 0, 0.362),
        null,
        pearl,
        glass,
        { id: 0.48 },
      );
    }
    for (let i = 0; i < steps; i++) {
      const v = (z) => pt(i, 0.225, z);
      g.rod(v(0.252), v(0.305), 0.015 * u, metal, i % 4 ? iron : satin, 4);
    }
  });
}

export function wallCamera(g, x) {
  // The plaque it replaces consumed one draw, the metalwork two.
  g.isolated(3, () => {
    const y = 3.75;
    for (const side of [-1, 1]) {
      const p = x + side * 0.375;
      g.box(p, y, -0.021, 0.096, 0.76, 0.103, metal, iron);
      for (const v of [-1, 1]) {
        const b = y + v * 0.283;
        g.box(p, b, 0.129, 0.069, 0.056, 0.25, metal, black);
        g.rod(
          [p, b + 0.046 * v, 0.024],
          [p, b + 0.046 * v, 0.041],
          0.036,
          metal,
          brass,
          6,
        );
      }
    }
    g.rod(
      [x - 0.375, y - 0.21, 0],
      [x - 0.262, y - 0.287, 0.24],
      0.021,
      metal,
      black,
      6,
    );
    rangefinder(g, x, y, 0.223, 1.176, false);
  });
}

export function photoBoard(g, y, w, h, badge) {
  // Keep the original frame and both uprights. The name is readable
  // from either side. The solid sign occludes neither mounting point.
  const width = min(w * 0.399, h * 1.55);
  g.isolated(1, () => {
    panel(g, width * 0.5, y, 0, w - width, h, badge, true);
    const x = (width - w) * 0.5;
    rangefinder(g, x, y, -0.075, width, true);
    g.box(x, y, -0.078, width * 0.782, h * 0.587, 0.017, metal, iron);
    g.box(x, y, -0.091, width * 0.66, h * 0.473, 0.016, signCase, 0x23514c);
    g.box(x, y - h * 0.42, 0, width * 0.926, 0.05, 0.074, metal, iron);
  });
}
