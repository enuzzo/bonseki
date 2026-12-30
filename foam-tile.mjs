// A square spans about 21 cm at the closest scale. All lengths here are
// texels. Keep the cap at the opposite edge when wrapping the sheet.
const width = 256;
const area = width * width;
const index = (x, y) => ((y & 255) << 8) | (x & 255);
const clamp = (x) => Math.min(1, Math.max(0, x));

// Two layers for the surf. The first is a collection of separate caps
// packed largest first. The second is the mesh of films under pressure,
// where neighbouring caps share a wall. Both are sampled in metres.
export function foamTile() {
  let seed = 6205;
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 8) / 16777216;
  }
  const pixels = new Uint8Array(area * 8);
  const gap = new Float32Array(area).fill(20);
  // Place centres on texels and keep the exact local distance to the
  // nearest skin. Only distances up to the next maximum radius matter.
  for (const [limit, low, count] of [
    [12, 5, 320],
    [5, 2.4, 950],
    [2.5, 1.1, 3900],
    [1.2, 0.7, 10900],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = Math.floor(next() * width),
        y = Math.floor(next() * width);
      const r = Math.min(gap[index(x, y)] - 0.1, low + (limit - low) * next());
      if (r < low) continue;
      const extent = Math.ceil(r + limit + 0.1);
      const sheen = 0.43 + 0.57 * next();
      for (let j = -extent; j <= extent; j++)
        for (let k = -extent; k <= extent; k++) {
          const cell = index(x + k, y + j);
          const length = Math.sqrt(j * j + k * k);
          const d = length - r;
          if (d >= gap[cell]) continue;
          gap[cell] = d;
          if (d > 1.1) continue;
          const address = cell * 4;
          // Pale skin, clear centre. GB give the horizontal direction
          // of the normal, A the specular weight of this particular cap.
          const rim = clamp(1 + d / (0.55 + 0.12 * r));
          const a = Math.max(1, r);
          pixels[address] = Math.round(255 * rim);
          pixels[address + 1] = Math.round(255 * clamp(0.5 + (0.5 * k) / a));
          pixels[address + 2] = Math.round(255 * clamp(0.5 + (0.5 * j) / a));
          pixels[address + 3] = Math.round(255 * sheen * clamp(0.65 - d));
        }
    }
  }
  for (let i = 0; i < area; i++)
    if (gap[i] > 1.1) {
      pixels[i * 4] = 255;
      pixels[i * 4 + 1] = pixels[i * 4 + 2] = 128;
    }
  const nearest = gap.fill(Infinity);
  const second = new Float32Array(area).fill(Infinity);
  const wall = new Float32Array(area);
  const id = new Float32Array(area);
  const dim = width / 8;
  // Additively weighted cells with a different wall thickness at each
  // meeting. At the nearest two distances only drawn arcs are needed.
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 8; k++) {
      const x = (k + 0.1 + 0.8 * next()) * dim,
        y = (j + 0.1 + 0.8 * next()) * dim;
      const weight = next() * 0.42 * dim,
        shade = next();
      const a = Math.floor(x),
        b = Math.floor(y);
      for (let z = b - 2 * dim; z <= b + 2 * dim; z++)
        for (let u = a - 2 * dim; u <= a + 2 * dim; u++) {
          const key = index(u, z);
          const d = Math.sqrt((u - x) ** 2 + (z - y) ** 2) - weight;
          if (d < nearest[key]) {
            second[key] = nearest[key];
            nearest[key] = d;
            wall[key] = shade;
            id[key] = weight;
          } else if (d < second[key]) second[key] = d;
        }
    }
  for (let i = 0; i < area; i++) {
    const p = 4 * i;
    const l = 4 * area + p;
    const edge = (second[i] - nearest[i]) / dim;
    pixels[l] = Math.round(255 * clamp(edge));
    pixels[l + 1] = Math.round(255 * wall[i]);
    pixels[l + 2] = Math.round(255 * clamp((nearest[i] + id[i]) / dim));
    pixels[l + 3] = Math.round(255 * clamp(1.34 - 12 * edge));
  }
  return pixels;
}
