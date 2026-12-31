import { plate } from "../land/plate.mjs";
// Depth-integrated potential flow. Face flux = conductance * head difference.
// The +Z reservoir feeds the -Z outlet. No flux through land or the two sides.
// Only terrain changes cost a solve. Units: metres, seconds.
export function current(bed, p = plate()) {
  const { nx: n, nz: rows, pitch: dx, size: N } = p,
    h = Float64Array.from(bed, (v) => Math.max(0, -v));
  const head = new Float64Array(N),
    east = new Float64Array(N),
    south = new Float64Array(N);
  const result = new Float32Array(4 * N),
    active = [];
  // Approximate metric distance to solid banks (not inlet or outlet).
  // Apply drag to face conductance BEFORE the solve, so discharge is conserved.
  const bank = Float32Array.from(h, (v, i) =>
    v ? Math.min((i % n) + 0.5, n - 0.5 - (i % n)) * dx : 0,
  );
  for (const sign of [1, -1]) {
    for (let j = 0; j < N; j++) {
      const i = sign === 1 ? j : N - 1 - j,
        prev = i - sign * n;
      const left = i % n > 0,
        right = i % n < n - 1;
      if (sign === 1 ? left : right)
        bank[i] = Math.min(bank[i], bank[i - sign] + dx);
      if (prev >= 0 && prev < N) {
        bank[i] = Math.min(bank[i], bank[prev] + dx);
        if (left) bank[i] = Math.min(bank[i], bank[prev - 1] + dx * Math.SQRT2);
        if (right)
          bank[i] = Math.min(bank[i], bank[prev + 1] + dx * Math.SQRT2);
      }
    }
  }
  const permeability = Float64Array.from(h, (depth, i) => {
    const wet = Math.max(0, bank[i] - 0.5 * dx);
    const drag = 0.1 + 0.9 * (1 - Math.exp(-wet / 1.76));
    return depth * drag * (0.54 + (0.82 * depth) / (depth + 1.6));
  });
  const face = (a, b) => (a * b > 0 ? (2 * a * b) / (a + b) : 0);
  for (let i = 0; i < N; i++) {
    if (!h[i]) continue;
    head[i] = Math.floor(i / n) * dx;
    if (i % n !== n - 1) east[i] = face(permeability[i], permeability[i + 1]);
    if (i < N - n) south[i] = face(permeability[i], permeability[i + n]);
    if (i >= n && i < N - n) active.push(i);
  }
  // SOR on the wet network, with fixed heads at both open ends.
  let residual = 0,
    steps = 0;
  for (; steps < 1300; steps++) {
    residual = 0;
    for (let k = 0; k < active.length; k++) {
      const i = active[k],
        e = east[i],
        w = east[i - 1],
        s = south[i],
        a = south[i - n],
        sum = e + w + s + a;
      if (!sum) continue;
      const d =
        (e * head[i + 1] +
          w * head[i - 1] +
          s * head[i + n] +
          a * head[i - n]) /
          sum -
        head[i];
      residual = Math.max(residual, Math.abs(d));
      head[i] += 1.948 * d;
    }
    if (residual < 0.000015) break;
  }
  let minQ = Infinity,
    maxQ = 0;
  for (let j = 0; j < rows; j++) {
    let q = 0;
    for (let k = 0; k < n; k++) {
      const i = j * n + k;
      if (!h[i]) continue;
      const e = east[i] ? (head[i] - head[i + 1]) * east[i] : 0,
        w = k && east[i - 1] ? (head[i - 1] - head[i]) * east[i - 1] : 0;
      const s = south[i] ? (head[i] - head[i + n]) * south[i] : 0,
        a = j && south[i - n] ? (head[i - n] - head[i]) * south[i - n] : 0;
      q -= s;
      const x = (e + w) / (2 * h[i] * dx),
        z = (s + a) / ((j && j < rows - 1 ? 2 : 1) * h[i] * dx);
      result.set([x, z, bank[i], h[i]], 4 * i);
    }
    if (j < rows - 1) {
      minQ = Math.min(minQ, q);
      maxQ = Math.max(maxQ, q);
    }
  }
  return { result, minQ, maxQ, steps, residual };
}
