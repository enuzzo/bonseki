import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { dimensionsOf, storeys, tallest } from "./stature.mjs";
export { dimensionsOf, storeys, tallest };
// The same oriented rectangle is used by the preview, the foundation,
// the garden and the launch. Metres, +Z = the entrance before rotation.
const { abs, min, max, cos, sin, round, ceil, floor, PI } = Math;
export const styles = [
  "Medievale",
  "Giapponese",
  "Contemporanea",
  "Faro",
  "Palazzo",
  "Grattacielo",
  "Costa",
  "Riviera",
  "Talo",
];
export const shopNames = [
  "Abitazione",
  "Izakaya",
  "Elettronica",
  "Caffè",
  "Dischi",
  "Ramen",
  "Fotografia",
  "Konbini",
  "Sala giochi",
];
// Who may sit at the bar of an eating house, see src/people/people.mjs.
export const regulars = ["salaryman", "reader", "elder"];
const atBar = (list) =>
  (Array.isArray(list) ? list : []).filter(
    (v, i, all) =>
      Array.isArray(v) &&
      v.length === 2 &&
      Number.isInteger(v[0]) &&
      v[0] >= 0 &&
      v[0] < 7 &&
      regulars.includes(v[1]) &&
      all.findIndex((w) => w?.[0] === v[0]) === i,
  );
export const finishes = ["Naturale", "Calce", "Cotto", "Ardesia", "Salvia"];
export const dimensions = [
  [6, 6.5],
  [8, 6],
  [9, 6.5],
  [5.5, 5.5],
  [9, 8],
  [20, 20],
  [14, 14],
  [5.5, 8],
  [8, 7.5],
];
// Shortest and longest side of a lot.
export const lots = (style) =>
  style === 5 ? [10, 40] : style === 6 ? [14, 14] : [4, 14];
