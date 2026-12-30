// Tileable band-pass growth on a torus. Two diffusion radii compete.
// Compute once on first use, then use the filtered result at every scale.
// The four channels share one sampler. No source artwork or per-frame CPU.
export const skinSide = 128;
// Calices adapted from relief in Vita Ignota, src/aquarium/coral.ts.
// Copyright (c) 2026 Netmilk Studio. MIT. Store the profile, including
// the central pore and its twelve septa, in the existing blue channel.
const bell = (x) => Math.exp(-x * x);
function calices(u, v, grain, cups) {
  const tau = Math.PI * 2;
  const y = v * 6 + 0.19 * Math.sin(tau * u * 2);
  const x = u * 6 + 0.17 * Math.cos(tau * v * 2);
  // Stagger the centres and vary their diameters. Use the nearest
  // scaled cup across the tile seam to avoid a cut through the septa.
  let d = 10,
    dx = 0,
    dy = 0,
    phase = 0;
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    const col = x + 0.5 * (j & 1);
    for (let i = Math.floor(col) - 1; i <= Math.floor(col) + 1; i++) {
      const k = 4 * (((j + 6) % 6) * 6 + ((i + 6) % 6));
      const a = col - i - 0.24 - 0.52 * cups[k],
        b = y - j - 0.24 - 0.52 * cups[k + 1];
      const r = (a * a + b * b) * (0.69 + 0.94 * cups[k + 2]);
      if (r < d) {
        d = r;
        dx = a;
        dy = b;
        phase = tau * cups[k + 3];
      }
    }
  }
  const angle = Math.atan2(dx, dy) + phase;
  const radius = Math.sqrt(d) * (1 + 0.12 * Math.cos(5 * angle));
  const tooth = (0.5 + 0.5 * Math.cos(12 * angle)) ** 3;
  const relief =
    0.43 * bell((radius - 0.23) / 0.064) +
    0.47 * tooth * bell((radius - 0.29) / 0.16) -
    0.51 * bell(radius / 0.12) -
    0.13 * bell((radius - 0.4) / 0.066) +
    0.25 * grain;
  return Math.min(255, Math.max(8, Math.round(119 + 155 * relief)));
}
export function reefSkin(seed = 15903) {
  const N = skinSide,
    mask = N - 1,
    n = N * N;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const a = Float32Array.from({ length: n }, () => random() * 2 - 1),
    inside = new Float32Array(n),
    far = new Float32Array(n),
    temp = new Float32Array(n);
  function blur(src, dst) {
    // A separable binomial low pass. Transpose for the second axis.
    for (let i = 0; i < n; i += N)
      for (let x = 0; x < N; x++) {
        temp[x * N + i / N] =
          (src[i + ((x - 2) & mask)] +
            4 * src[i + ((x - 1) & mask)] +
            6 * src[i + x] +
            4 * src[i + ((x + 1) & mask)] +
            src[i + ((x + 2) & mask)]) *
          0.0625;
      }
    for (let i = 0; i < n; i += N)
      for (let x = 0; x < N; x++) {
        dst[x * N + i / N] =
          (temp[i + ((x - 2) & mask)] +
            4 * temp[i + ((x - 1) & mask)] +
            6 * temp[i + x] +
            4 * temp[i + ((x + 1) & mask)] +
            temp[i + ((x + 2) & mask)]) *
          0.0625;
      }
  }
  for (let t = 0; t < 12; t++) {
    blur(a, inside);
    blur(inside, far);
    blur(far, far);
    for (let i = 0; i < n; i++) {
      const v = (inside[i] - far[i]) * 3.6;
      a[i] = v / Math.sqrt(0.32 + v * v);
    }
  }
  // Use two effective radii for the walls. The amount by which the
  // neighbours rise above the valley floor approximates local occlusion.
  // Bake it into alpha just once, using the same periodic neighbourhood.
  blur(a, inside);
  blur(inside, far);
  // Uneven apertures. The closest two centres control the reticulated
  // tissue. The other channels describe the massive and branching forms.
  const cells = 16,
    size = N / cells,
    seeds = Float32Array.from(
      { length: cells * cells * 2 },
      () => 0.24 + 0.52 * random(),
    );
  const pixels = new Uint8Array(n * 4);
  const cups = Float32Array.from({ length: 6 * 6 * 4 }, random);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      // Short crossbars rise on either side of each radial filament.
      // Both warps are periodic to keep the reticulum continuous.
      const u =
        x / size +
        0.41 *
          Math.sin(
            (4 * Math.PI * y) / N + 0.81 * Math.cos((6 * Math.PI * x) / N),
          );
      const v =
        y / size -
        0.72 *
          Math.abs(
            Math.sin(
              0.5 * Math.PI * u + 0.44 * Math.cos((4 * Math.PI * y) / N),
            ),
          );
      let r = 10,
        s = 10;
      for (let k = Math.floor(v) - 1; k <= Math.floor(v) + 1; k++)
        for (let j = Math.floor(u) - 1; j <= Math.floor(u) + 1; j++) {
          const index = 2 * ((k & (cells - 1)) * cells + (j & (cells - 1)));
          const d =
            (j + seeds[index] - u) ** 2 + (k + seeds[index + 1] - v) ** 2;
          if (d < r) {
            s = r;
            r = d;
          } else if (d < s) s = d;
        }
      pixels[i * 4] = Math.round(127.5 * (1 + 0.22 * a[i] + 0.78 * inside[i]));
      pixels[i * 4 + 1] = Math.min(
        255,
        Math.round((Math.sqrt(s) - Math.sqrt(r)) * 291),
      );
      pixels[i * 4 + 2] = calices(x / N, y / N, random() - 0.5, cups);
      pixels[i * 4 + 3] = Math.max(
        0,
        Math.min(255, Math.round(255 * (far[i] - a[i]) * 1.18)),
      );
    }
  return pixels;
}
