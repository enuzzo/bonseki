// Size-sorted gravel smaller than individually instanced stones. Values in
// memory are colour, mineral tint, height and fraction covered. Modulo on
// every footprint keeps the periodic boundary continuous across the cut.
export function shingle(size = 512) {
  const pitch = size / 4.5;
  const data = new Uint8Array(size * size * 4);
  let seed = 3391;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 43 + 50 * random();
    data[i + 1] = 102 + 118 * random();
    data[i + 2] = 8 * random();
  }
  for (let n = 0; n < 26800; n++) {
    const x = random() * size,
      z = random() * size;
    const lens = random();
    const length =
      pitch * (n < 23200 ? 0.012 + 0.016 * lens : 0.021 + 0.063 * lens * lens);
    const thick = length * (0.47 + 0.48 * random());
    const angle =
      Math.PI * (random() - 0.5) + 0.46 * Math.cos((z / size) * 2 * Math.PI);
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const lobe = random() - 0.5;
    const tint = random(),
      shade = 0.25 + 0.64 * random();
    const high = (length / pitch) * (0.45 + 0.53 * random());
    const top = 5 + 2650 * high;
    const radius = length * 1.12;
    const x0 = Math.ceil(x - radius),
      x1 = Math.floor(x + radius);
    const z0 = Math.ceil(z - radius),
      z1 = Math.floor(z + radius);
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const a = ((i - x) * c + (j - z) * s) / length,
          b = (c * (j - z) - s * (i - x)) / thick;
        // The soft superellipse gives each grain its own convex broken edge.
        const m = a * a + b * b * (1 + 0.4 * a * lobe) - 0.48 * a * a * b * b;
        if (m >= 1 || Math.abs(a) > 1 || Math.abs(b) > 1.12) continue;
        const h = Math.sqrt(1 - m);
        const k = 4 * (((i + size) % size) + size * ((j + size) % size));
        const H = top * (0.31 + 0.69 * h);
        if (data[k + 2] >= H) continue;
        data[k] = Math.min(
          255,
          255 * shade * (0.5 + 0.52 * h + 0.13 * a * lobe),
        );
        data[k + 1] = tint * 255;
        data[k + 2] = Math.min(254, H);
        data[k + 3] = Math.min(255, 205 + length * 4);
      }
  }
  return data;
}
