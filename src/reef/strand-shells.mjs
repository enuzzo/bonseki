import { plate } from "../land/plate.mjs";
import { highPoint } from "./valve-profile.mjs";
import { hashCell, groundNoise } from "../land/landform.mjs";
const { abs, cos, sin, min, max, floor, hypot } = Math;
const scallops = [
  0xe3aa83, 0xc5654d, 0xaf625e, 0x964150, 0xce9978, 0xf5cbb0, 0xe5a099,
  0xc19884,
];
const clams = [
  0xd4bea8, 0xf2d89e, 0xe5b69a, 0xe7d5c0, 0xc19983, 0xdfd7cf, 0xab858a,
  0xcba599,
];
export const coast = (s) => s.type < 2 && s.bed < 2;

// Local obstacles, including valves that already occupy this deposit. The
// extra 10 cm on each side cover the largest search radius of a new shell.
function obstacles(built, gravel, p) {
  const across = Math.ceil(p.width),
    along = Math.ceil(p.length);
  const cells = new Array(across * along);
  function put(x, z, r) {
    const from = max(0, floor(x + p.hx - 0.1 - r)),
      to = min(across - 1, floor(x + p.hx + 0.1 + r));
    const a = max(0, floor(z + p.hz - 0.1 - r)),
      b = min(along - 1, floor(z + p.hz + 0.1 + r));
    for (let i = from; i <= to; i++)
      for (let j = a; j <= b; j++) (cells[i + across * j] ??= []).push(x, z, r);
  }
  for (const kind of [0, 3, 4, 5, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
    for (const [m] of built?.[kind] ?? []) {
      const e = m.elements;
      const w = max(hypot(e[0], e[1], e[2]), hypot(e[8], e[9], e[10]));
      if (e[13] < -1 - w || e[13] > 1 + w) continue;
      put(e[12], e[14], w * (kind === 12 ? 0.21 : 0.58));
    }
  }
  const m = gravel.sites;
  for (let i = 0; i < m.length; i += 8) put(m[i], m[i + 2], 0.54 * m[i + 4]);
  function occupied(x, z, r) {
    const a = cells[floor(x + p.hx) + across * floor(z + p.hz)];
    if (!a) return false;
    for (let i = 0; i < a.length; i += 3)
      if ((x - a[i]) ** 2 + (z - a[i + 1]) ** 2 < (r + a[i + 2]) ** 2)
        return true;
    return false;
  }
  return { put, occupied };
}

// Fixed datum. A change of tide covers the old strand without reseeding
// it. Read the actual edited triangles under the lip and hinge, not the
// unedited analytical height function. All quantities are in metres.
export function shellBeds(
  s,
  grid,
  at,
  blocked,
  built,
  gravel,
  construction,
  fans,
  tellins,
) {
  const density = min(1, (s.density ?? 61) * 0.01);
  if (!(density > 0) || !coast(s)) return;
  const p = plate(s);
  const seed = s.seed + 39679;
  const ground = obstacles(built, gravel, p);
  for (let j = 1; j < p.nz - 2; j++)
    for (let i = 1; i < p.nx - 2; i++) {
      const h = grid[j * p.nx + i];
      if (h < -0.51 || h > 1.17) continue;
      const patch = hashCell(i, j, seed);
      const roll = hashCell(patch, 893, 0) / 4294967296;
      if (roll > 0.21 * density) continue;
      const rand = (n) => hashCell(patch, n, 31839) / 4294967296;
      const X = p.pitch * (i + rand(0)) - p.hx,
        Z = p.pitch * (j + rand(1)) - p.hz;
      const level = at(X, Z);
      const drift = groundNoise(X * 0.47, Z * 0.47, seed + 7);
      const band = 1 - abs(level - 0.29 - 0.16 * drift) * 1.59;
      const rate = max(0, band) * max(0.018, 0.083 + 0.16 * drift);
      if (roll >= rate * density) continue;
      const count = 1 + floor(3.9 * rand(2) ** 3);
      const phi = 6.283 * rand(3);
      for (let k = 0; k < count; k++) {
        const n = k * 16 + 8;
        const a = phi + 2.34 * k + 0.85 * rand(n),
          r = k ? 0.063 + rand(n + 1) * 0.177 : 0;
        const x = X + r * cos(a),
          z = Z + r * sin(a);
        const fan = rand(n + 2) < (k ? 0.12 : 0.34);
        const w = fan
          ? 0.059 + 0.077 * rand(n + 3) ** 1.56
          : (0.027 + 0.058 * rand(n + 3) ** 1.67) * (k ? 0.72 : 1);
        const reach = w * 0.65;
        if (
          ground.occupied(x, z, reach) ||
          blocked(x, z) ||
          construction?.(x, z, reach)
        )
          continue;
        const y = at(x, z);
        const u = w * 0.48;
        const east = at(x + u, z),
          west = at(x - u, z),
          north = at(x, z + u),
          south = at(x, z - u);
        const dx = (east - west) / (2 * u),
          dz = (north - south) / (2 * u);
        if (
          hypot(dx, dz) > 0.56 ||
          max(abs(east + west - 2 * y), abs(north + south - 2 * y)) > 0.068 * w
        )
          continue;
        const turn = 6.283 * rand(n + 4),
          shell = fan ? fans : tellins,
          palette = fan ? scallops : clams;
        const inside = rand(n + 5) < (fan ? 0.16 : 0.36);
        const rgb = palette[floor(rand(n + 6) * palette.length)];
        const cant = rand(n + 7) * 0.135 - 0.067;
        const fall = rand(n + 8) * 0.119 - 0.065;
        const depth = w * (0.008 + 0.025 * rand(n + 9));
        const h = inside
          ? highPoint(at, fan, x, z, w, turn, dx + cant, dz + fall)
          : y - depth;
        shell.put(x, h, z, turn, w, dx + cant, dz + fall, inside ? -rgb : rgb);
        ground.put(x, z, reach);
      }
    }
}
