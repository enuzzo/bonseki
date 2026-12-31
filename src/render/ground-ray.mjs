import { plate } from "../land/plate.mjs";
// Nearest intersection with the height grid of a plate. Visit cells along
// the projected ray in front-to-back order. A cell consists of two planes,
// separated by the actual diagonal used by PlaneGeometry, even at a bank.
// Heights may change on every drag. There is no spatial index to rebuild.
const { abs, max, min, floor, sign } = Math;
const eps = 1e-8;
export const plateOf = (at) => at.plate ?? plate();
export function meshHeight(read, p = plate()) {
  const { pitch: step, hx, hz, nx } = p;
  const lastX = nx - 1,
    lastZ = p.nz - 1;
  // The ground knows its plate, so whoever stands on it can ask for the edge.
  return Object.assign(height, { plate: p });
  function height(x, z) {
    const u = max(0, min(lastX, (x + hx) / step)),
      v = max(0, min(lastZ, (z + hz) / step));
    const i = min(floor(u), lastX - 1),
      j = min(floor(v), lastZ - 1),
      a = u - i,
      b = v - j;
    const k = j * nx + i;
    return a + b <= 1
      ? read(k) * (1 - a - b) + read(k + 1) * a + read(k + nx) * b
      : read(k + nx + 1) * (a + b - 1) +
          read(k + 1) * (1 - b) +
          read(k + nx) * (1 - a);
  }
}
// The same for ground whose plate can be laid again under a running scene.
export function liveHeight(read, which) {
  let p, at;
  const height = (x, z) => {
    if (p !== which()) at = meshHeight(read, (p = which()));
    return at(x, z);
  };
  return Object.defineProperty(height, "plate", { get: which });
}
export function hitGround({ origin: o, direction: d }, read, p = plate()) {
  const { pitch: step, hx, hz, nx } = p;
  const cellsX = nx - 1,
    cellsZ = p.nz - 1;
  let entry = 0,
    limit = Infinity;
  for (const [key, edge] of [
    ["x", hx],
    ["z", hz],
  ]) {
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
  const cell = (v, edge, count) =>
    max(0, min(count - 1, floor((v + edge) / step)));
  const sx = abs(d.x) < eps ? 0 : sign(d.x),
    sz = abs(d.z) < eps ? 0 : sign(d.z);
  let i = cell(o.x + entry * d.x, hx, cellsX),
    j = cell(o.z + entry * d.z, hz, cellsZ);
  const dx = sx ? abs(step / d.x) : Infinity,
    dz = sz ? abs(step / d.z) : Infinity;
  let tx = sx ? ((i + (sx > 0 ? 1 : 0)) * step - hx - o.x) / d.x : Infinity;
  let tz = sz ? ((j + (sz > 0 ? 1 : 0)) * step - hz - o.z) / d.z : Infinity;
  const ux = d.x / step,
    vz = d.z / step;
  while (i >= 0 && i < cellsX && j >= 0 && j < cellsZ && entry <= limit + eps) {
    const exit = min(tx, tz, limit);
    const k = j * nx + i,
      a = read(k),
      b = read(k + 1),
      c = read(k + nx),
      e = read(k + nx + 1);
    const y0 = o.y + d.y * entry,
      y1 = o.y + d.y * exit;
    if (
      !Number.isFinite(exit) ||
      (min(y0, y1) <= max(a, b, c, e) + eps &&
        max(y0, y1) >= min(a, b, c, e) - eps)
    ) {
      const u = (o.x + hx) / step - i,
        v = (o.z + hz) / step - j;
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
