// The lamps that come with objects and plants: where they stand, how far they
// reach in metres, their colour and strength. src/render/lamps.js lights them.
export const LAMP = 7;
const warm = [1, 0.56, 0.24],
  candle = [1, 0.43, 0.13],
  flame = [1, 0.36, 0.08],
  // Logs and not one candle: under a blue sky a deeper red turns the sand pink.
  blaze = [1, 0.6, 0.17];
const kinds = {
  // A spot in the soil, aimed at what stands behind it.
  spot: { reach: 3.4, hue: warm, power: 0.85 },
  // Under a nosing: enough to see the rock beside the steps.
  step: { reach: 2.6, hue: warm, power: 0.2 },
  lantern: { reach: 2.2, hue: candle, power: 0.2 },
  // In a cave it is always night: these burn at every hour.
  den: { reach: 8.5, hue: [1, 0.5, 0.17], power: 2.4, always: true },
  candles: { reach: 4.5, hue: candle, power: 1.1, always: true },
  hearth: { reach: 7, hue: blaze, power: 3.2, always: true },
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
// What burns wherever it is set down: which lamp, and how high above its foot.
export const burning = {
  hand_lantern: ["den", 0.24],
  table: ["candles", 1.5, 0.75],
  candles: ["candles", 0.3],
  hearth: ["hearth", 0.45],
  tarpot: ["hearth", 0.3, 0.3],
};
// The light all of them together bring to a point in the air, for what is no surface:
// falling water, which passes it on in every direction.
export function gathered(rows) {
  if (!rows?.length) return undefined;
  return (x, y, z) => {
    const sum = [0, 0, 0];
    for (let i = 0; i < rows.length; i += LAMP) {
      // Only what burns at every hour: the water is told once, not by the clock.
      if (rows[i + 3] > 0) continue;
      const far =
          (rows[i] - x) ** 2 + (rows[i + 1] - y) ** 2 + (rows[i + 2] - z) ** 2,
        fade = Math.max(0, 1 - far / (1.3 * rows[i + 3]) ** 2);
      for (let k = 0; k < 3; k++)
        sum[k] += (1.1 * rows[i + 4 + k] * fade * fade) / (far + 2);
    }
    return sum;
  };
}
export function lamps() {
  const rows = [];
  return {
    // `outside`: under the open sky even these wait for the dusk.
    put(kind, x, y, z, gain = 1, outside = false) {
      const { reach, hue, power, always } = kinds[kind];
      // A reach below nothing says that the hour does not count.
      rows.push(
        x,
        y,
        z,
        always && !outside ? -reach : reach,
        ...hue.map((c) => c * power * gain),
      );
    },
    get data() {
      return rows.length ? new Float32Array(rows) : null;
    },
  };
}
