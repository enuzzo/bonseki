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
  // An old lantern on the front of a house: the lane, the door and two floors.
  street: { reach: 11, hue: [1, 0.55, 0.25], power: 4.8 },
  // An old sodium lamp of a side street: a pool of orange, and night beyond it.
  sodium: { reach: 17, hue: [1, 0.47, 0.1], power: 78 },
  // A bulb in a bowl of glass beside a door.
  porch: { reach: 5, hue: [1, 0.62, 0.3], power: 1.1 },
  // On a pole beside the line, whiter.
  platform: { reach: 7, hue: [1, 0.74, 0.44], power: 3.5 },
  // Under the coping of a harbour wall, raking the rocks and the slipway: white.
  flood: { reach: 9.9, hue: [0.95, 0.98, 0.86], power: 6.5 },
  // A string of bulbs over the tables of a terrace, as one light.
  festoon: { reach: 7.5, hue: [1, 0.69, 0.4], power: 2.6 },
  // A bulb inside a cellar that opens on the quay.
  cellar: { reach: 5, hue: [1, 0.72, 0.36], power: 3 },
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
