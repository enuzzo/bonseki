// How high each kind of building stands. Apart from the lots, so that the
// plate can ask how much air it needs without knowing how a lot is laid out.
const { min } = Math;
// Fewest and most floors. A city block climbs, a skyscraper more; the other
// buildings keep the height of a street.
export const storeys = (style) =>
  style === 5
    ? [8, 70]
    : style === 4
      ? [1, 10]
      : style === 6
        ? [3, 3]
        : style === 7
          ? [2, 7]
          : style === 8
            ? [1, 1]
            : [1, 4];
export const tallest = (style) => storeys(style)[1];
export function dimensionsOf(h) {
  const level = [2.76, 2.81, 3.16, 4, 2.84, 3.5, 3.1, 2.95, 3.3][h.style];
  const attic =
    h.style === 0
      ? min(4.5, h.w * 0.52)
      : h.style === 1
        ? h.d * 0.24 + 0.21
        : h.style === 3
          ? 4
          : h.style === 4
            ? 2.9
            : h.style === 5
              ? 6 + min(15, 0.24 * h.floors)
              : h.style === 6
                ? 1.1
                : h.style === 7
                  ? 3.2
                  : h.style === 8
                    ? h.w / 2 + 1.5
                    : 0.36;
  const walls = h.floors * level;
  return { level, attic, walls, peak: attic + walls };
}
const seen = new WeakMap();
export function highest(houses) {
  if (!houses?.length) return 0;
  let top = seen.get(houses);
  if (top === undefined) {
    top = 0;
    for (const h of houses) top = Math.max(top, dimensionsOf(h).peak);
    seen.set(houses, top);
  }
  return top;
}
