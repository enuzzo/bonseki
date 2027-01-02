// Numbers behind the air and the horizon, apart from the shaders that draw them.
const { hypot, max, min } = Math;

// How much air there is. `haze` is what the viewer asks for, 40 an ordinary
// day; the weather and a low sun add theirs. The figure is the share of light
// lost across the whole plate, so a garden and a street of towers feel alike.
export function airOver(p, s, { golden, level }) {
  const cloud = s.cloud / 100;
  const weather = [0, 0, 0, 0, 0.9, 0.35][s.weather] ?? 0;
  const lost =
    (0.13 +
      0.09 * golden +
      0.08 * cloud +
      weather +
      (s.weather === 2 || s.weather === 3 ? 0.0022 * (s.rainfall ?? 0) : 0)) *
    ((s.haze ?? 40) / 40);
  const across = hypot(p.width, p.length);
  const tall = max(0.16 * across, 0.3 * (p.air - 44));
  return [lost / (0.6 * across), tall, level, level + 3.2 * tall];
}

// How much of each panorama belongs to this light. The dusk of a place that has a
// blue hour takes its share from the night.
export function skyline({ day, golden, cloud, blue = 0 }) {
  const dark = 1 - min(1, max(0, (day - 0.12) / 0.5));
  const warm = (1 - dark) * min(1, golden * 1.6);
  return {
    day: 1 - dark - warm,
    gold: warm,
    night: dark * (1 - blue),
    dusk: dark * blue,
    cloud,
  };
}
