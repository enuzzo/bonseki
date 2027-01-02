import { MAT } from "./joinery.mjs";
import {
  choose,
  condenser,
  cylinder,
  iron,
  zinc,
} from "../shops/shop-props.mjs";
const { max, min, round, hypot } = Math;
const { metal, corrugated, tin, wood, stucco } = MAT;

// The roofs of an alley seen from above: low slopes of sheet iron, no two of
// one colour or one height, mended with whatever sheet was at hand. After the
// photographs of Golden Gai in the payload (reference/tetti-lamiera).
const PAINT = [
  0x5f3a30, // red lead gone brown
  0x8d979b, // bare zinc
  0x4f7f96, // pale blue
  0x4a403b, // brown
  0x66807a, // verdigris
  0x6f7578, // lead grey
  0x74423a, // fresher red lead
];
const PATCH = [0x9aa3a6, 0x8a5433, 0x53798c, 0x7d8688];

// One slope. `a` and `b` are the ends of its eave, `up` leads to the ridge.
function slope(g, a, b, up, tint, battens) {
  const long = hypot(b[0] - a[0], b[2] - a[2]),
    high = hypot(...up),
    n = max(2, round(long / (battens ? 0.44 : 0.72)));
  const at = (t, s) => [
    a[0] + (b[0] - a[0]) * t + up[0] * s,
    a[1] + up[1] * s,
    a[2] + (b[2] - a[2]) * t + up[2] * s,
  ];
  const lift = (p, y) => [p[0], p[1] + y, p[2]];
  // Long slopes are laid in two courses, the upper over the lower.
  const courses = high > 2.6 ? 2 : 1,
    mended = [round(g.random() * n), round(g.random() * n)];
  for (let j = 0; j < courses; j++)
    for (let i = 0; i < n; i++) {
      const s0 = j / courses - (j ? 0.03 : 0),
        s1 = (j + 1) / courses,
        y = 0.012 * j;
      const odd = i === mended[j] && g.random() < 0.55;
      g.face(
        lift(at(i / n, s0), y),
        lift(at((i + 1) / n, s0), y),
        lift(at((i + 1) / n, s1), y),
        lift(at(i / n, s1), y),
        battens ? tin : corrugated,
        odd ? choose(g, PATCH) : tint,
        {
          id: battens ? g.random() : high + 100,
          shade: 0.84 + 0.22 * g.random(),
          u: (i * long) / n + 7.3 * j,
          v: s0 * high,
        },
      );
    }
  // Underside, so that an eave seen from the street has a thickness.
  g.face(
    lift(at(1, 0), -0.05),
    lift(at(0, 0), -0.05),
    lift(at(0, 1), -0.05),
    lift(at(1, 1), -0.05),
    wood,
    0x5a4636,
  );
  for (const t of [0, 1])
    g.rod(lift(at(t, 0), -0.02), lift(at(t, 1), -0.02), 0.075, metal, iron);
  if (battens)
    for (let i = 1; i < n; i++)
      g.rod(
        lift(at(i / n, 0), 0.014),
        lift(at(i / n, 1), 0.02),
        0.042,
        metal,
        tint,
      );
  // Half-round gutter on its brackets.
  const out = (p) => [
    p[0] - (up[0] / high) * 0.07,
    p[1] - 0.06,
    p[2] - (up[2] / high) * 0.07,
  ];
  g.rod(out(at(0, 0)), out(at(1, 0)), 0.1, metal, 0x6d6a62, 7);
}

function aerial(g, x, y, z) {
  g.rod([x, y - 0.1, z], [x, y + 1.9, z], 0.032, metal, zinc);
  for (let i = 0; i < 6; i++)
    g.box(
      x + 0.16 * (i - 2.5),
      y + 1.78,
      z,
      0.014,
      0.014,
      0.78 - 0.07 * i,
      metal,
      zinc,
    );
  g.box(x, y + 1.76, z, 1.02, 0.02, 0.02, metal, zinc);
}

