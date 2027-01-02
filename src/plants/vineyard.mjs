// What people and time have planted on a terraced hill (streets/drystone.mjs):
// rows of vines along the walls, and where nobody prunes any more the trees of the
// coast, oaks, figs and chestnuts, olives, broom in flower. Modelled one by one in
// src/props/trees; here is only where each stands.
import { hashCell, groundNoise } from "../land/landform.mjs";
import { kept } from "../streets/drystone.mjs";
const { PI, atan2, hypot, max, min } = Math;

// Width of a crown as modelled, how much of it may overhang a neighbour.
const wide = {
  holm_oak_a: 5.5,
  holm_oak_b: 4.8,
  bright_tree_a: 4.2,
  bright_tree_b: 3.2,
  olive_a: 3.6,
  lemon_tree_a: 2,
  broom_a: 1.6,
  broom_b: 1.3,
};
const wood = ["holm_oak_a", "bright_tree_a", "holm_oak_b", "bright_tree_b"],
  orchard = ["bright_tree_b", "olive_a", "lemon_tree_a", "broom_a"],
  edge = ["broom_a", "broom_b", "holm_oak_b", "bright_tree_b", "broom_a"];
const ROW = 2.4;

export function cultivate(s, p, runs, height, blocked, foot) {
  if (!s.fields || !(s.growth > 0)) return [];
  const out = [],
    taken = [],
    amount = s.growth / 100;
  const tended = (x, z) =>
    groundNoise(x * 0.055 + 7, z * 0.055, s.seed + 41) +
    0.3 * groundNoise(x * 0.2, z * 0.2, s.seed + 43);
  const free = (x, z, r) =>
    taken.every(([a, b, c]) => hypot(a - x, b - z) > r + c);
  const slope = (x, z) => [
    (height(x + 0.5, z) - height(x - 0.5, z)) / 1,
    (height(x, z + 0.5) - height(x, z - 0.5)) / 1,
  ];
  const plant = (name, x, z, turn, scale, chance, sunk = 0.1) => {
    const [ex, ez] = slope(x, z);
    out.push([
      name,
      x,
      height(x, z) - sunk * scale - 0.25 * hypot(ex, ez) * scale,
      z,
      turn,
      scale,
      0,
      0,
      // The greens of spring are too sweet for a rough hill.
      chance + ((s.fields.share ?? 1) < 1 && /vine|bright/.test(name) ? 7 : 0),
    ]);
  };

  // Vines stand a step behind the wall, end to end, as long as it runs.
  runs.forEach((run, n) => {
    let last = null;
    run.forEach(([x, z, a, b, , high, fallen], i) => {
      const r = (k) => hashCell(n * 977 + i, k, s.seed + 19) / 4294967296;
      if (fallen && i % 2 && r(5) < 0.8) {
        const name = ["broom_a", "broom_b", "bright_tree_b"][
            Math.floor(2.25 * r(6))
          ],
          scale = (name === "bright_tree_b" ? 0.5 : 0.85) + 0.4 * r(7);
        plant(name, x + 0.2 * a, z + 0.2 * b, 2 * PI * r(8), scale, r(9), 0.2);
      }
      const u = x - 1.15 * a,
        v = z - 1.15 * b;
      if (last && hypot(u - last[0], v - last[1]) < ROW * 0.96) return;
      if (tended(u, v) < -0.06) return;
      const [ex, ez] = slope(u, v);
      if (
        hypot(ex, ez) > 1.1 ||
        height(u, v) < high - 0.6 ||
        p.margin(u, v) < 1.4 ||
        blocked(u, v, 1.1)
      )
        return;
      const before = last && hypot(u - last[0], v - last[1]) < ROW * 1.35;
      // A row follows the wall it grows behind.
      const turn = before ? atan2(-(v - last[1]), u - last[0]) : atan2(a, b);
      plant(
        r(1) < 0.5 ? "vine_row_a" : "vine_row_b",
        u,
        v,
        turn,
        1,
        r(2),
        0.05,
      );
      foot?.(u, v, 1.1, 0.5);
      taken.push([u, v, 0.55]);
      last = [u, v];
    });
  });

  // Trees: dense where the hill was left alone, single ones among the vines.
  const cell = 2.1;
  for (let j = 0; j * cell < p.length; j++)
    for (let i = 0; i * cell < p.width; i++) {
      const r = (k) => hashCell(i * 7919 + j, k, s.seed + 67) / 4294967296,
        x = (i + r(1)) * cell - p.hx,
        z = (j + r(2)) * cell - p.hz,
        y = height(x, z);
      if (y < s.level + 8 || p.margin(x, z) < 1.3) continue;
      const wild = -tended(x, z),
        [ex, ez] = slope(x, z),
        steep = hypot(ex, ez);
      if (steep > 1.9) continue;
      const shore = y < s.fields.from + 1.5,
        // On a hill gone back to scrub trees stand alone, or close in a dip.
        bare = kept(s.fields, x - (s.offset ?? 0), z, s.seed) < 0.5,
        many = bare ? (wild > 0.3 ? 0.6 : 0.07) : wild > 0.06 ? 0.92 : 0.16;
      if (r(3) > many * amount * (shore ? 0.5 : 1)) continue;
      const list = shore ? edge : wild > 0.06 ? wood : orchard,
        name = list[Math.floor(list.length * r(4))],
        scale = 0.62 + 0.5 * r(5) * r(5) + 0.12 * max(0, min(1, wild)),
        radius = (wide[name] / 2) * scale;
      if (!free(x, z, 0.62 * radius) || blocked(x, z, 0.72 * radius)) continue;
      plant(name, x, z, 2 * PI * r(6), scale, r(7));
      foot?.(x, z, 0.75 * radius, 0.6);
      taken.push([x, z, 0.62 * radius]);
    }
  return out;
}
