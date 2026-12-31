// Festival lanterns of printed paper, for the weeks of the cherry blossom. The
// lanterns are modelled one by one (src/props/lanterns); here is where they hang.
import { hashCell } from "../land/landform.mjs";
const { atan2, floor, hypot } = Math;
// What a street committee orders: many of one print, some of the others, and one
// or two that have already seen a few springs.
const prints = "aabcabcabeacbd";

export function bonbori(g, x, y, z, yaw = 0, size = 1, lit = 0) {
  const n = hashCell(floor(x * 64), floor(z * 64), 11);
  g.object(
    "bonbori_" + prints[n % prints.length],
    x,
    y,
    z,
    yaw + ((n >> 8) % 100) / 250 - 0.2,
    size,
    ((n >> 5) % 100) / 100,
  );
  if (lit)
    g.at(x, y, z, 0, () => g.source(0, -0.36 * size, 0, 0xff9c8e, lit, 5.6));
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
  // A length of flex to each lantern, with its holder in the middle.
  const cut = (i) => (i <= 0 ? 0 : i >= count ? 1 : (i + 0.5) / (count + 1));
  for (let i = 1; i <= count; i++) {
    const p = at(cut(i - 1)),
      q = at(cut(i));
    g.span("lantern_wire", p, q, 1);
  }
  const yaw = atan2(b[0] - a[0], b[2] - a[2]);
  for (let i = 1; i <= count; i++) {
    const [x, y, z] = at(i / (count + 1));
    bonbori(g, x, y - 0.05, z, yaw, size, i % 2 ? lit : 0);
  }
}
