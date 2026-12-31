// The same submerged solids support fish and restrict the keel. Heights
// are world Y in metres, not distances measured from today's water level.
// Every cell owns a square as wide as the pitch, centred on a terrain node.
const { max, min, floor, ceil } = Math;
import { plate } from "../land/plate.mjs";
import { reefSlots, ledgeSlot } from "../reef/reef-sites.mjs";
const slots = [0, 3, 4, 5, ...reefSlots, ledgeSlot, 15, 16, 17, 18, 19, 20];

// Sent to the worker only on the first survey or a change of stone wear.
// No scene objects or material data cross the thread boundary.
export function solidForms(forms) {
  const sources = [];
  for (const id of slots) {
    const g = forms[id];
    if (!g) continue;
    sources[id] = {
      points: g.attributes.position.array,
      indices: g.index?.array,
    };
  }
  return sources;
}

// A linear height reaches its maximum on a clipped triangle at an
// original vertex, an edge crossing a cell boundary, or the corner of a
// cell lying inside that triangle. Visit these three sets just once.
function corner(field, x, z, y) {
  const { nx, nz } = field.plate;
  if (x > 0 && x <= nx) {
    if (z > 0 && z <= nz) put(field, (z - 1) * nx + x - 1, y);
    if (z >= 0 && z < nz) put(field, z * nx + x - 1, y);
  }
  if (x >= 0 && x < nx) {
    if (z > 0 && z <= nz) put(field, (z - 1) * nx + x, y);
    if (z >= 0 && z < nz) put(field, z * nx + x, y);
  }
}
function put(field, i, h) {
  const before = field.heights[i];
  if (h > before) {
    if (before === -60) field.cells[field.count++] = i;
    field.heights[i] = h;
  }
}
const topology = new WeakMap();
function edgesOf(shape) {
  let edge = topology.get(shape);
  if (edge) return edge;
  const { indices: index, points } = shape;
  const n = index?.length ?? points.length / 3,
    base = points.length;
  const seen = new Set(),
    pairs = [];
  for (let i = 0; i < n; i += 3) {
    for (let j = 0; j < 3; j++) {
      const u = i + j,
        v = i + ((j + 1) % 3);
      const x = index ? index[u] * 3 : u * 3,
        y = index ? index[v] * 3 : v * 3;
      const id = min(x, y) * base + max(x, y);
      if (seen.has(id)) continue;
      pairs.push(x, y);
      seen.add(id);
    }
  }
  edge = new Uint32Array(pairs);
  topology.set(shape, edge);
  return edge;
}