// Covers a house whose walls end at `y`. Returns how high the roof is at the
// front, where a sign board may hide it.
export function tinRoof(g, h, k, y) {
  const { w, d, variant: v } = h,
    X = w / 2,
    Z = d / 2,
    over = 0.44,
    tint = PAINT[((h.id ?? v) * 3) % PAINT.length],
    battens = v % 3 !== 1,
    form = v % 4; // 0 and 2 ridge across, 1 ridge towards the street, 3 one slope
  const wall = choose(g, [0x77706a, 0x8a7f72, 0x5f6669]);
  const pitch = 0.25 + 0.03 * (v % 4);
  const foot = y + 0.2;
  // Above the old cornice: the sheets rest on a low sill, clear of it.
  g.box(0, y + 0.1, 0, w - 0.02, 0.2, d - 0.02, stucco, wall);
  const gable = (a, b, c) => {
    g.face(a, b, c, null, v % 2 ? corrugated : stucco, wall, { id: 104 });
    g.face(b, a, c, null, metal, wall);
  };
  let top;
  if (form === 3) {
    // One slope, falling towards the back.
    const rise = (d + 2 * over) * pitch * 0.72;
    top = foot + rise;
    slope(
      g,
      [X + over, foot, -Z - over],
      [-X - over, foot, -Z - over],
      [0, rise, d + 2 * over],
      tint,
      battens,
    );
    const front = top - over * pitch * 0.72;
    for (const s of [-1, 1])
      gable([s * X, foot, s * Z], [s * X, foot, -s * Z], [s * X, front, Z]);
    g.box(0, (foot + front) / 2, Z - 0.03, w, front - foot, 0.05, metal, wall);
  } else if (form === 1) {
    const rise = (X + over) * pitch * 1.25,
      ridge = X * (v % 8 === 1 ? 0.24 : 0);
    top = foot + rise;
    slope(
      g,
      [X + over, foot, Z + over],
      [X + over, foot, -Z - over],
      [ridge - X - over, rise, 0],
      tint,
      battens,
    );
    slope(
      g,
      [-X - over, foot, -Z - over],
      [-X - over, foot, Z + over],
      [ridge + X + over, rise, 0],
      tint,
      battens,
    );
    gable([-X, foot, Z], [X, foot, Z], [ridge, top - 0.05, Z]);
    gable([X, foot, -Z], [-X, foot, -Z], [ridge, top - 0.05, -Z]);
    g.rod(
      [ridge, top + 0.02, -Z - over],
      [ridge, top + 0.02, Z + over],
      0.15,
      metal,
      tint,
      6,
    );
  } else {
    // The ridge runs along the row, often nearer the street than the back.
    const ridge = form === 2 ? Z * 0.3 : 0,
      rise = (Z + over) * pitch;
    top = foot + rise;
    slope(
      g,
      [-X - over, foot, Z + over],
      [X + over, foot, Z + over],
      [0, rise, ridge - Z - over],
      tint,
      battens,
    );
    slope(
      g,
      [X + over, foot, -Z - over],
      [-X - over, foot, -Z - over],
      [0, rise, ridge + Z + over],
      tint,
      battens,
    );
    gable([X, foot, Z], [X, foot, -Z], [X, top - 0.05, ridge]);
    gable([-X, foot, -Z], [-X, foot, Z], [-X, top - 0.05, ridge]);
    g.rod(
      [-X - over, top + 0.02, ridge],
      [X + over, top + 0.02, ridge],
      0.15,
      metal,
      tint,
      6,
    );
  }
  // What an alley keeps on its roofs: a condenser on a stand, an aerial, a
  // skylight that glows at night.
  const s = v % 2 ? 1 : -1;
  const level = (x, z) => {
    if (form === 3)
      return foot + ((z + Z + over) * (top - foot)) / (d + 2 * over);
    if (form === 1) {
      const r = X * (v % 8 === 1 ? 0.24 : 0);
      return (
        top -
        ((top - foot) * Math.abs(x - r)) / (x > r ? X + over - r : X + over + r)
      );
    }
    const r = form === 2 ? Z * 0.3 : 0;
    return (
      top -
      ((top - foot) * Math.abs(z - r)) / (z > r ? Z + over - r : Z + over + r)
    );
  };
  // A thing that lies on the sheets follows their slope.
  const set = (name, x, z, turn) => {
      const e = 0.2;
      g.object(name, x, level(x, z), z, turn, 1, 0.5, 1, [
        (level(x - e, z) - level(x + e, z)) / (2 * e),
        (level(x, z - e) - level(x, z + e)) / (2 * e),
      ]);
    },
    turnDown = form === 1 ? Math.PI / 2 : 0;
  const cx = -s * (X - 0.9),
    cz = -Z + 1,
    cy = max(
      level(cx - 0.4, cz),
      level(cx + 0.4, cz),
      level(cx, cz - 0.3),
      level(cx, cz + 0.3),
    );
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      g.box(
        cx + i * 0.34,
        cy - 0.02,
        cz + j * 0.18,
        0.05,
        0.32,
        0.05,
        metal,
        zinc,
      );
  g.at(cx, cy + 0.12, cz, 0, () => condenser(g, 0, 0.3, 0));
  if (v % 3 !== 0)
    aerial(g, s * (X - 0.7), level(s * (X - 0.7), -Z * 0.3), -Z * 0.3);
  if (v % 4 === 0 || v % 5 === 2) {
    const x = s * X * 0.34,
      z = -Z * 0.28,
      u = max(
        level(x - 0.4, z),
        level(x + 0.4, z),
        level(x, z - 0.4),
        level(x, z + 0.4),
      );
    const strip = v % 2 === 1;
    set(strip ? "rooflight_b" : "rooflight_a", x, z, turnDown);
    g.source(x, u + 0.35, z, 0xffb866, 0.7, 1.5);
  }
  if (v % 7 === 3) set("tarp", -s * X * 0.38, Z * 0.34, 0.3 * s);
  if (v % 5 === 4) set("tiles_spare", s * X * 0.45, Z * 0.42, 0.9 * s);
  if (v % 3 === 1) set("vent_turbine", s * X * 0.1, -Z * 0.55, v);
  else
    cylinder(
      g,
      s * X * 0.1,
      level(s * X * 0.1, -Z * 0.55) + 0.2,
      -Z * 0.55,
      0.07,
      0.5,
      metal,
      zinc,
      8,
    );
  return top - min(0.1, top);
}
