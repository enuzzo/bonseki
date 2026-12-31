// A festival lantern of printed paper: a hexagonal cup, wider at the mouth,
// with a dark timber rim, alternating pink and white panels and a paper tail.
// The origin is the point it hangs from. Metres.
import { MAT } from "../buildings/joinery.mjs";
const { cos, sin, PI } = Math;
export const pinks = [0xff5f8f, 0xff4f86, 0xff7599];
const milk = 0xffeee4,
  rim = 0x3b2524;

export function bonbori(
  g,
  x,
  y,
  z,
  yaw = 0,
  size = 1,
  tint = pinks[0],
  lit = 0,
) {
  g.at(x, y, z, yaw, () => {
    const top = -0.085 * size,
      foot = -0.6 * size;
    const ring = (r, h) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = ((i + 0.5) * PI) / 3;
        return [cos(a) * r * size, h, sin(a) * r * size];
      });
    const up = ring(0.208, top),
      down = ring(0.128, foot);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      // Unit coordinates over the panel; the white ones carry the lettering.
      g.face(down[j], down[i], up[i], up[j], MAT.washi, i % 2 ? milk : tint, {
        width: 1,
        height: 1,
        id: i % 2,
      });
      for (const [p, q, w] of [
        [up[i], up[j], 0.021],
        [down[i], down[j], 0.017],
        [down[i], up[i], 0.009],
      ])
        g.rod(p, q, w * size, MAT.wood, rim);
    }
    // The frame inside carries the hook and closes the mouth against rain.
    for (let i = 0; i < 3; i++)
      g.rod(up[i], up[i + 3], 0.014 * size, MAT.wood, rim);
    g.rod([0, 0, 0], [0, top, 0], 0.011 * size, MAT.metal, 0x47464c);
    g.rod([0, foot + 0.02, 0], [0, foot, 0], 0.2 * size, MAT.wood, rim, 6);
    const tail = foot - 0.34 * size;
    for (const s of [-1, 1])
      g.face(
        [-0.026 * size * s, tail, 0.01],
        [0.026 * size * s, tail - 0.03 * size, 0.012],
        [0.024 * size * s, foot, 0],
        [-0.024 * size * s, foot, 0],
        MAT.cloth,
        0xd9466f,
      );
    if (lit) g.source(0, -0.36 * size, 0, 0xff9c8e, lit, 5.6);
  });
}

// A line between two posts, sagging, with evenly spaced lanterns.
export function festoon(
  g,
  a,
  b,
  count,
  { sag = 0.22, size = 1, lit = 4 } = {},
) {
  const at = (t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t),
    a[2] + (b[2] - a[2]) * t,
  ];
  const steps = 3 * (count + 1);
  for (let i = 0; i < steps; i++)
    g.rod(at(i / steps), at((i + 1) / steps), 0.014, MAT.metal, 0x2a2930);
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  for (let i = 1; i <= count; i++)
    bonbori(
      g,
      ...at(i / (count + 1)),
      yaw + 0.21 * sin(i * 5.3 + a[2]),
      size,
      pinks[i % 3],
      i % 2 ? lit : 0,
    );
}
