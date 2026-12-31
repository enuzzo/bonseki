// A river boat of unpainted planks: flat bottom, long raked prow, an awning on
// posts with a row of paper lanterns, benches, and the boatman at the stern.
// Same length and origin as the launch, so helm, wake and shadow still fit.
import { shipwright } from "./hull.mjs";
const { PI, cos, sin, min } = Math;

export function wasen() {
  const { box, beam, patch, push, geometry } = shipwright();
  const cedar = [0xa26c40, 0x96633a, 0xad7647, 0x8d5c36],
    dark = 0x5e3a20,
    rope = 0xb99a62,
    paper = 0xe8452f,
    indigo = 0x24365c,
    skin = 0xc58a66,
    straw = 0xcaa564;
  const beamAt = (t) =>
    t < 0 ? 0.98 - 0.2 * t * t : 0.98 * (1 - t ** 2.4) + 0.12 * t;
  const sheer = (t) => (t > 0 ? 0.72 * t ** 2.7 : 0.24 * t * t);
  const rocker = (t) => (t > 0.45 ? 0.9 * (t - 0.45) ** 1.7 : 0);
  // [height, share of the beam, colour, how much it follows the sheer]
  const rows = [
    [-0.32, 0, dark, 0],
    [-0.32, 0.74, dark, 0],
    [-0.02, 0.88, cedar[3], 0.35],
    [0.2, 0.96, cedar[0], 0.7],
    [0.4, 1.02, cedar[2], 1],
    [0.4, 1.07, dark, 1],
    [0.475, 1.07, cedar[1], 1],
    [0.475, 0.95, cedar[1], 1],
    [0.12, 0.86, cedar[3], 0.6],
    [0.12, 0, cedar[0], 0.6],
  ];
  const point = (t, j, side) => {
    const [y, w, , k] = rows[j];
    return [
      3.42 * t + (t > 0 ? 0.12 * k * t : 0),
      y + sheer(t) * k + rocker(t) * (1 - k),
      side * w * beamAt(t),
    ];
  };
  const n = 26;
  for (const side of [-1, 1])
    for (let i = 0; i < n; i++) {
      const a = (2 * i) / n - 1,
        b = (2 * (i + 1)) / n - 1;
      for (let j = 0; j < rows.length - 1; j++)
        patch(
          rows[j + 1][2],
          point(a, j, side),
          point(b, j, side),
          point(b, j + 1, side),
          point(a, j + 1, side),
        );
    }
  // Transom and stem post close the two ends.
  for (const t of [-1, 1])
    for (let j = 1; j < 8; j++)
      patch(
        cedar[j % 4],
        point(t, j, -1),
        point(t, j, 1),
        point(t, min(7, j + 1), 1),
        point(t, min(7, j + 1), -1),
      );
  for (const x of [-2.5, -1.35, 1.25, 2.2]) {
    const t = x / 3.42;
    box(cedar[1], x, 0.41 + sheer(t), 0, 0.17, 0.05, 1.86 * beamAt(t));
  }
  for (let i = 0; i < 13; i++)
    box(cedar[i % 4], -1.32 + i * 0.2, 0.145, 0, 0.185, 0.03, 1.6);
  // Benches with cushions, along both sides of the awning.
  for (const s of [-1, 1]) {
    box(cedar[2], -0.05, 0.36, s * 0.66, 2.3, 0.045, 0.3);
    for (let i = 0; i < 4; i++)
      box(0xa3283a, -0.88 + i * 0.56, 0.41, s * 0.66, 0.44, 0.055, 0.27);
  }
  // Awning: six posts, plates, bent rafters and overlapping boards.
  const eave = 1.72,
    crown = 0.23,
    half = 1.0;
  const roof = (z) => eave + crown * (1 - (z / half) ** 2);
  for (const s of [-1, 1]) {
    for (const x of [-1.28, -0.05, 1.18])
      beam(dark, [x, 0.42, s * 0.92], [x, roof(0.88), s * 0.88], 0.031);
    beam(
      dark,
      [-1.5, roof(0.88), s * 0.88],
      [1.4, roof(0.88), s * 0.88],
      0.034,
    );
  }
  const slats = 12;
  for (let i = 0; i < slats; i++) {
    const z = -half + (2 * half * i) / slats,
      w = z + (2 * half) / slats;
    const a = [-1.6, roof(z) + 0.05, z],
      b = [1.5, roof(z) + 0.05, z],
      c = [1.5, roof(w) + 0.05, w],
      d = [-1.6, roof(w) + 0.05, w];
    const down = (p) => [p[0], p[1] - 0.045, p[2]];
    patch(cedar[(i * 3) % 4], a, b, c, d);
    patch(dark, down(a), down(b), down(c), down(d));
    patch(dark, a, d, down(d), down(a));
    patch(dark, b, c, down(c), down(b));
  }
  for (const s of [-1, 1])
    box(dark, -0.05, roof(half) + 0.028, s * half, 3.12, 0.06, 0.035);
  // Lanterns under the eaves: they are lamps after dusk.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = -1.35 + i * 0.52,
        y = eave - 0.16,
        z = s * 0.98;
      beam(dark, [x, eave + 0.02, z], [x, y + 0.09, z], 0.006);
      for (const [r0, r1, h, dy, kind, col] of [
        [0.045, 0.075, 0.05, 0.065, 3, paper],
        [0.075, 0.075, 0.08, 0, 3, paper],
        [0.075, 0.045, 0.05, -0.065, 3, paper],
        [0.04, 0.04, 0.02, 0.1, 0, dark],
        [0.04, 0.04, 0.02, -0.1, 0, dark],
      ])
        drum(col, x, y + dy, z, r1, r0, h, kind);
    }
  function drum(col, x, y, z, low, high, h, kind = 0, sides = 10) {
    for (let i = 0; i < sides; i++) {
      const a = (2 * PI * i) / sides,
        b = (2 * PI * (i + 1)) / sides;
      const p = (r, dy, t) => [x + r * cos(t), y + dy, z + r * sin(t)];
      patch(
        col,
        p(low, -h / 2, a),
        p(low, -h / 2, b),
        p(high, h / 2, b),
        p(high, h / 2, a),
        kind,
      );
      for (const v of [p(high, h / 2, a), [x, y + h / 2, z], p(high, h / 2, b)])
        push(v, col, kind);
    }
  }
  // The boatman, a carved figure: straw hat, happi coat, both hands on the pole.
  const bx = -2.45,
    deck = 0.5;
  box(cedar[2], -2.55, 0.455, 0, 1.0, 0.05, 1.5);
  const pivot = [bx + 0.24, deck + 1.02, 0.34];
  for (const s of [-1, 1]) {
    drum(0x20283a, bx + s * 0.05, deck + 0.24, s * 0.1, 0.055, 0.082, 0.48);
    box(rope, bx + s * 0.05 + 0.04, deck + 0.02, s * 0.1, 0.2, 0.045, 0.09);
    const shoulder = [bx + 0.01, deck + 1.07, s * 0.16],
      hand = [pivot[0], pivot[1] + s * 0.13, pivot[2] - 0.01],
      elbow = shoulder.map(
        (v, i) => (v + hand[i]) / 2 + [-0.02, -0.12, s * 0.05][i],
      );
    beam(indigo, shoulder, elbow, 0.052, true);
    beam(indigo, elbow, hand, 0.042, true);
    drum(skin, ...hand, 0.032, 0.032, 0.07);
  }
  drum(indigo, bx, deck + 0.6, 0, 0.17, 0.13, 0.36);
  drum(0xc9c2b0, bx, deck + 0.79, 0, 0.134, 0.134, 0.055);
  drum(indigo, bx, deck + 0.97, 0, 0.13, 0.17, 0.32);
  drum(indigo, bx, deck + 1.15, 0, 0.17, 0.06, 0.06);
  drum(skin, bx + 0.02, deck + 1.27, 0, 0.066, 0.092, 0.2);
  drum(straw, bx + 0.02, deck + 1.42, 0, 0.27, 0.02, 0.17, 0, 14);
  beam(0x8f7a45, [-3.35, -1.15, 0.98], [-1.62, 3.05, 0.12], 0.021, true);
  // A coil of rope on the bow and a small stern lantern.
  for (let i = 0; i < 3; i++)
    drum(
      rope,
      2.35,
      0.75 + i * 0.045,
      0,
      0.17 - i * 0.02,
      0.17 - i * 0.02,
      0.04,
    );
  return geometry(false);
}
