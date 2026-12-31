import { plate } from "./plate.mjs";
import { stride } from "../plants/riparian.mjs";
import { coast } from "../reef/strand-shells.mjs";
// The metre-scale contact texture cannot locate the lip of an 8 cm stone.
// Index a continuous approximation of each beach pebble by half-metre cells.
// Adjacent cells share one transform. The shader fades to zero before the
// ellipsoid leaves its support, including on an edited, sloping shore.
export const columns = 256,
  radius = 2.65;
const pitch = 2;
// Half-metre cells along each side.
export const pebbleCells = (p) => [
  Math.ceil(p.width * pitch),
  Math.ceil(p.length * pitch),
];
export { coast };
export function pebbleIndex(s, packets, bank) {
  if (!coast(s)) return null;
  const p = plate(s),
    [across, along] = pebbleCells(p);
  // Links are packed four to a texel, limits two.
  const cells = new Array(across * along + ((across * along) % 2));
  const entries = [];
  let links = 0;
  // A negative link identifies the tiny stones that recede with the camera.
  function cover(x, z, extent, sign) {
    const reach = radius * extent;
    const x0 = Math.max(0, Math.floor((x + p.hx - reach) * pitch));
    const z0 = Math.max(0, Math.floor((z + p.hz - reach) * pitch));
    const x1 = Math.min(across - 1, Math.floor((x + p.hx + reach) * pitch));
    const z1 = Math.min(along - 1, Math.floor((z + p.hz + reach) * pitch));
    if (x1 < x0 || z1 < z0) return false;
    const address = sign * ((cells.length * 2 + entries.length) / 4);
    for (let b = z0; b <= z1; b++)
      for (let a = x0; a <= x1; a++) {
        const index = b * across + a;
        (cells[index] ??= []).push(address);
        links++;
      }
    return true;
  }
  for (const kind of [3, 4, 5]) {
    const m = packets[kind]?.matrices;
    if (!m) continue;
    // Same compressed minor axis as the three cobbles in reef.mjs.
    const minor = 0.5 * (0.78 + 0.12 * Math.cos(kind - 2));
    for (let i = 0; i < m.length; i += 16) {
      const x = m[i + 12],
        y = m[i + 13],
        z = m[i + 14];
      const axis = (k) => Math.hypot(m[i + k], m[i + k + 1], m[i + k + 2]);
      const w = axis(0),
        h = axis(4),
        d = axis(8);
      if (!(w > 0 && h > 0 && d > 0) || Math.abs(y - s.level) > 0.92 + 0.5 * h)
        continue;
      if (!cover(x, z, Math.max(0.5 * w, 0.48 * h, minor * d), 1)) continue;
      const add = (k, n, c) =>
        entries.push(m[i + k] / n, m[i + k + 1] / n, m[i + k + 2] / n, c);
      add(0, w * w * 0.5, x);
      add(4, h * h * 0.48, y);
      add(8, d * d * minor, z);
    }
  }
  const gravel = bank?.gravel;
  if (gravel) {
    // Invert the small shear, unequal radii and yaw used by waterline.js.
    const fract = (x) => x - Math.floor(x);
    const m = gravel.sites;
    for (let i = 0; i < m.length; i += stride) {
      const x = m[i],
        y = m[i + 1],
        z = m[i + 2],
        az = m[i + 3];
      const w = m[i + 4],
        h = m[i + 5],
        d = m[i + 6];
      if (!(w > 0 && h > 0 && d > 0) || Math.abs(y - s.level) > 0.92 + 0.61 * h)
        continue;
      if (!cover(x, z, Math.max(0.52 * w, 0.5 * d), -1)) continue;
      const c = Math.cos(az),
        a = Math.sin(az);
      const phase = fract(x * 0.389 + z * 4.156);
      const height = h * (0.87 + 0.35 * fract(17.37 * phase));
      const lean = 0.39 * phase - 0.2;
      entries.push(
        (2 * c) / w,
        (-2 * lean) / height,
        (2 * a) / w,
        x,
        0,
        1 / (0.46 * height),
        0,
        y,
        (-2 * a) / d,
        0,
        (2 * c) / d,
        z,
      );
    }
  }
  // Embed a thin inclined proxy below each shell. Its tilt follows the
  // same local shear as the renderer, leaving one side open to the sun.
  for (const kind of ["fans", "tellins"]) {
    const m = bank?.[kind]?.sites;
    if (!m) continue;
    const fan = kind === "fans";
    for (let i = 0; i < m.length; i += stride) {
      const x = m[i],
        z = m[i + 2],
        az = m[i + 3],
        w = m[i + 4],
        dx = m[i + 5],
        dz = m[i + 6];
      if (!(w > 0) || Math.abs(m[i + 1] - s.level) > 0.92 + 0.28 * w) continue;
      if (!cover(x, z, w * 0.55, -1)) continue;
      const c = Math.cos(az),
        a = Math.sin(az),
        rx = 0.5 * w,
        rz = (fan ? 0.389 : 0.316) * w;
      const ry = (fan ? 0.132 : 0.104) * w;
      const y = m[i + 1] + (0.081 + (m[i + 7] < 0 ? 0.032 : 0)) * w;
      entries.push(
        c / rx,
        0,
        a / rx,
        x,
        -dx / ry,
        1 / ry,
        -dz / ry,
        y,
        -a / rz,
        0,
        c / rz,
        z,
      );
    }
  }
  if (!entries.length) return null;
  // Two cells (offset, end) per RGBA32F texel, then three texels per
  // transform. Each pointer into that table fits in one component.
  const header = cells.length * 2;
  const needed = header + entries.length + links;
  const data = new Float32Array(
    Math.ceil(needed / (columns * 4 * 16)) * columns * 4 * 16,
  );
  data.set(entries, header);
  let offset = header + entries.length;
  for (let k = 0; k < cells.length; k++) {
    const list = cells[k];
    if (!list) continue;
    data[2 * k] = offset;
    for (const link of list) data[offset++] = link;
    data[2 * k + 1] = offset;
  }
  return data;
}
