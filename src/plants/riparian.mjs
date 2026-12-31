import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { shellBeds, coast } from "../reef/strand-shells.mjs";
import { groundNoise, hashCell } from "../land/landform.mjs";
import { contactField } from "../render/contact.mjs";
import { treeStart } from "./arboretum.mjs";
import { duneFloor, palmFoot } from "../land/dune.mjs";
const { abs, cos, sin, min, max, floor } = Math;
const random = (seed, i) => hashCell(seed, i, 9411) / 4294967296;
const clamp = (t) => max(0, min(t, 1));
const bankColors = [
  0x746e64, 0x9c7d54, 0x847766, 0xb7a58d, 0x615e55, 0x514b47, 0x696e70,
  0x5c5144, 0xc3b691, 0x867261, 0x686153, 0x4a4741, 0x605a50, 0x928977,
];
const green = [
  0x697532, 0x5d782d, 0x6f7a43, 0x97a348, 0x6b833e, 0x98884e, 0x557b41,
];
export const step = 2;
export const stride = 8;
export const plotStride = 7;
// Plot records also store a conservative maximum resolvable extent.
// Four size bands let the renderer skip the tiny seeds on a wide shot.
export const fadeStart = {
  gravel: 2.55,
  shoots: 5.7,
  wood: 1.55,
  fans: 2.55,
  tellins: 2.55,
};

// Small ground-level strokes, grouped in 2 m plots. Keep a single buffer
// per species in the worker message. The camera can omit whole distant plots.
function plots(kind, p) {
  const width = Math.ceil(p.width / step),
    along = Math.ceil(p.length / step);
  const cells = new Array(width * along * 4);
  // Use fixed-size pages instead of growing thousands of small JS arrays
  // on every brush release. The second pass is a stable counting sort.
  const pages = [];
  const span = 4096;
  const threshold = fadeStart[kind];
  let page;
  let length = 0;
  function put(x, y, z, az, w, h, d, rgb) {
    if (p.margin(x, z) <= 0.05) return;
    const px = (kind === "shoots" ? h : kind === "wood" ? d : w) / threshold;
    const band = px < 0.02 ? 0 : px < 0.035 ? 1 : px < 0.046 ? 2 : 3;
    const k =
      4 * (floor((x + p.hx) / step) + width * floor((z + p.hz) / step)) + band;
    const cell = (cells[k] ??= {
      lo: y,
      hi: y,
      count: 0,
      offset: 0,
      range: px,
    });
    cell.range = max(px, cell.range);
    cell.lo = min(y, cell.lo);
    cell.hi = max(y, cell.hi);
    if (!page || page.count === span) {
      page = {
        count: 0,
        data: new Float32Array(stride * span),
        index: new Uint32Array(span),
      };
      pages.push(page);
    }
    const i = page.count++,
      o = i * stride;
    page.index[i] = k;
    const a = page.data;
    a[o] = x;
    a[o + 1] = y;
    a[o + 2] = z;
    a[o + 3] = az;
    a[o + 4] = w;
    a[o + 5] = h;
    a[o + 6] = d;
    a[o + 7] = rgb;
    cell.count += stride;
    length += stride;
  }
  function finish() {
    let off = 0;
    const sites = new Float32Array(length),
      bounds = [];
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (!c) continue;
      const end = off + c.count;
      c.offset = off;
      bounds.push(
        step * ((floor(i / 4) % width) + 0.5) - p.hx,
        (c.lo + c.hi) * 0.5,
        step * (floor(i / (width * 4)) + 0.5) - p.hz,
        (kind === "wood" ? 2.44 : 1.89) + 0.5 * (c.hi - c.lo),
        off,
        end,
        c.range,
      );
      off = end;
    }
    for (const { count, data, index } of pages) {
      for (let i = 0, o = 0; i < count; i++, o += stride) {
        const c = cells[index[i]],
          to = c.offset;
        for (let j = 0; j < stride; j++) sites[to + j] = data[o + j];
        c.offset += stride;
      }
    }
    return { sites, bounds: new Float32Array(bounds) };
  }
  return { put, finish };
}
function alongRoots(wood, at, x, z, w, id, blocked, put) {
  const n = 4 + (id % 3);
  const scale = min(1.9, w * 0.2);
  for (let i = 0; i < n; i++) {
    let u = x,
      v = z,
      h = at(x, z),
      a = 2.4 * i + random(id, 4 * i) * 1.3;
    const r = scale * (0.116 + 0.069 * random(id, i + 363));
    for (let j = 0; j < 4; j++) {
      a += 0.82 * (random(id, i * 4 + j + 60) - 0.5);
      const span =
        scale * (0.218 + 0.132 * random(id, j * 3 + 65)) * (1 - j * 0.106);
      const X = u + cos(a) * span,
        Z = v + sin(a) * span;
      if (plateOf(at).margin(X, Z) < 0.2 || blocked(X, Z)) break;
      const H = at(X, Z);
      if (abs(H - h) > span * 0.86) break;
      const size = r * (1 - j * 0.22);
      // Local x runs along the root. The y increment is the actual slope
      // between the two successive points of contact, even on a terrace.
      wood.put(u, h - 0.037 * scale, v, a, span, H - h, size, 0x593f2b);
      put((X + u) * 0.5, (Z + v) * 0.5, span * 0.82, 0.72, size * 1.6, -a);
      u = X;
      v = Z;
      h = H;
    }
  }
}

