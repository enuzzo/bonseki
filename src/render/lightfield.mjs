// Optical transfer for the projected caustic pass. Coordinates in metres.
// The sliders change the balance, never the displacement or simulation time.
export const span = 12;
export const planes = [1.55, 4.35];
export const limit = 8;
export function projectionGain(amp, lake) {
  const x = Math.min(1, Math.max(0, (amp - 0.22) / 0.47));
  const short = lake ? 1 + 1.9 * (1 - x * x * (3 - 2 * x)) : 1;
  return 0.71 * 1.24 * amp * short;
}
export function floorLight(state, direct, day, amp, inspect, raining) {
  // A river uses the current and its shear, never ocean phase.
  const wind = state.type === 4 ? 1 : Math.min(1, state.wind / 1.5);
  const energy = amp > 0 && !inspect && !raining ? wind : 0;
  const sun = day * Math.min(1.38, direct) * (1 - state.cloud * 0.01);
  const exposure = (state.caustics ?? 75) / 100;
  const rough = Math.max(0, Math.min(1, (1.48 - amp) * 1.32));
  const gain = energy * sun * exposure * rough;
  return gain < 0.012 ? 0 : gain;
}
