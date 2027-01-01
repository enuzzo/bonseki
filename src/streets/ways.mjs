import { plate } from "../land/plate.mjs";
import { frame, noPlant } from "./lot.mjs";
import { onStairs } from "./stairs.mjs";
import { onRailway } from "./railway.mjs";
import { onSlipway } from "./slipway.mjs";
import { onQuays } from "./quay.mjs";
import { bathing } from "../land/harbour.mjs";
const { min, max, sqrt, hypot, floor, ceil, abs } = Math;
export const roadDefaults = {
  width: 1.55,
  paving: 0,
  bridge: 0,
  rail: 1,
  rise: 55,
};
export const pathNames = [
  "Terra battuta",
  "Lastre",
  "Assi",
  "Asfalto",
  "Granito",
];
export const spanNames = ["Legno", "Pietra", "Vermiglio", "Acciaio rosso"];
export const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (v, lo, hi) => max(lo, min(hi, v));
const between = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

// A street can leave a cutaway, but a cul-de-sac or a footpath must still
// have room for a rounded end. Keep the saved endpoints on the board.
export function onEdge([x, z], p = plate()) {
  return p.margin(x, z) <= 0.001;
}

// At a cut, the cross-section goes all the way through the plane of
// the edge. For a slanted exit the last few texels are past the cap.
function strip(way, points, i, fringe, p) {
  function past(a, b) {
    const dx = a[0] - b[0],
      dz = a[1] - b[1];
    const nx = p.hx - abs(a[0]) <= 0.001 ? abs(dx) : 0;
    const nz = p.hz - abs(a[1]) <= 0.001 ? abs(dz) : 0;
    const f = min(
      fringe / max(0.001, nx, nz),
      p.width / max(0.001, hypot(dx, dz)),
    );
    return [a[0] + dx * f, a[1] + dz * f];
  }
  const a = points[i - 1],
    b = points[i];
  return [
    way.paving >= 3 && i === 1 && onEdge(a, p) ? past(a, b) : a,
    way.paving >= 3 && i === points.length - 1 && onEdge(b, p) ? past(b, a) : b,
  ];
}

