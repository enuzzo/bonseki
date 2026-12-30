// Longitudinal cut through one tapering log. No tile, mirrored joints or
// screen-space repeating gradients. Work is done once per board in a worker.
const { sqrt, floor, exp, abs, min, max } = Math;
function generator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
function noiseSource(random) {
  const values = Float32Array.from(
    { length: 256 * 256 },
    () => random() * 2 - 1,
  );
  return (x, y) => {
    const i = floor(x),
      j = floor(y),
      dx = x - i,
      dy = y - j;
    const a = dx * dx * (3 - 2 * dx),
      b = dy * dy * (3 - 2 * dy);
    const l = i & 255,
      r = (i + 1) & 255,
      t = (j & 255) << 8,
      u = ((j + 1) & 255) << 8;
    const p = values[t + l] * (1 - a) + values[t + r] * a;
    const q = values[u + l] * (1 - a) + values[u + r] * a;
    return p + (q - p) * b;
  };
}

// A single irregular succession of years is shared by the entire trunk.
// Store the profiles at 8x resolution for smooth transitions across the fibre.
function seasons(rand, oak) {
  const n = 2048 * 8,
    tone = new Float32Array(n),
    vessels = new Float32Array(n);
  let group = 0,
    exposure = 0;
  for (let i = 0; i < n;) {
    group = group * 0.78 + rand() * 0.5 - 0.25;
    exposure = exposure * 0.88 + rand() * 12 - 6;
    const span = max(
      28,
      Math.round((oak ? 74 : 94) * (1 + group * 0.7 + rand() * 0.78 - 0.39)),
    );
    const darkness = (0.42 + rand() * 0.94) * (oak ? 1 : 0.66);
    const hue = rand() * 11 - 5.5;
    for (let k = 0; k < span && i < n; k++, i++) {
      const t = k / span;
      const early = exp(-(((t - 0.19) / (oak ? 0.144 : 0.215)) ** 2));
      const rim = exp(-(((t - 0.047) / 0.061) ** 2));
      const late = exp(-(((t - 0.72) / 0.28) ** 2));
      tone[i] = exposure + hue + darkness * (late * 11 - early * 25 + rim * 11);
      vessels[i] = oak ? 0.12 + 0.98 * early : 0.22 + 0.55 * (1 - t);
    }
  }
  return { tone, vessels };
}
export function boardPixels({
  kind = 7,
  seed = 0,
  cut = 0,
  width = 1920,
  height = 1152,
  swatch = false,
} = {}) {
  const oak = kind === 7,
    radial = cut === 1;
  const rand = generator(
    (oak ? 0x2d441254 : 0x42ae7191) ^ Math.imul(seed + 31, 0x632be5ab),
  );
  const field = noiseSource(rand),
    rings = seasons(rand, oak);
  const out = new Uint8ClampedArray(width * height * 4);
  const middle = 1152 * (0.33 + 0.36 * rand()),
    bend = rand() - 0.5;
  const flank = rand() > 0.5 ? 1 : -1;
  const sx = swatch ? 2.45 : 1920 / width,
    sy = swatch ? 2.45 : 1152 / height;
  const axis = new Float32Array(width),
    depth = new Float32Array(width),
    step = new Float32Array(width);
  for (let i = 0; i < width; i++) {
    const x = (i + 0.5) * sx + (swatch ? 820 : 0),
      u = (x - 960) / 960;
    axis[i] =
      middle +
      u * bend * 114 +
      field(x / 578, 1.3) * 39 +
      field(x / 149, 7.8) * 4;
    depth[i] = radial ? 17 : 155 + 68 * u * flank + 11 * field(x / 353, 4.12);
    step[i] = 1 + 0.034 * u * flank + 0.023 * field(x / 593, 22);
  }
  for (let j = 0, k = 0; j < height; j++) {
    const y = (j + 0.5) * sy + (swatch ? 220 : 0);
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) * sx + (swatch ? 820 : 0);
      // Faster fluctuations are progressively smaller. Vessels follow
      // the warped fibre, with a different probability in earlywood.
      const cloud = field(x / 580, y / 95);
      const curl = field(x / 218, y / 66);
      let v = (y - axis[i]) * step[i] + 14 * cloud + 7.5 * curl;
      v += field(x / 129, y / 28) * 2.1 + field(x / 55, y / 9) * 0.54;
      const grain = v + (radial ? 980 : 0),
        d = depth[i] + 1.65 * curl;
      const radius = sqrt(grain * grain + d * d);
      const idx = min(16382, radius * 8),
        a = floor(idx),
        b = idx - a;
      const p = rings.tone[a] * (1 - b) + rings.tone[a + 1] * b;
      const porous = rings.vessels[a] * (1 - b) + rings.vessels[a + 1] * b;
      const fibre = field(x / 38, grain * 0.47);
      const thin = field(x / 16, grain * 1.35);
      const pits = max(0, field(x / 8, grain * 1.53) + 0.25 * thin - 0.36);
      const face = abs(grain) / radius;
      const flash = max(
        0,
        field(x / 14, y / 2.5 + x * 0.009) + 0.26 * field(x / 35, y / 9) - 0.65,
      );
      const rays = flash * flash * face * face * (oak ? 202 : 44);
      const tint = 12 * cloud + 5 * curl + field(x / 410, v / 34) * 10;
      let l =
        128 +
        p +
        fibre * 10 +
        thin * 7 -
        pits * porous * 143 +
        rays +
        tint +
        (rand() - 0.5) * 12;
      if (!oak)
        l += 11 * field(x / 546, radius / 27) + 4 * field(x / 88, radius / 7);
      out[k++] = l + tint * 0.16;
      out[k++] = l;
      out[k++] = l - tint * 0.27;
      out[k++] = 255;
    }
  }
  return out;
}