// The same footprint is sampled on the GPU by the soil, and on the CPU
// by small shoots coming up around the perennials and the trees.
export function bankPopulation(
  s,
  grid,
  at,
  blocked,
  built,
  shadow,
  construction,
) {
  const palms = built?.[12];
  const roots = palms?.length && (s.roots ?? 74) > 0;
  const inland = s.bed === 3 || s.bed === 4;
  const beach =
    !inland &&
    s.type < 2 &&
    s.bed !== 5 &&
    built?.some((g, i) => i >= 11 && i <= 14 && g.length);
  const strand = coast(s) && (s.density ?? 61) > 0;
  if (!inland && !roots && !beach && !strand) return null;
  const stone = (s.bankRelief ?? 0) * 0.01 * min(1, (s.density ?? 61) / 61);
  const cover = (s.turf ?? 0) * 0.01 * min(1, (s.growth ?? 74) / 74);
  if (!stone && !cover && !roots && !beach && !strand) return null;
  const p = plate(s),
    { pitch, nx, nz } = p;
  const gravel = plots("gravel", p),
    shoots = plots("shoots", p),
    wood = plots("wood", p);
  const grass = contactField(256, p);
  const mass = grass.data;
  if (roots) palmFoot(s, palms, at, blocked, wood, shadow);
  if (!inland) {
    if (beach)
      duneFloor(s, built, at, blocked, grass, gravel, shoots, wood, shadow);
    const stones = gravel.finish();
    let shells;
    if (strand) {
      const fans = plots("fans", p),
        tellins = plots("tellins", p);
      shellBeds(
        s,
        grid,
        at,
        blocked,
        built,
        stones,
        construction,
        fans,
        tellins,
      );
      shells = { fans: fans.finish(), tellins: tellins.finish() };
    }
    return {
      mass,
      ...shells,
      gravel: stones,
      shoots: shoots.finish(),
      wood: wood.finish(),
    };
  }
  if (cover) {
    for (let i = 0; i < built.length; i++) {
      if (
        i !== 1 &&
        i !== 9 &&
        i !== 11 &&
        i !== 13 &&
        i !== 14 &&
        i < treeStart
      )
        continue;
      for (const [m] of built[i]) {
        const e = m.elements,
          x = e[12],
          z = e[14];
        const w = Math.hypot(e[0], e[1], e[2]);
        if (i >= treeStart) {
          const id = hashCell(floor(x * 57), floor(z * 57), s.seed);
          grass.put(x, z, 0.34 + 0.21 * w, 0.92);
          alongRoots(wood, at, x, z, w, id, blocked, shadow);
        } else {
          const phi = Math.atan2(e[2], e[0]);
          grass.put(
            x,
            z,
            0.24 + 0.73 * w,
            i === 9 ? 1 : 0.75,
            0.38 + 0.68 * w,
            phi,
          );
        }
      }
    }
  }
  const seed = s.seed + 7384;
  const wet = s.level;
  // Stones and stems were counted on cells of 0.4 m.
  const plot = (pitch / 0.4) ** 2;
  // Walk the same triangles used for painting and hydrology. The rock
  // distribution uses a fixed datum. Receding water reveals the same stones.
  for (let j = 0; j < nz - 1; j++) {
    const z0 = p.z(j);
    for (let i = 0; i < nx - 1; i++) {
      const k = i + j * nx;
      const y = grid[k],
        rise = y - wet;
      const stones = stone && y > -1.02 && y < 1.53;
      const plants = cover && rise > -0.07 && rise < 4.2;
      if (!plants && !stones) continue;
      const gx = grid[k + 1] - y,
        gz = grid[k + nx] - y;
      const grade = (gx * gx + gz * gz) * p.density ** 2;
      if (grade > 3.2) continue;
      const x0 = p.x(i);
      // Half diagonal 0.283 m plus at most 0.239 m for a satellite
      // pebble. Only cells touching buildings or paths need a point test.
      const constrained = construction(
        x0 + pitch / 2,
        z0 + pitch / 2,
        stones ? 0.54 : 0.29,
      );
      const id = hashCell(i, j, seed);
      const wave = groundNoise(1.1 * x0, 0.64 * z0, seed);
      const fine = groundNoise(x0 * 2.39, z0 * 2.19, seed + 21);
      const layer =
        grass.at(
          min(p.hx - 0.01, x0 + pitch / 2),
          min(p.hz - 0.01, z0 + pitch / 2),
        ) / 255;
      if (stones) {
        // A patch crosses the contour even where its high vertex is dry.
        // Sort coarse material into pockets on this strip. Protect small,
        // less rounded grains in the lee of each larger piece.
        const river = s.bed === 4;
        const mid = (y + grid[k + nx + 1]) * 0.5;
        const distance = river ? 1.31 : 1.88;
        const toe = clamp(
          1.18 -
            distance * abs(mid - 0.095) +
            0.24 * wave +
            0.2 * min(0.83, grade),
        );
        const lobe = clamp(0.65 + 0.85 * wave + 0.34 * fine);
        // The last high water leaves heterogeneous, partly buried grit in
        // the higher fringe. Avoid a hard edge beneath the first sedges.
        const ledge = mid > 0.18 ? clamp(1.23 - mid * 0.96 + 0.24 * fine) : 0;
        const bank = max(
          toe * (0.21 + 0.95 * lobe),
          ledge * (0.18 + 0.25 * lobe),
        );
        const amount = stone * bank;
        const nearSlope = clamp(grade * 13);
        const n = floor(
          plot * amount * (6.55 + 3.2 * random(id, 71) + nearSlope * 8.3) +
            random(id, 80),
        );
        const tilt =
          grade > 0.014
            ? Math.atan2(gz, gx) + 1.57
            : wave * 0.8 + (river ? 0.36 : 1.35);
        for (let l = 0; l < n; l++) {
          const index = hashCell(id, l, 719);
          const x = x0 + pitch * random(index, 0),
            z = z0 + pitch * random(index, 1);
          if ((constrained && construction(x, z)) || p.margin(x, z) < 0.12)
            continue;
          const h = at(x, z);
          const inset = max(
            clamp(1.26 - distance * abs(h - 0.135) + 0.22 * wave),
            h > 0.18 ? 0.43 * clamp(1.35 - h + 0.27 * fine) : 0,
          );
          if (!inset) continue;
          const w =
            (0.037 + (0.069 + 0.079 * lobe) * random(index, 2) ** 2.1) *
            (0.72 + 0.42 * random(index, 3)) *
            (0.63 + 0.37 * inset);
          const thick = w * (0.29 + 0.42 * random(index, 5));
          const d = w * (0.55 + 0.41 * random(index, 6));
          const a = tilt + (random(index, 7) - 0.5) * 1.98;
          const color = bankColors[floor(random(index, 8) * bankColors.length)];
          gravel.put(
            x,
            h - thick * (0.198 - 0.193 * random(index, 9)),
            z,
            a,
            w,
            thick,
            d,
            color,
          );
          shadow(
            x,
            z,
            w * 0.83,
            clamp(w * 8.9) * (0.58 + 0.27 * random(index, 11)),
            d * 0.83,
            -a,
          );
          if (w > 0.075 && inset > 0.58) {
            const count = 1 + floor(2.5 * random(index, 12));
            const lee = a + 1.57 + (random(index, 13) - 0.5) * 1.5;
            for (let t = 0; t < count; t++) {
              const dir = lee + 1.32 * t,
                u = w * (0.62 + 0.51 * random(index, t + 15));
              const X = x + cos(dir) * u,
                Z = z + sin(dir) * u;
              if (p.margin(X, Z) < 0.12 || (constrained && construction(X, Z)))
                continue;
              const v = (0.18 + 0.32 * random(index, t + 20)) * w;
              const hue =
                bankColors[floor(random(index, t + 25) * bankColors.length)];
              gravel.put(
                X,
                at(X, Z) - 0.048 * v,
                Z,
                dir,
                v,
                0.54 * v,
                0.74 * v,
                hue,
              );
              if (v > 0.039) shadow(X, Z, v * 0.73, 0.25);
            }
          }
        }
      }
      if (!plants || grade > 0.68) continue;
      const slope = 1 - 0.81 * grade;
      // A dense archipelago of stems, separated by open substrate.
      const humus = clamp((rise - 0.15) * 1.07 + 0.45 * wave + 0.21 * fine);
      const tendency = clamp(
        0.59 * humus + 1.31 * layer + 0.18 * wave + 0.16 * fine,
      );
      const n = floor(
        plot * cover * tendency * slope * (3.25 + 3.04 * random(id, 6)) +
          random(id, 14),
      );
      if (!n) continue;
      const sprig = hashCell(id, 44, 701);
      const excluded = constrained ? blocked : (blocked.clearing ?? blocked);
      for (let l = 0; l < n; l++) {
        const key = hashCell(sprig, l, 755);
        const x = x0 + pitch * random(key, 4),
          z = z0 + pitch * random(key, 5);
        const h = at(x, z);
        if (h <= wet + 0.014 || p.margin(x, z) < 0.2 || excluded(x, z))
          continue;
        const w = 0.16 + 0.24 * random(key, 9);
        const height =
          (0.038 + 0.173 * random(key, 6) ** 1.21) * (0.48 + 0.81 * tendency);
        const c = green[floor(random(key, 7) * green.length)];
        const a = 6.28 * random(key, 8);
        shoots.put(
          x,
          h - 0.005,
          z,
          a,
          w,
          height,
          w * (0.48 + 0.55 * random(key, 10)),
          c,
        );
        shadow(x, z, 0.066 + w * 0.56, 0.22);
      }
    }
  }
  if (cover) for (let k = 0; k < mass.length; k++) mass[k] *= cover;
  return {
    mass,
    gravel: gravel.finish(),
    shoots: shoots.finish(),
    wood: wood.finish(),
  };
}
export function bankBuffers(bank) {
  if (!bank) return [];
  return [
    bank.mass.buffer,
    ...[bank.gravel, bank.shoots, bank.wood, bank.fans, bank.tellins]
      .filter(Boolean)
      .flatMap((a) => [a.sites.buffer, a.bounds.buffer]),
  ];
}
