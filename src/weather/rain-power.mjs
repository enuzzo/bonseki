// A drop represents a visible impact. Keep rain on an awning in step with
// the drops in the air as the user changes intensity or weather.
export function rainPower({ weather, rainfall = 64 }) {
  const level = Math.min(1, Math.max(0, rainfall * 0.01));
  return weather === 3
    ? 1 - (1 - level) ** 2.4
    : weather === 2
      ? 0.86 * level
      : 0;
}
