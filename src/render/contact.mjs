import { plate } from "../land/plate.mjs";
import { plateOf } from "./ground-ray.mjs";
// Orthographic footprint on the actual plate. Broad sky occlusion and
// narrow contact share the same R8 grid. No camera dependence, no wrapping.
export function contactField(side = 1024, p = plate()) {
  const [size, rows] = p.map(side);
  const pitch = size / p.width,
    rise = rows / p.length;
  const data = new Uint8Array(size * rows);
  function put(x, z, radius, opacity, rz = radius, angle = 0) {
    if (!(radius > 0 && rz > 0 && opacity > 0)) return;
    const u = (p.hx + x) * pitch - 0.5,
      v = (p.hz + z) * rise - 0.5;
    const sx = Math.max(1.35, radius * pitch),
      sz = Math.max(1.35, rz * pitch);
    const reach = Math.max(sx, sz);
    const x0 = Math.max(0, Math.ceil(u - reach));
    const x1 = Math.min(size - 1, Math.floor(u + reach));
    const y0 = Math.max(0, Math.ceil(v - reach));
    const y1 = Math.min(rows - 1, Math.floor(v + reach));
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const xx = c / sx,
      xz = -s / sx,
      zx = s / sz,
      zz = c / sz;
    const strength = Math.min(1, opacity);
    for (let j = y0; j <= y1; j++) {
      let a = xx * (x0 - u) + xz * (j - v);
      let b = zx * (x0 - u) + zz * (j - v);
      let k = j * size + x0;
      for (let i = x0; i <= x1; i++, k++, a += xx, b += zx) {
        const d = 1 - a * a - b * b;
        if (d > 0) data[k] += Math.round((255 - data[k]) * strength * d * d);
      }
    }
  }
  const at = (x, z) =>
    data[Math.floor(pitch * (p.hx + x)) + size * Math.floor(rise * (p.hz + z))];
  return { data, size, rows, put, at };
}

// Preserve the R8 field exactly in the first component. Only a shopping
// street adds GBA for the three colours reaching the pavement. Positions
// are in each lot's local frame until its last placement and rotation.
export function poolColours(luma, district, ways, known, bed) {
  const p = plateOf(bed),
    [size, rows] = p.map(256),
    pitch = size / p.width;
  const data = new Uint8Array(size * rows * 4);
  if (luma) for (let i = 0; i < luma.length; i++) data[i * 4] = luma[i];
  const { max, min, sqrt, cos, sin, ceil, floor, round, PI } = Math;
  function project(sources, h) {
    if (!sources) return;
    const a = ((h?.angle ?? 0) * PI) / 180,
      c = cos(a),
      s = sin(a);
    for (const [u, height, v, r, g, b, inverse] of sources) {
      const x = (h?.x ?? 0) + c * u + s * v,
        z = (h?.z ?? 0) - s * u + c * v;
      // A shop light belongs to this floor. A pole is already surveyed
      // in world space. Keep the lamp off the ocean and the roof out of it.
      const y = h ? height + h.base - bed(x, z) : height - bed(x, z);
      if (y > (h ? 4.7 : 5.6) || y <= 0) continue;
      const radius = 1 / sqrt(inverse);
      const span = 0.86 * radius + 0.57;
      const ax = (p.hx + x) * pitch - 0.5,
        az = (p.hz + z) * pitch - 0.5;
      const x0 = max(0, ceil(ax - span * pitch)),
        x1 = min(size - 1, floor(ax + span * pitch));
      const z0 = max(0, ceil(az - span * pitch)),
        z1 = min(rows - 1, floor(az + span * pitch));
      const scale = min(0.437, 0.159 + 0.098 * y) * (0.5 + min(1.47, 0.76 * y));
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const d = ((i - ax) ** 2 + (j - az) ** 2) / (pitch * pitch);
          const edge = 1 - d / (span * span);
          if (edge <= 0) continue;
          const weight = (scale * edge * edge) / (0.632 + 0.69 * y * y + d);
          const k = (i + j * size) * 4;
          data[k + 1] += round((255 - data[k + 1]) * min(1, r * weight));
          data[k + 2] += round((255 - data[k + 2]) * min(1, g * weight));
          data[k + 3] += round((255 - data[k + 3]) * min(1, b * weight));
        }
    }
  }
  for (const { h, y, mesh } of district) {
    if (!h.shop) continue;
    project(mesh ? mesh.fixtures : known?.fixtures?.[h.id], { ...h, base: y });
  }
  project(ways.cached ? known?.ways?.fixtures : ways.mesh?.fixtures);
  return data;
}

// The lower ten metres above water, in horizontal cells about 2/3 m wide.
// Street fixtures are already in world space. Keep this sparse in time:
// the worker rebuilds the field with the lamps, not with the camera.
export const glowSize = 96,
  glowLayers = 20;
export const glowMap = (p) => p.map(glowSize, 192);
export function streetGlow(sources, sea, p = plate()) {
  if (!sources?.length) return;
  const [size, rows] = glowMap(p);
  const pitch = size / p.width,
    stride = size * rows;
  // Bottom half stores incident RGB, top half its first moment.
  const height = glowLayers / 2,
    step = stride * height * 4;
  const values = new Float32Array(2 * step);
  const { max, min, sqrt, ceil, floor, round } = Math;
  const lo = (n) => max(0, ceil(n)),
    hi = (n, count) => min(count - 1, floor(n));
  for (const [x, y, z, red, green, blue, inv] of sources) {
    const R = 1 / sqrt(inv);
    const h = y - sea - 0.5;
    const ax = (p.hx + x) * pitch - 0.5,
      az = (p.hz + z) * pitch - 0.5;
    const x0 = lo(ax - pitch * R),
      x1 = hi(ax + pitch * R, size);
    const z0 = lo(az - pitch * R),
      z1 = hi(az + pitch * R, rows);
    const y0 = lo(h - R),
      y1 = min(height - 1, floor(h + R));
    for (let k = y0; k <= y1; k++) {
      const dh = h - k;
      for (let j = z0; j <= z1; j++) {
        const d = dh * dh + ((az - j) / pitch) ** 2;
        for (let i = x0; i <= x1; i++) {
          const dist = d + ((ax - i) / pitch) ** 2,
            f = 1 - dist * inv;
          if (f <= 0) continue;
          const weight = (0.69 * f * f) / (1.31 + dist);
          const n = 4 * (i + j * size + k * stride);
          values[n] += red * weight;
          values[n + 1] += green * weight;
          values[n + 2] += blue * weight;
          const dose = ((red + green + blue) * weight) / sqrt(0.096 + dist);
          values[n + step] += (dose * (ax - i)) / pitch;
          values[n + step + 1] += dose * dh;
          values[n + step + 2] += (dose * (az - j)) / pitch;
        }
      }
    }
  }
  const bytes = new Uint8Array(values.length);
  for (let n = 0; n < step; n += 4) {
    const sum = values[n] + values[n + 1] + values[n + 2];
    if (!sum) {
      bytes[n + step] = bytes[n + step + 1] = bytes[n + step + 2] = 128;
      continue;
    }
    const k = 255 / max(1.38, values[n], values[n + 1], values[n + 2]);
    for (let i = 0; i < 3; i++) {
      bytes[n + i] = round(k * values[n + i]);
      bytes[n + step + i] = round(128 + (127 * values[n + step + i]) / sum);
    }
  }
  return bytes;
}
