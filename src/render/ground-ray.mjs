// Nearest intersection with the 161 x 161 height grid. Visit cells along
// the projected ray in front-to-back order. A cell consists of two planes,
// separated by the actual diagonal used by PlaneGeometry, even at a bank.
// Heights may change on every drag. There is no spatial index to rebuild.
const { abs, max, min, floor, sign } = Math;
const step = 0.4,
  edge = 32,
  eps = 1e-8;
export function meshHeight(read) {
  return (x, z) => {
    const u = max(0, min(160, (x + edge) / step)),
      v = max(0, min(160, (z + edge) / step));
    const i = min(floor(u), 159),
      j = min(floor(v), 159),
      a = u - i,
      b = v - j;
    const k = j * 161 + i;
    return a + b <= 1
      ? read(k) * (1 - a - b) + read(k + 1) * a + read(k + 161) * b
      : read(k + 162) * (a + b - 1) +
          read(k + 1) * (1 - b) +
          read(k + 161) * (1 - a);
  };
}
export function hitGround({ origin: o, direction: d }, read) {
  let entry = 0,
    limit = Infinity;
  for (const key of ["x", "z"]) {
    if (abs(d[key]) < eps) {
      if (abs(o[key]) > edge + eps) return null;
      continue;
    }
    const a = (-edge - o[key]) / d[key],
      b = (edge - o[key]) / d[key];
    entry = max(entry, min(a, b));
    limit = min(limit, max(a, b));
  }
  if (entry > limit + eps) return null;
  const isi = (v) => max(0, min(159, floor((v + edge) / step)));
  const sx = abs(d.x) < eps ? 0 : sign(d.x),
    sz = abs(d.z) < eps ? 0 : sign(d.z);
  let i = isi(o.x + entry * d.x),
    j = isi(o.z + entry * d.z);
  const dx = sx ? abs(step / d.x) : Infinity,
    dz = sz ? abs(step / d.z) : Infinity;
  let tx = sx ? ((i + (sx > 0 ? 1 : 0)) * step - edge - o.x) / d.x : Infinity;
  let tz = sz ? ((j + (sz > 0 ? 1 : 0)) * step - edge - o.z) / d.z : Infinity;
  const ux = d.x / step,
    vz = d.z / step;
  while (i >= 0 && i < 160 && j >= 0 && j < 160 && entry <= limit + eps) {
    const exit = min(tx, tz, limit);
    const k = j * 161 + i,
      a = read(k),
      b = read(k + 1),
      c = read(k + 161),
      e = read(k + 162);
    const y0 = o.y + d.y * entry,
      y1 = o.y + d.y * exit;
    if (
      !Number.isFinite(exit) ||
      (min(y0, y1) <= max(a, b, c, e) + eps &&
        max(y0, y1) >= min(a, b, c, e) - eps)
    ) {
      const u = (o.x + edge) / step - i,
        v = (o.z + edge) / step - j;
      let nearest = Infinity;
      for (let lower = 0; lower < 2; lower++) {
        const da = lower ? e - c : b - a,
          db = lower ? e - b : c - a;
        const denom = d.y - da * ux - db * vz;
        if (denom >= -eps) continue;
        const intercept = lower ? e - da - db : a;
        const t = (intercept + da * u + db * v - o.y) / denom;
        if (t < entry - eps || t > exit + eps || t >= nearest) continue;
        const diagonal = u + v + t * (ux + vz);
        if (lower ? diagonal >= 1 - eps : diagonal <= 1 + eps) nearest = t;
      }
      if (Number.isFinite(nearest)) return nearest;
    }
    if (!Number.isFinite(exit) || exit >= limit) break;
    const stepX = tx <= tz + eps,
      stepZ = tz <= tx + eps;
    entry = exit;
    if (stepX) {
      i += sx;
      tx += dx;
    }
    if (stepZ) {
      j += sz;
      tz += dz;
    }
  }
  return null;
}