function projector(field, shape) {
  const { nx, nz, density } = field.plate;
  const { points, indices } = shape;
  const n = indices?.length ?? points.length / 3;
  const p = new Float64Array(points.length);
  const links = edgesOf(shape);
  return function project(m, k) {
    const u = m[k + 12] * density + nx / 2,
      v = m[k + 14] * density + nz / 2,
      y = m[k + 13];
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity,
      top = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i],
        h = points[i + 1],
        z = points[i + 2];
      const px = (p[i] =
        u + density * (m[k] * x + m[k + 4] * h + m[k + 8] * z));
      const pz = (p[i + 1] =
        v + density * (m[k + 2] * x + m[k + 6] * h + m[k + 10] * z));
      const py = (p[i + 2] = y + m[k + 1] * x + m[k + 5] * h + m[k + 9] * z);
      x0 = min(x0, px);
      x1 = max(x1, px);
      z0 = min(z0, pz);
      z1 = max(z1, pz);
      top = max(top, py);
      if (px >= 0 && px < nx && pz >= 0 && pz < nz)
        put(field, floor(pz) * nx + floor(px), py);
    }
    const l = max(0, ceil(x0)),
      r = min(nx, floor(x1)),
      t = max(0, ceil(z0)),
      b = min(nz, floor(z1));
    if ((l > r && t > b) || x1 < 0 || x0 >= nx || z1 < 0 || z0 >= nz) return;
    if (max(x1 - x0, z1 - z0) < 0.4) {
      for (let j = max(0, floor(z0)); j <= min(nz - 1, floor(z1)); j++)
        for (let i = max(0, floor(x0)); i <= min(nx - 1, floor(x1)); i++)
          put(field, j * nx + i, top);
      return;
    }
    for (let e = 0; e < links.length; e += 2) {
      const i = links[e],
        j = links[e + 1];
      const x = p[i],
        z = p[i + 1],
        height = p[i + 2],
        x2 = p[j],
        z2 = p[j + 1];
      if (x !== x2) {
        for (let a = ceil(min(x, x2)); a <= max(x, x2); a++) {
          if (a < 0 || a > nx) continue;
          const f = (a - x) / (x2 - x),
            vertical = z + f * (z2 - z),
            row = floor(vertical);
          if (row < 0 || row >= nz) continue;
          const y = height + f * (p[j + 2] - height),
            ix = row * nx + a;
          if (a > 0) put(field, ix - 1, y);
          if (a < nx) put(field, ix, y);
        }
      }
      if (z !== z2) {
        for (let a = ceil(min(z, z2)); a <= max(z, z2); a++) {
          if (a < 0 || a > nz) continue;
          const f = (a - z) / (z2 - z),
            column = floor(x + f * (x2 - x));
          if (column < 0 || column >= nx) continue;
          const y = height + f * (p[j + 2] - height),
            ix = a * nx + column;
          if (a > 0) put(field, ix - nx, y);
          if (a < nz) put(field, ix, y);
        }
      }
    }
    if (l > r || t > b) return;
    for (let f = 0; f < n; f += 3) {
      const i = indices ? indices[f] * 3 : f * 3,
        j = indices ? indices[f + 1] * 3 : i + 3,
        w = indices ? indices[f + 2] * 3 : i + 6;
      const x = p[i],
        z = p[i + 1];
      const a = ceil(min(x, p[j], p[w])),
        c = floor(max(x, p[j], p[w]));
      if (a > c) continue;
      const d = ceil(min(z, p[j + 1], p[w + 1])),
        e = floor(max(z, p[j + 1], p[w + 1]));
      if (d > e) continue;
      const vx = p[j] - x,
        vy = p[j + 1] - z,
        wx = p[w] - x,
        wy = p[w + 1] - z;
      const det = vx * wy - vy * wx;
      if (det === 0) continue;
      for (let col = a; col <= c; col++) {
        for (let row = d; row <= e; row++) {
          const alpha = ((col - x) * wy - (row - z) * wx) / det;
          if (alpha < 0 || alpha > 1) continue;
          const beta = (vx * (row - z) - vy * (col - x)) / det;
          if (beta < 0 || beta + alpha > 1) continue;
          corner(
            field,
            col,
            row,
            p[i + 2] * (1 - alpha - beta) + p[j + 2] * alpha + p[w + 2] * beta,
          );
        }
      }
    }
  };
}

// Only the latest projection of each mesh type is retained. A brush
// changes a few of thousands of rocks. Their order can also change when
// the water line moves. Match every component before reusing a footprint.
function same(a, i, b, j) {
  if (j === undefined || j >= b.length) return false;
  for (let c = 0; c < 16; c++) if (a[i + c] !== b[j + c]) return false;
  return true;
}