// Preserve the anchors, suppress only small zigzags. Store points in world
// metres so a release never depends on screen density or the orbit angle.
export function strokePoints(raw, width = 1.55, paving = 0, p = plate()) {
  const radius = 0.5 * width + 0.16;
  const clean = [];
  for (const [i, point] of raw.entries()) {
    const cut =
      paving >= 3 && (i === 0 || i === raw.length - 1) && onEdge(point, p);
    const inset = cut ? 0 : radius;
    const pair = [p.hx - inset, p.hz - inset].map(
      (bound, k) => +clamp(point[k], -bound, bound).toFixed(3),
    );
    if (!clean.length || distance(pair, clean.at(-1)) > 0.04) clean.push(pair);
  }
  if (clean.length <= 2) return clean;
  const keep = new Uint8Array(clean.length);
  keep[0] = keep[clean.length - 1] = 1;
  const stack = [0, clean.length - 1];
  while (stack.length) {
    const j = stack.pop(),
      i = stack.pop();
    let far = 0,
      worst = width * 0.069;
    const a = clean[i],
      b = clean[j];
    for (let k = i + 1; k < j; k++) {
      const gap = distance(clean[k], nearest(clean[k], a, b));
      if (gap > worst) {
        far = k;
        worst = gap;
      }
    }
    if (far) {
      keep[far] = 1;
      stack.push(i, far, far, j);
    }
  }
  return clean.filter((_, i) => keep[i]);
}
function nearest([x, z], a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t =
    ((x - a[0]) * dx + (z - a[1]) * dz) / max(0.000001, dx * dx + dz * dz);
  return between(a, b, clamp(t, 0, 1));
}
function smooth(nodes) {
  const q = [nodes[0]];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1],
      b = nodes[i];
    // Clamp the trim so a long straight does not swallow a short flight.
    const trim = min(0.25, 1.33 / max(0.001, distance(a, b)));
    if (i !== 1) q.push(between(a, b, trim));
    if (i !== nodes.length - 1) q.push(between(a, b, 1 - trim));
  }
  q.push(nodes.at(-1));
  return q;
}
export function line(way, p = plate()) {
  const nodes = strokePoints(way.points, way.width, way.paving, p);
  if (nodes.length < 2) return [];
  return smooth(smooth(smooth(nodes)));
}
export function lengths(points) {
  const d = [0];
  for (let i = 1; i < points.length; i++)
    d.push(d.at(-1) + distance(points[i - 1], points[i]));
  return d;
}
export function chain(way, pitch = 0.185, plane = plate()) {
  const curve = line(way, plane);
  if (!curve.length) return [];
  const d = lengths(curve);
  const count = ceil(d.at(-1) / pitch);
  if (!count) return [];
  let n = 1;
  const q = [];
  for (let i = 0; i <= count; i++) {
    const length = (i * d.at(-1)) / count;
    while (n < curve.length - 1 && length > d[n]) n++;
    const p = between(
      curve[n - 1],
      curve[n],
      (length - d[n - 1]) / max(0.000001, d[n] - d[n - 1]),
    );
    q.push(p);
  }
  const half = max(1, Math.round((way.width * 0.46) / pitch));
  return q.map(([x, z], i) => {
    const a = q[max(0, i - half)],
      b = q[min(q.length - 1, i + half)];
    const s = distance(a, b);
    let dx = 0,
      dz = 1;
    if (s > 0.001) {
      dx = (b[0] - a[0]) / s;
      dz = (b[1] - a[1]) / s;
    }
    return { x, z, dx, dz, at: (i * d.at(-1)) / count };
  });
}
export function pathAt(ways, p, extra = 0.14, plane = plate()) {
  let best;
  for (const way of ways || []) {
    const points = line(way, plane);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = strip(way, points, i, way.width * 0.5 + extra, plane);
      const q = nearest(p, a, b),
        d = distance(p, q);
      if (d < way.width / 2 + extra && (!best || best.distance > d))
        best = {
          way,
          distance: d,
          point: [
            clamp(q[0], -plane.hx, plane.hx),
            clamp(q[1], -plane.hz, plane.hz),
          ],
        };
    }
  }
  return best;
}
export function catchEnd(p, state, ignore = null) {
  let best,
    limit = 1.45;
  for (const h of state.houses || []) {
    const box = frame(h);
    const pt = box.world(0, box.b + 0.57),
      d = distance(p, pt);
    if (d < limit) {
      best = pt;
      limit = d;
    }
  }
  if (best) return best;
  const q = pathAt(
    state.paths?.filter((w) => w.id !== ignore),
    p,
    0.39,
    plate(state),
  );
  return q ? q.point : p;
}

// Spatial bins for plants, piers, boat clearance and the brush preview.
// A camera movement never re-rasterises the mask.
export function roadArea(ways, p = plate()) {
  if (!ways?.length) return () => false;
  const cells = new Map(),
    key = (x, z) => floor((x + 32) * 0.25) + 128 * floor((z + 32) * 0.25);
  for (const way of ways) {
    const points = line(way, p),
      r = way.width * 0.5;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = strip(way, points, i, r + 2.25, p),
        x = a[0],
        z = a[1],
        dx = b[0] - x,
        dz = b[1] - z;
      const m = { x, z, dx, dz, inv: 1 / max(0.000001, dx * dx + dz * dz), r };
      const cover = r + 2.25;
      const lo = key(min(x, b[0]) - cover, min(z, b[1]) - cover);
      const nx =
        floor((max(x, b[0]) + cover + 32) * 0.25) -
        floor((min(x, b[0]) - cover + 32) * 0.25);
      const nz =
        floor((max(z, b[1]) + cover + 32) * 0.25) -
        floor((min(z, b[1]) - cover + 32) * 0.25);
      for (let v = 0; v <= nz; v++)
        for (let u = 0; u <= nx; u++) {
          const k = lo + u + 128 * v;
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(m);
        }
    }
  }
  return (x, z, space = 0) => {
    const local = cells.get(key(x, z));
    if (local)
      for (const e of local) {
        const u = x - e.x,
          v = z - e.z;
        const t = clamp((u * e.dx + v * e.dz) * e.inv, 0, 1);
        if ((u - t * e.dx) ** 2 + (v - t * e.dz) ** 2 <= (space + e.r) ** 2)
          return true;
      }
    return false;
  };
}
export function pathObstacles(s) {
  const p = plate(s),
    sites = noPlant(s.houses),
    steps = onStairs(s.stairs),
    line = onRailway(s.railway),
    slip = onSlipway(s.slipway),
    quay = onQuays(s.quays);
  const roads = s.paths?.length ? roadArea(s.paths, p) : null;
  // Whoever asks for a free spot also has to know where the plate ends.
  return Object.assign(
    (x, z, r = 0) =>
      sites(x, z, r) ||
      steps(x, z, r) ||
      line(x, z, r) ||
      slip(x, z, r) ||
      quay(x, z, r) ||
      (s.landform === 7 && bathing(s, x, z)) ||
      !!roads?.(x, z, min(2.2, r) + 0.027),
    { plate: p },
  );
}

