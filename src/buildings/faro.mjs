import { MAT } from "./joinery.mjs";
import { dimensionsOf, towerRadii } from "../streets/lot.mjs";
const { sin, cos, PI, max, round, hypot } = Math;
const { stone, plaster, glass, clear, metal, lamp, wood } = MAT;
const iron = 0x303535,
  bronze = 0xab7844;
const circle = (a, y, r) => [sin(a) * r, y, cos(a) * r];

// An open, smooth frustum sector. Omitted arcs are real openings with
// a reveal, rather than a second wall printed on the outside of the shaft.
function band(g, lo, hi, r, s, m, color, start = 0, end = 2 * PI, n = 80) {
  const count = round((n * (end - start)) / (2 * PI));
  const k = (r - s) / (hi - lo),
    d = hypot(1, k);
  const normal = (a) => [sin(a) / d, k / d, cos(a) / d];
  const id = g.random();
  for (let i = 0; i < count; i++) {
    const a = start + (i * (end - start)) / count,
      b = start + ((i + 1) * (end - start)) / count;
    g.face(
      circle(a, lo, r),
      circle(b, lo, r),
      circle(b, hi, s),
      circle(a, hi, s),
      m,
      color,
      { id, u: a * r, v: lo, slope: [normal(a), normal(b)] },
    );
  }
}

function opening(g, y, h, r, s, door, trim) {
  // Adjacent bands must meet on exactly the same polygon, also after
  // a quarter turn to the next stair window.
  const step = PI / 40;
  const half = max(1, round(Math.asin((door ? 0.57 : 0.31) / s) / step)) * step,
    c = cos(half);
  band(g, y, y + h, r, s, plaster, trim.wall, half, 2 * PI - half);
  const q = s * c - 0.12,
    w = 2 * s * sin(half);
  const jamb = r * c - q;
  for (const sign of [-1, 1]) {
    const a = circle(sign * half, y, r),
      b = circle(sign * half, y + h, s);
    const l = [(sign * w) / 2, y, q],
      u = [(sign * w) / 2, y + h, q];
    if (sign > 0) g.face(a, b, u, l, stone, trim.sill);
    else g.face(a, l, u, b, stone, trim.sill);
    g.box(
      sign * (w / 2 - 0.036),
      y + h / 2,
      q + 0.026,
      0.072,
      h,
      0.094,
      metal,
      iron,
    );
  }
  // Inside face of the threshold follows the batter even on squat towers.
  g.box(
    0,
    y + 0.024,
    q + jamb * 0.5,
    w + 0.21,
    0.097,
    jamb + 0.22,
    stone,
    trim.sill,
  );
  g.box(0, y + h - 0.024, q + 0.104, w + 0.18, 0.112, 0.344, stone, trim.sill);
  if (door) {
    g.box(0, y + h * 0.5, q - 0.087, w, h, 0.03, wood, iron);
    for (let i = 0; i < 7; i++)
      g.box(
        w * ((i + 0.5) / 7 - 0.5),
        y + h * 0.5,
        q - 0.028,
        w / 7 - 0.003,
        h,
        0.095,
        wood,
        trim.paint,
      );
    for (const dy of [0.31, h - 0.31])
      g.box(0, y + dy, q + 0.036, w - 0.09, 0.067, 0.028, metal, iron);
    g.box(w * 0.35, y + 0.95, q + 0.077, 0.059, 0.19, 0.09, metal, bronze);
    g.box(0, 0.067, r * c, w + 0.27, 0.14, 0.56, stone, trim.sill);
  } else {
    g.face(
      [-w / 2, y, q],
      [w / 2, y, q],
      [w / 2, y + h, q],
      [-w / 2, y + h, q],
      glass,
      0xa9c5c6,
    );
    g.box(0, y + h * 0.5, q + 0.027, 0.033, h, 0.058, metal, iron);
    g.box(0, y + h * 0.61, q + 0.027, w, 0.038, 0.058, metal, iron);
  }
}

function railing(g, y, R) {
  // Continuous swept tube, no exposed endcaps between posts.
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24,
      b = ((i + 1) * PI) / 24;
    for (let j = 0; j < 6; j++) {
      const lo = (j * PI) / 3,
        hi = ((j + 1) * PI) / 3;
      const at = (u, v) => circle(u, y + 0.026 * sin(v), R + 0.026 * cos(v));
      g.face(at(a, lo), at(b, lo), at(b, hi), at(a, hi), metal, iron);
    }
  }
}