function stampSolid(field, tops, m, shape, cache) {
  const prior = cache?.get(shape);
  const old = prior?.matrices;
  let lookup;
  const start = cache && new Uint32Array(m.length / 16 + 1);
  let entries =
    cache && new Float32Array(max(prior?.used ?? 0, m.length / 2, 64));
  let at = 0;
  const project = projector(field, shape);
  for (let k = 0; k < m.length; k += 16) {
    let j = k;
    if (old && !same(m, k, old, j)) {
      if (!lookup) {
        lookup = new Map();
        for (let l = 0; l < old.length; l += 16) lookup.set(old[l + 12], l);
      }
      j = lookup.get(m[k + 12]);
      if (!same(m, k, old, j)) j = undefined;
    }
    const reuse = old && j !== undefined;
    if (!reuse) project(m, k);
    const from = reuse ? prior.start[j / 16] : 0;
    const size = reuse ? prior.start[j / 16 + 1] - from : field.count * 2;
    if (cache && at + size > entries.length) {
      const next = new Float32Array(max(at + size, entries.length * 2));
      next.set(entries);
      entries = next;
    }
    for (let i = 0; i < size; i += 2) {
      const ix = reuse ? prior.entries[from + i] : field.cells[i / 2];
      const h = reuse ? prior.entries[from + i + 1] : field.heights[ix];
      if (!reuse) field.heights[ix] = -60;
      tops[ix] = max(tops[ix], h);
      if (cache) {
        entries[at++] = ix;
        entries[at++] = h;
      }
    }
    field.count = 0;
    if (cache) start[k / 16 + 1] = at;
  }
  if (cache)
    cache.set(shape, { matrices: m.slice(), start, entries, used: at });
}

export function shoalTops(packets, shapes, piers = [], cache, p = plate()) {
  const { nx, nz, size, density } = p;
  const tops = new Float32Array(size).fill(-60);
  const field = {
    heights: tops.slice(),
    cells: new Uint32Array(size),
    count: 0,
    plate: p,
  };
  for (const id of slots) {
    if (packets[id] && shapes[id])
      stampSolid(field, tops, packets[id].matrices, shapes[id], cache);
    else if (cache && shapes[id]) cache.delete(shapes[id]);
  }
  for (const [x, z, diameter] of piers) {
    const u = p.u(x),
      v = p.v(z),
      r = 0.72 + (diameter * density) / 2;
    for (let j = max(0, ceil(v - r)); j <= min(nz - 1, floor(v + r)); j++)
      for (let i = max(0, ceil(u - r)); i <= min(nx - 1, floor(u + r)); i++)
        if ((i - u) ** 2 + (j - v) ** 2 < r * r) tops[j * nx + i] = 64;
  }
  return tops;
}

// The rock of the cliffs is one mesh of its own (land/cliff.mjs) and brings its
// heights with it.
export function overRock(tops, rock) {
  if (rock)
    for (let i = 0; i < tops.length; i++)
      if (rock[i] > tops[i]) tops[i] = rock[i];
  return tops;
}

// Make soundings on demand, separate from the water texture. The live
// brush mutates the bed in place, an incoming survey replaces the tops.
// The pilot sends a copy to the planner, never this cache itself.
export function depthChart() {
  let heights, revision, level, floorMap, chart, previousWater;
  return (terrain, coast, solids, sea, water = null, side = plate().nx) => {
    if (!solids && !water) return terrain;
    if (
      heights === solids &&
      floorMap === terrain &&
      revision === coast &&
      previousWater === water &&
      level === sea
    )
      return chart;
    previousWater = water;
    revision = coast;
    heights = solids;
    floorMap = terrain;
    level = sea;
    if (chart?.length !== terrain.length)
      chart = new Float32Array(terrain.length);
    const count = terrain.length / 4;
    for (let i = 0; i < count; i++) {
      const k = 4 * i;
      const bottom = solids ? max(terrain[k], solids[i] - sea) : terrain[k];
      chart[k] = bottom - (water ? water[k] : 0);
    }
    // A steep step is impassable even if the sounding on either side is
    // deep. Visit each neighbouring pair once, never across a row seam.
    if (water) {
      const stride = 4 * side;
      for (let k = 0; k < 4 * count; k += 4) {
        if (k % stride && Math.abs(water[k] - water[k - 4]) > 0.18) {
          chart[k - 4] = max(0, chart[k - 4]);
          chart[k] = max(0, chart[k]);
        }
        if (k >= stride && Math.abs(water[k] - water[k - stride]) > 0.18) {
          chart[k - stride] = max(0, chart[k - stride]);
          chart[k] = max(0, chart[k]);
        }
      }
    }
    return chart;
  };
}