// A soft distance field in the same orientation as the contact map. Dry
// paths share the terrain normal, its grain, wetness, shadows and snow.
export function trackField(roads, side = 1024, p = plate()) {
  if (!roads?.length) return null;
  // R retains the existing compacted-earth mask. Paved streets require
  // a signed union of road widths, tangent and strip width at junctions.
  // Widths are capped at 3.55 m (149). Reserve 255 for granite.
  const channels = roads.some((r) => r.paving >= 3) ? 4 : 1;
  const [size, rows] = p.map(side);
  const data = new Uint8Array(size * rows * channels);
  const scale = size / p.width;
  for (const way of roads) {
    const curve = line(way, p),
      r = way.width * scale * 0.5;
    for (let j = 1; j < curve.length; j++) {
      const [a, b] = strip(way, curve, j, way.width * 0.5 + 2.32, p);
      const x = (a[0] + p.hx) * scale - 0.5,
        z = (a[1] + p.hz) * scale - 0.5;
      const u = (b[0] - a[0]) * scale,
        v = (b[1] - a[1]) * scale;
      const d = 1 / max(0.0001, u * u + v * v);
      const lim = way.paving >= 3 ? r + scale * 2.32 : r * 1.27 + 1,
        n = max(1, ceil(hypot(u, v) / (2 * lim)));
      for (let k = 0; k < n; k++) {
        const tx = x + u * ((k + 0.5) / n),
          tz = z + v * ((k + 0.5) / n);
        const dx = (abs(u) * 0.5) / n + lim,
          dz = (abs(v) * 0.5) / n + lim;
        const x0 = max(0, floor(tx - dx)),
          x1 = min(size - 1, ceil(tx + dx));
        const z0 = max(0, floor(tz - dz)),
          z1 = min(rows - 1, ceil(tz + dz));
        for (let row = z0; row <= z1; row++) {
          let idx = row * size + x0;
          for (let col = x0; col <= x1; col++, idx++) {
            const t = clamp(((col - x) * u + (row - z) * v) * d, 0, 1);
            const length = sqrt(
              (col - x - t * u) ** 2 + (row - z - t * v) ** 2,
            );
            const coverage =
              (1 - clamp((length / r - 0.22) / 1.04, 0, 1)) * 255;
            const ptr = idx * channels;
            if (way.paving >= 3) {
              const value = Math.round(
                clamp(0.5 + (r - length) / (4.6 * scale), 0, 1) * 255,
              );
              if (value > data[ptr + 1]) {
                data[ptr + 1] = value;
                data[ptr + 2] = Math.round(
                  255 * (0.5 + Math.atan2(v, u) / (2 * Math.PI)),
                );
                data[ptr + 3] =
                  way.paving === 4
                    ? 255
                    : Math.min(255, Math.round(way.width * 42));
              }
            } else if (coverage > data[ptr]) data[ptr] = coverage;
          }
        }
      }
    }
  }
  return data;
}