export function lighthouse(g, h, k) {
  const { rod, at } = g;
  const { walls: H } = dimensionsOf(h);
  const { shaft: radius, gallery: R, cabin } = towerRadii(h);
  const trim = {
    wall: h.finish ? k.tint : 0xf0e7ce,
    paint: [0x244944, 0x84402b, 0x273b4a, 0x50342b][(h.variant - 1) % 4],
    sill: 0xb8aa91,
  };
  const paint = h.finish ? k.trim : iron;
  const disk = (r, y, h, m = metal, color = iron, end = r, n = 40) =>
    rod([0, y, 0], [0, y + h, 0], 2 * r, m, color, n, end / r);
  // Taper and independently framed lights on the winding staircase.
  const taper = (y) => radius * (1 - (0.305 * y) / H);
  disk(radius * 1.1, 0, 0.145, stone, 0x857867, radius * 1.07);
  opening(g, 0.145, 2.095, taper(0.145), taper(2.24), true, trim);
  let y = 2.24;
  for (let i = 1; i <= h.floors; i++) {
    const sill = i * 4 - 1.6;
    band(g, y, sill, taper(y), taper(sill), plaster, trim.wall);
    at(0, 0, 0, (i + Math.floor((h.variant - 1) / 2)) * 0.5 * PI, () =>
      opening(g, sill, 0.84, taper(sill), taper(sill + 0.84), false, trim),
    );
    y = sill + 0.84;
  }
  band(g, y, H - 0.48, taper(y), taper(H - 0.48), plaster, trim.wall);
  disk(taper(H - 0.48) + 0.062, H - 0.48, 0.08, stone, trim.sill);
  disk(taper(H - 0.4), H - 0.4, 0.255, metal, paint, R);
  disk(R + 0.075, H - 0.145, 0.145, metal, paint);
  at(0, H, 0, 0, () => {
    // Two rails on sixteen uprights, as on the original Cala gallery.
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      rod(circle(a, -0.045, R), circle(a, 1.04, R), 0.054, metal, iron, 6);
      rod(circle(a, 0.002, R), circle(a, 0.096, R), 0.11, metal, bronze, 8);
    }
    railing(g, 0.51, R);
    railing(g, 1.02, R);
    disk(cabin + 0.055, 0, 0.43, metal, paint);
    disk(cabin + 0.105, 0.43, 0.075, metal, bronze);
    const panes = 8,
      cap = cabin * 1.135;
    for (let i = 0; i < panes; i++) {
      const a = (i * 2 * PI) / panes,
        b = ((i + 1) * 2 * PI) / panes;
      rod(
        circle(a, 0.49, cabin),
        circle(a, 2.28, cabin),
        0.078,
        metal,
        paint,
        8,
      );
      g.face(
        circle(a, 0.49, cabin),
        circle(b, 0.49, cabin),
        circle(b, 2.27, cabin),
        circle(a, 2.27, cabin),
        clear,
        0xa6bab8,
      );
      rod(
        circle(a, 2.02, cabin),
        circle(b, 2.02, cabin),
        0.044,
        metal,
        paint,
        6,
      );
    }
    // Concentric prismatic courses surrounding the optic.
    g.lantern(0, 1.4, 0, 1.08);
    disk(0.262, 0.494, 0.328, metal, iron);
    disk(0.52, 0.822, 0.055, metal, bronze);
    for (let i = 0; i < 13; i++) {
      const y = 0.877 + i * 0.08,
        r = 0.46 - 0.0027 * (i - 6) ** 2;
      band(
        g,
        y - 0.014,
        y,
        0.46 - 0.0027 * (i - 7) ** 2 - 0.044,
        r,
        lamp,
        0xd3c297,
        0,
        2 * PI,
        24,
      );
      band(
        g,
        y,
        y + 0.066,
        r,
        r - 0.044,
        lamp,
        i % 3 ? 0xffedb5 : 0xffd98b,
        0,
        2 * PI,
        24,
      );
    }
    disk(0.43, 1.903, 0.08, metal, bronze);
    for (let i = 0; i < 4; i++) {
      const a = PI * 0.5 * i + 0.42;
      rod(
        circle(a, 0.876, 0.47),
        circle(a, 1.965, 0.47),
        0.034,
        metal,
        bronze,
        6,
      );
    }
    const copper = h.finish ? paint : 0x7d5039;
    disk(cap, 2.25, 0.12, metal, copper);
    disk(cap, 2.37, 0.205, metal, copper, cap * 0.91);
    disk(cap * 0.91, 2.575, 0.318, metal, copper, cap * 0.58);
    disk(cap * 0.58, 2.893, 0.158, metal, copper, 0.165);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      const a0 = circle(a, 2.37, cap),
        a1 = circle(a, 2.575, cap * 0.91),
        a2 = circle(a, 2.893, cap * 0.58),
        a3 = circle(a, 3.051, 0.165);
      for (const [u, v] of [
        [a0, a1],
        [a1, a2],
        [a2, a3],
      ])
        rod(u, v, 0.034, metal, iron, 5);
    }
    disk(0.19, 3.051, 0.15, metal, bronze, 0.135, 16);
    disk(0.053, 3.201, 0.73, metal, iron, 0.034, 10);
    disk(0.069, 3.931, 0.069, metal, bronze, 0.037, 10);
  });
}
