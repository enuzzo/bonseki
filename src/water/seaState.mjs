// Exposed fetches are artistic choices in kilometres. The patch represents
// only 64 m of the sea, not the distance the wind travelled over it.
const exposures = [
  // local fetch by motion preset, offshore fetch, incoming swell energy
  [[1, 5, 21, 56, 94], 115, 1], // trade winds, broken reef
  [[1, 1.8, 4, 8, 13], 18, 0.12], // sheltered lagoon
  [[1, 6, 30, 96, 185], 220, 1.4], // open water
  [[1, 2.2, 6, 11, 21], 22, 0.09], // alpine lake
];
export function seaState(s) {
  const { min, max } = Math;
  const [fetch, far, exposure] = exposures[s.type] ?? exposures[1];
  const open = s.type === 2 && s.tide >= 3 ? s.tide - 2 : 0;
  // amp also drives shore runup and the floating hull. The river follows
  // its own hydraulic modes and must remain independent of marine controls.
  const runup = [0, 0.18, 0.55, 1.08, 1.24][s.tide];
  const strength =
    s.type === 4 ? 1 : min(1.7, max(0.25, (s.waveHeight ?? 100) / 100));
  const amp = runup * strength ** 0.26;
  const exposureScale = [0, 0.28, 0.84, 0.83, 1.12][s.tide];
  const scale = (exposureScale * strength) / (amp || 1);
  // Low-energy lakes have less fetch than the exposed spectrum. Preserve
  // true mirror mode and taper this response to zero at normal strength.
  const quiet = min(1, max(0, (1 - strength) / 0.75));
  const shelter =
    s.type === 3 && s.tide === 1
      ? quiet * quiet * (3 - 2 * quiet) * min(1, max(0, s.wind / 2))
      : 0;
  return {
    amp,
    shelter,
    open,
    params: {
      windSpeed: max(1, s.wind),
      windDirection: s.angle,
      swellDirection: s.angle + 17,
      waterDepth: max(0.6, s.depth + (s.level ?? 0)),
      fetchKm: fetch[s.tide],
      swellScale: [0, 0.008, 0.054, 0.55, 0.22][s.tide] * exposure,
      swellWindSpeed: s.tide === 3 ? 9.6 : max(2, min(11, s.wind * 0.74)),
      swellFetchKm: far,
      waveScale: scale ** 2,
      windSwell: s.tide === 3 ? 0.62 : 0.25,
      capillaryFade: open ? 0.028 : 0.041,
      foamRecovery: open ? 0.52 : 0.7,
      choppiness: s.tide > 2 ? 1.12 : 0.88,
    },
  };
}
