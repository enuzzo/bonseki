// The lamps that come with objects and plants: where they stand, how far they
// reach in metres, their colour and strength. src/render/lamps.js lights them.
export const LAMP = 7;
const warm = [1, 0.56, 0.24],
  candle = [1, 0.43, 0.13],
  flame = [1, 0.36, 0.08];
const kinds = {
  // A spot in the soil, aimed at what stands behind it.
  spot: { reach: 3.4, hue: warm, power: 0.85 },
  // Under a nosing: enough to see the rock beside the steps.
  step: { reach: 2.6, hue: warm, power: 0.2 },
  lantern: { reach: 2.2, hue: candle, power: 0.2 },
  fire: { reach: 4.4, hue: flame, power: 0.62 },
};
export function lamps() {
  const rows = [];
  return {
    put(kind, x, y, z, gain = 1) {
      const { reach, hue, power } = kinds[kind];
      rows.push(x, y, z, reach, ...hue.map((c) => c * power * gain));
    },
    get data() {
      return rows.length ? new Float32Array(rows) : null;
    },
  };
}
