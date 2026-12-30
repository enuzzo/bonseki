// One tile of compacted limestone sand. The first three channels share the
// same grains: diffuse value, iron stain and height. Alpha stores the height
// of a second, sparse bed of shell chips, read at a much larger scale.
// All channels are linear so mipmaps integrate their surface coverage.
export const sedimentSize = 512;

export function sediment() {
  const size = sedimentSize;
  const tile = new Uint8Array(size * size * 4);
  let seed = 9841937;
  function roll() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  for (let k = 0; k < tile.length; k += 4) {
    tile[k] = 45 + 64 * roll();
    tile[k + 1] = 40 + 125 * roll();
    tile[k + 2] = 12 + 19 * roll();
  }

  function pour(amount, chips) {
    for (let i = 0; i < amount; i++) {
      const x = roll() * size;
      const z = roll() * size;
      const theta = roll() * Math.PI * 2;
      const ca = Math.cos(theta),
        sa = Math.sin(theta);
      const r = roll();
      const long = chips ? 1.33 + 5.2 * r * r : 1.04 + 3.9 * r ** 4;
      const wide = long * (0.45 + 0.51 * roll());
      const lean = roll() - 0.5;
      const shoulder = roll() * 0.62;
      const rare = roll();
      const stain = rare < 0.025 ? 0.88 : 0.14 + roll() * 0.53;
      const value = rare < 0.009 ? 27 + 45 * roll() : 120 + 130 * roll();
      const base = chips ? 96 + 155 * roll() : 35 + 74 * roll() + 26 * long;
      const pad = long * 1.25;
      for (let j = Math.ceil(z - pad); j <= z + pad; j++) {
        const row = (j & (size - 1)) * size;
        for (let l = Math.ceil(x - pad); l <= x + pad; l++) {
          const u = ((l - x) * ca + (j - z) * sa) / long;
          const v = ((j - z) * ca - (l - x) * sa) / wide;
          const a = u * u,
            b = v * v;
          if (a > 1 || b > 1) continue;
          // Blunt one corner, taper the other and cut a broken lip.
          const q = 1 - a - b * (1 + 0.6 * u * lean - shoulder * a);
          if (q <= 0 || (chips && u + 0.56 * v < -0.74)) continue;
          const profile = Math.sqrt(q);
          const k = (row + (l & (size - 1))) * 4;
          if (chips) {
            const h = base * (0.37 + 0.56 * profile + 0.14 * u * lean);
            tile[k + 3] = Math.max(tile[k + 3], h);
          } else {
            const h = base * (0.21 + 0.76 * profile + 0.23 * v * lean);
            if (h <= tile[k + 2]) continue;
            tile[k] = value * (0.55 + 0.45 * profile);
            tile[k + 1] = stain * 255;
            tile[k + 2] = Math.min(255, h);
          }
        }
      }
    }
  }
  pour(84000, false);
  pour(1170, true);
  return tile;
}
