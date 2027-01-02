// Objects a place sets down one by one: [name, x, z, turn in degrees, metres above
// the floor, size, paint, lean along x, lean along z]. Each finds the floor under it,
// or floats. In a cave that floor is the one under the vault.
import { burning } from "./lamplight.mjs";
const { PI, atan2, hypot, max, min } = Math;

// Paint over the colours of an object: 0 leaves it as it is.
export const hues = [[1, 1, 1]];

// What a thing covers of the floor, half its width and half its depth, and how tall
// it stands: for the dark at its foot and for its shadow away from a lantern.
const covers = {
  barrel_a: [0.33, 0.33, 0.92],
  barrel_b: [0.33, 0.33, 0.92],
  barrel_wine: [0.34, 0.34, 0.87],
  bucket_a: [0.17, 0.17, 0.4],
  bucket_b: [0.26, 0.26, 0.3],
  cannon: [0.42, 1, 0.7],
  chest: [0.47, 0.26, 0.62],
  crate: [0.41, 0.21, 0.35],
  hand_lantern: [0.12, 0.12, 0],
  planks: [1.2, 1, 0.08],
  sabre: [0.02, 0.42, 0.03],
  stool: [0.2, 0.2, 0.44],
};

export function loose(s, ground, shade) {
  const things = s.things ?? [],
    fires = things.filter(([name]) => burning[name]);
  // A lantern is too small a light to have a shadow map: where its light does not
  // reach is painted on the floor once, from the thing outwards.
  function cast([name, x, z, turn, lift = 0, scale = 1]) {
    const [wide, deep, tall] = covers[name] ?? [0.4, 0.4, 0.3];
    if (lift > 0.1) return;
    shade(
      x,
      z,
      wide * scale * 1.55,
      0.97,
      deep * scale * 1.55,
      (turn * PI) / 180,
    );
    if (!tall) return;
    for (const [lamp, a, b, , up = 0, size = 1] of fires) {
      const away = hypot(x - a, z - b);
      if (away < 0.5 || away > 5) continue;
      const over = up + burning[lamp][1] * size - tall * scale,
        long = min(1.9, over > 0.05 ? (tall * scale * away) / over : 1.9),
        ux = (x - a) / away,
        uz = (z - b) / away,
        wider = max(wide, 0.7 * deep) * scale;
      for (const t of [0.35, 0.8])
        shade(
          x + ux * (wider * 0.6 + long * t * 0.6),
          z + uz * (wider * 0.6 + long * t * 0.6),
          0.35 * long + wider,
          (0.62 * (1 - 0.45 * t)) / (1 + 0.16 * away * away),
          wider * (1 + 0.35 * t),
          -atan2(uz, ux),
        );
    }
  }
  return things.map((thing, i) => {
    const [name, x, z, turn, lift = 0, scale = 1, hue = 0, ex = 0, ez = 0] =
      thing;
    let y = ground(x, z);
    if (y < s.level - 0.3) y = s.level;
    else if (shade) cast(thing);
    return [
      name,
      x,
      y + lift,
      z,
      (turn * PI) / 180,
      scale,
      ex,
      ez,
      hue + ((i * 7) % 10) / 10,
    ];
  });
}
