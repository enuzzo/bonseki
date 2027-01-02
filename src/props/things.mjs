// Objects a place sets down one by one: [name, x, z, turn in degrees, metres above
// the floor, size, paint, lean along x, lean along z]. Each finds the floor under it,
// or floats. In a cave that floor is the one under the vault.
const { PI } = Math;

// Paint over the colours of an object: 0 leaves it as it is.
export const hues = [[1, 1, 1]];

export function loose(s, ground, shade) {
  return (s.things ?? []).map(
    ([name, x, z, turn, lift = 0, scale = 1, hue = 0, ex = 0, ez = 0], i) => {
      let y = ground(x, z);
      if (y < s.level - 0.3) y = s.level;
      else shade?.(x, z, 0.5 * scale, 0.5);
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
    },
  );
}