export const defaultHome = {
  style: 0,
  finish: 0,
  w: 6,
  d: 6.5,
  floors: 2,
  angle: 180,
  variant: 1,
};
const clamp = (v, a, b) => min(b, max(a, v));
const finite = (v, f) => (Number.isFinite(v) ? v : f);
const coord = (v) => round(1000 * v) / 1000;
export function home(c, x = c.x, z = c.z, id = c.id) {
  const style = clamp(round(finite(c.style, 0)), 0, styles.length - 1),
    side = (v) => clamp(round(finite(v, 6) * 2) * 0.5, ...lots(style));
  return {
    id: max(1, floor(finite(id, 1))),
    x: coord(finite(x, 0)),
    z: coord(finite(z, 0)),
    style,
    ...(c.shop && (c.style === 1 || c.style === 2)
      ? { shop: clamp(round(finite(c.shop, 0)), 0, shopNames.length - 1) }
      : {}),
    ...(c.shop && (c.style === 1 || c.style === 2) && Math.abs(c.corner) === 1
      ? { corner: Math.sign(c.corner) }
      : {}),
    // One of the studio's own signs, hidden on the wall away from the corner.
    ...(c.shop &&
    (c.style === 1 || c.style === 2) &&
    [1, 2, 3].includes(c.dairy)
      ? { dairy: c.dairy }
      : {}),
    // Terrace, slate or red tiles, when a place wants one of them.
    ...(style === 7 && [1, 2, 3].includes(c.roof) ? { roof: c.roof } : {}),
    // The real colour of a real house, and what is painted around its windows:
    // 1 nothing, 2 frames, 3 bands too, 4 the corners as well.
    ...((style === 7 || style === 8) && c.paint > 0
      ? { paint: min(0xffffff, floor(c.paint)) }
      : {}),
    ...(style === 7 && [1, 2, 3, 4].includes(c.trim) ? { trim: c.trim } : {}),
    // Who sits where: [seat, who], counted from the left of who looks in.
    ...(c.shop && (c.style === 1 || c.style === 2) && atBar(c.guests).length
      ? { guests: atBar(c.guests).map(([seat, who]) => [seat, who]) }
      : {}),
    finish: clamp(round(finite(c.finish, 0)), 0, finishes.length - 1),
    w: side(c.w),
    d: side(c.d),
    angle: ((round(finite(c.angle, 180)) % 360) + 360) % 360,
    floors: clamp(round(finite(c.floors, 2)), ...storeys(style)),
    variant: clamp(round(finite(c.variant, 1)), 1, 99),
  };
}
export function towerRadii(h) {
  const shaft = min(h.w, h.d) * 0.39;
  return { shaft, gallery: shaft * 0.98, cabin: min(1.46, shaft * 0.61) };
}
export function frame(h, overhang = 0) {
  const phi = (h.angle * PI) / 180,
    c = cos(phi),
    s = sin(phi);
  const a = h.w * 0.5 + overhang,
    b = h.d * 0.5 + overhang;
  function local(x, z) {
    return [(x - h.x) * c - (z - h.z) * s, (x - h.x) * s + (z - h.z) * c];
  }
  function world(x, z) {
    return [h.x + x * c + z * s, h.z - x * s + z * c];
  }
  function covers(x, z, r = 0) {
    const dx = x - h.x,
      dz = z - h.z;
    return abs(dx * c - dz * s) < a + r && abs(dx * s + dz * c) < b + r;
  }
  return {
    c,
    s,
    a,
    b,
    phi,
    local,
    world,
    covers,
    x: h.x,
    z: h.z,
    dx: abs(c) * a + abs(s) * b,
    dz: abs(c) * b + abs(s) * a,
  };
}
export function collide(f, g) {
  function separates(A, B) {
    const [x, z] = A.local(B.x, B.z);
    const da = abs(A.c * B.c + A.s * B.s),
      db = abs(A.s * B.c - A.c * B.s);
    return (
      abs(x) >= A.a + B.a * da + B.b * db - 1e-6 ||
      abs(z) >= A.b + B.b * da + B.a * db - 1e-6
    );
  }
  return !separates(f, g) && !separates(g, f);
}
// Includes eaves, not just the walls. Reserve a paved entrance on the long side.
// Tower houses lean on each other, wall to wall.
export const eave = (h) => (h.style === 7 ? 0 : 0.84);
export function obstacle(h, houses, except = null, p = plate()) {
  const f = frame(h, eave(h));
  if (abs(h.x) + f.dx > p.hx - 0.01 || abs(h.z) + f.dz > p.hz - 0.01)
    return "edge";
  if (
    houses.some(
      (other) => other.id !== except && collide(f, frame(other, eave(other))),
    )
  )
    return "occupied";
  return "";
}
export function noPlant(houses, space = 0.29) {
  if (!houses?.length) return () => false;
  const lots = houses.map((h) => frame(h, Math.max(space, 0.68)));
  return (x, z, r = 0) => {
    for (const f of lots) if (f.covers(x, z, r)) return true;
    return false;
  };
}
export function stretch(anchor, p, shape) {
  const f = frame(anchor),
    [u, v] = f.local(p.x, p.z);
  const sized = home({ ...shape, w: abs(u), d: abs(v) });
  const [x, z] = f.world(
    (u < 0 ? -1 : 1) * sized.w * 0.5,
    (v < 0 ? -1 : 1) * sized.d * 0.5,
  );
  return { ...sized, x: coord(x), z: coord(z) };
}
// The extra field is relative to the common datum. The renderer extends
// each lake one node under its dry bank to support interpolation.
function waterAt(water, stage, x, z, ground) {
  if (!stage) return water;
  const level = water + stage(x, z);
  return level > ground + 0.001 ? level : water;
}
export function estimate(h, at, water, stage) {
  const f = frame(h),
    { density, pitch } = plateOf(at);
  // A piecewise planar height field can attain its maximum only at a
  // mesh node or where the plot perimeter crosses a triangle edge.
  let lo = Infinity,
    hi = -Infinity,
    highest = water;
  function record(x, z) {
    const y = at(x, z);
    lo = min(lo, y);
    hi = max(hi, y);
    if (stage) highest = max(highest, waterAt(water, stage, x, z, y));
  }
  for (
    let i = ceil((h.x - f.dx) * density);
    i <= floor((h.x + f.dx) * density);
    i++
  ) {
    const x = i * pitch;
    for (
      let j = ceil((h.z - f.dz) * density);
      j <= floor((h.z + f.dz) * density);
      j++
    ) {
      const z = j * pitch;
      if (f.covers(x, z, 1e-6)) record(x, z);
    }
  }
  const corners = [
    f.world(-f.a, -f.b),
    f.world(f.a, -f.b),
    f.world(f.a, f.b),
    f.world(-f.a, f.b),
  ];
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i],
      [u, v] = corners[(i + 1) & 3];
    record(x, z);
    function edges(a, b) {
      if (abs(b - a) < 1e-8) return;
      for (
        let j = ceil(min(a, b) * density);
        j <= floor(max(a, b) * density);
        j++
      ) {
        let t = (j * pitch - a) / (b - a);
        record(x + (u - x) * t, z + (v - z) * t);
      }
    }
    edges(x, u);
    edges(z, v);
    edges(x + z, u + v);
  }
  const center = at(h.x, h.z);
  // A jetty can overhang the lake even when the walls are on dry land.
  if (stage) {
    const [x, z] = f.world(0, f.b + 0.38);
    highest = max(highest, waterAt(water, stage, x, z, at(x, z)));
  }
  // The house on the brink digs its back into the hill and stands on the shelf.
  if (h.style === 6) {
    const base = ceil(max(center + 1, highest + 0.92) * 100) / 100;
    return { lo, hi, base, piles: false };
  }
  // A tower house is entered from its lane; behind, it is dug into the hill, and
  // where the rock falls away it goes down in stone.
  if (h.style === 7) {
    const door = at(...f.world(0, f.b + 0.6));
    const base = ceil(max(door + 0.16, highest + 0.5) * 100) / 100;
    return { lo, hi, base, piles: false };
  }
  // A wooden house stands on a high foot, above the snow of a winter.
  if (h.style === 8)
    return { lo, hi, base: ceil((hi + 0.72) * 100) / 100, piles: false };
  const base = ceil(max(hi + 0.23, highest + 0.92) * 100) / 100;
  const piles =
    hi < highest + 0.12 ||
    base - lo > 2.65 ||
    center < waterAt(water, stage, h.x, h.z, center) - 0.28;
  return { lo, hi, base, piles };
}
// Stable anchor for the front step, and an individual ground contact under
// every pier. Store just the user's shape. Never persist sampled terrain.
export function foundation(h, at, water, stage) {
  const { lo, hi, base, piles } = estimate(h, at, water, stage),
    f = frame(h);
  const read = (x, z) => coord(at(...f.world(x, z)) - base);
  const piers = [];
  if (piles) {
    let n = ceil((h.w - 0.65) / 3.3),
      m = ceil((h.d - 0.65) / 3.3);
    for (let j = 0; j <= m; j++) {
      const z = (j / m - 0.5) * (h.d - 0.65);
      for (let i = 0; i <= n; i++) {
        const x = (i / n - 0.5) * (h.w - 0.65);
        piers.push([coord(x), coord(z), read(x, z)]);
      }
    }
  }
  // Prefer a short flight normal to the facade. If the sill is high,
  // follow the returning wall towards the nearest contour instead.
  const entry = read(0, f.b + 0.38);
  const levelAt = (x, z) => {
    if (!stage) return water;
    const [u, v] = f.world(x, z);
    return waterAt(water, stage, u, v, at(u, v));
  };
  const dock = entry + base <= levelAt(0, f.b + 0.38) + 0.11;
  const treads = [];
  // A house on the brink is entered from behind.
  if (!dock && h.style !== 6 && h.style !== 8) {
    const landingY = read(0, f.b + 0.75);
    if (landingY > -0.758) {
      const n = clamp(round(-landingY / 0.17) - 1, 1, 3);
      for (let j = 0; j < n; j++) {
        const z = coord(f.b + 0.268 * (j + 0.5)),
          low = min(read(-0.72, z), read(0, z), read(0.72, z));
        treads.push([
          0,
          z,
          1.56 - 0.076 * (n - j - 1),
          0.266,
          coord((j + 1) * min(-0.05, landingY / (n + 1))),
          low,
        ]);
      }
    } else {
      const k = floor((f.a - 0.63) / 0.264),
        z = coord(f.b + 0.397);
      let best,
        sc = Infinity;
      for (const dir of [-1, 1])
        for (let i = 1; i <= k; i++) {
          const x = coord(dir * (0.626 + 0.264 * (i - 0.5)));
          const h = read(x, z);
          const err =
            abs(h + (i + 1) * 0.177) + (h < levelAt(x, z) - base ? 0.8 : 0);
          if (err < sc) {
            sc = err;
            best = [i, dir, h];
          }
        }
      const [n, dir, depth] = best;
      treads.push([
        0,
        z,
        1.255,
        0.784,
        -0.024,
        min(entry, landingY, read(dir * 0.585, z)),
      ]);
      for (let j = 0; j < n; j++) {
        const x = coord(dir * (0.626 + 0.264 * (j + 0.5)));
        treads.push([
          x,
          z,
          0.262,
          0.765,
          coord((j + 1) * clamp(depth / (n + 1), -0.198, -0.09)),
          min(read(x, z - 0.34), read(x, z), read(x, z + 0.34)),
        ]);
      }
    }
  }
  return {
    lo: coord(lo - base),
    hi: coord(hi - base),
    base,
    piles,
    piers,
    entry,
    dock,
    treads,
  };
}
export function footHouse(h, site, put) {
  const f = frame(h);
  put(h.x, h.z, f.a * 1.72, site.piles ? 0.29 : 0.85, f.b * 1.72, f.phi);
  for (const [x, z, w, d] of site.treads)
    put(...f.world(x, z), w * 0.81 + 0.29, 0.86, d * 0.81 + 0.37, f.phi);
  if (site.piles) {
    for (const [x, z] of site.piers) put(...f.world(x, z), 0.52, 0.88);
    return;
  }
  for (const sign of [-1, 1]) {
    for (let j = -f.a; j <= f.a; j += 0.55)
      put(...f.world(j, sign * (f.b - 0.16)), 0.75, 0.72);
    for (let j = -f.b; j <= f.b; j += 0.55)
      put(...f.world(sign * (f.a - 0.16), j), 0.75, 0.72);
  }
}
