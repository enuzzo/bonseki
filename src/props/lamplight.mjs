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
  // In a cave it is always night: these burn at every hour.
  den: { reach: 8.5, hue: [1, 0.5, 0.17], power: 2.4, always: true },
  candles: { reach: 4.5, hue: candle, power: 1.1, always: true },
  hearth: { reach: 7, hue: flame, power: 3.2, always: true },
  fire: { reach: 4.4, hue: flame, power: 0.62 },
};
// What burns wherever it is set down: which lamp, and how high above its foot.
export const burning = {
  hand_lantern: ["den", 0.24],
  table: ["candles", 1.05],
  candles: ["candles", 0.3],
  hearth: ["hearth", 0.45],
  tarpot: ["hearth", 0.3, 0.3],
};
export function lamps() {
  const rows = [];
  return {
    put(kind, x, y, z, gain = 1) {
      const { reach, hue, power, always } = kinds[kind];
      // A reach below nothing says that the hour does not count.
      rows.push(
        x,
        y,
        z,
        always ? -reach : reach,
        ...hue.map((c) => c * power * gain),
      );
    },
    get data() {
      return rows.length ? new Float32Array(rows) : null;
    },
  };
}
