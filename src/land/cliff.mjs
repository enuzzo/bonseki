// Where the ground is too steep to hold soil, the rock under it shows. The
// joints divide it into blocks (jointing.mjs); a block stands when most of it
// lies under the surface somebody modelled and something carries it. What is
// missing lies at the foot, the biggest pieces farthest. All of it becomes one
// mesh, and the drawn ground sinks out of its way.
import { plate } from "./plate.mjs";
import { meshHeight } from "../render/ground-ray.mjs";
import { elevation } from "./bathymetry.mjs";
import { hashCell, groundNoise } from "./landform.mjs";
import { rockOf } from "./lithology.mjs";
import { jointing, lattice3 } from "./jointing.mjs";
const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt, PI } =
  Math;

// Rock is modelled down to here below the water. Deeper, only the bed remains.
const deepest = -3.2;
export const triangleLimit = 200000;
const clamp = (v, a, b) => max(a, min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// The side most of the steep ground faces, before any brush. The joints of a
// place are laid from it once: a hillside splits parallel to itself.
export function hillside(s) {
  const p = plate(s),
    bins = new Float32Array(16),
    step = max(1.6, p.width / 40, p.length / 40);
  for (let z = -p.hz + step; z < p.hz; z += step)
    for (let x = -p.hx + step; x < p.hx; x += step) {
      const y = elevation(s, x, z);
      if (y < s.level - 0.5) continue;
      const a = elevation(s, x - 0.6, z) - elevation(s, x + 0.6, z),
        b = elevation(s, x, z - 0.6) - elevation(s, x, z + 0.6);
      if (hypot(a, b) < 0.9) continue;
      bins[((round((atan2(a, b) / PI) * 8) % 16) + 16) % 16] += hypot(a, b);
    }
  let best = 8,
    most = 0;
  for (let i = 0; i < 16; i++) {
    const sum = bins[i] + 0.7 * (bins[(i + 1) % 16] + bins[(i + 15) % 16]);
    if (sum > most) {
      most = sum;
      best = i;
    }
  }
  return (best * PI) / 8;
}

// Nodes whose ground is rock: steep, and not a lonely patch.
export function bareRock(s, height, p = plate(s)) {
  const { nx, nz } = p;
  const share = (s.rockiness ?? 64) / 100;
  const raw = new Uint8Array(p.size);
  const need = 1.42 - 0.62 * share;
  let any = false;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = p.x(i),
        z = p.z(j),
        y = height(x, z);
      if (y < s.level + deepest) continue;
      const grade =
        hypot(
          height(x - 0.6, z) - height(x + 0.6, z),
          height(x, z - 0.6) - height(x, z + 0.6),
        ) / 1.2;
      const patch = groundNoise(x * 0.31, z * 0.31, s.seed + 903);
      if (grade + 0.16 * patch > need) raw[j * nx + i] = 1;
    }
  const mask = new Uint8Array(p.size);
  const reach = max(1, round(0.8 * p.density));
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      let n = 0,
        all = 0;
      for (let v = max(0, j - reach); v <= min(nz - 1, j + reach); v++)
        for (let u = max(0, i - reach); u <= min(nx - 1, i + reach); u++) {
          n += raw[v * nx + u];
          all++;
        }
      if (n > all * 0.42) {
        mask[j * nx + i] = 1;
        any = true;
      }
    }
  return any ? mask : null;
}

// Mesh under construction. `wear` holds, per vertex, the metres to the nearest
// shut joint along each of the three families, and the light from the sky.
// `tone` is a number between 0 and 1 for the whole block.
function mason() {
  let position = new Float32Array(1 << 16),
    wear = new Float32Array(1 << 16),
    tone = new Float32Array(1 << 14),
    index = new Uint32Array(1 << 17),
    n = 0,
    m = 0;
  const grow = (a, need) => {
    if (a.length >= need) return a;
    const b = new a.constructor(max(need, 2 * a.length));
    b.set(a);
    return b;
  };
  return {
    vertex(p, edge, block) {
      position = grow(position, 3 * n + 3);
      wear = grow(wear, 4 * n + 4);
      position.set(p, 3 * n);
      tone = grow(tone, n + 1);
      wear.set(edge, 4 * n);
      wear[4 * n + 3] = 1;
      tone[n] = block;
      return n++;
    },
    quad(a, b, c, d) {
      index = grow(index, m + 6);
      index[m++] = a;
      index[m++] = b;
      index[m++] = c;
      index[m++] = a;
      index[m++] = c;
      index[m++] = d;
    },
    get triangles() {
      return m / 3;
    },
    done: () => ({
      position: position.slice(0, 3 * n),
      wear: wear.slice(0, 4 * n),
      tone: tone.slice(0, n),
      index: index.slice(0, m),
    }),
  };
}

// One block: a box in the space of the joints, with worn corners, a few broken
// off, and faces that are neither flat nor flush with their neighbours.
// `shown(axis, side, a, b)` tells which parts of a face are in the open.
function carve(out, block, pitch, seed) {
  const { lo, hi, key, corner, cuts, shown, place, open, wide } = block;
  const lines = [0, 1, 2].map((k) => {
    const L = hi[k] - lo[k],
      r = min(corner[2 * k], 0.46 * L),
      e = min(corner[2 * k + 1], 0.46 * L);
    const inner = L - r - e,
      n = max(1, round(inner / pitch));
    // A tight joint needs one step at its lip, a worn corner two.
    const list = r > 0.08 ? [0, 0.32 * r] : r > 0 ? [0] : [];
    for (let i = 0; i <= n; i++) list.push(r + (inner * i) / n);
    if (e > 0.08) list.push(L - 0.32 * e);
    if (e > 0) list.push(L);
    return { list, r, e, L };
  });
  const size = lines.map((l) => l.list.length);
  const made = new Map();
  const tone = (key >>> 8) / 16777216;
  function vertex(i) {
    const name = (i[0] * 512 + i[1]) * 512 + i[2];
    let v = made.get(name);
    if (v !== undefined) return v;
    const q = [0, 0, 0],
      d = [0, 0, 0];
    const edge = [1, 1, 1];
    let len = 0;
    for (let k = 0; k < 3; k++) {
      const { list, r, e, L } = lines[k];
      const t = list[i[k]];
      const c = clamp(t, r, L - e);
      q[k] = c;
      d[k] = t < c && r > 0 ? (t - c) / r : t > c && e > 0 ? (t - c) / e : 0;
      len += d[k] * d[k];
    }
    // Whatever a block has lost, it keeps its full section where it touches
    // the next one: the joint stays shut.
    let free = 1;
    if (shown)
      for (let k = 0; k < 3; k++) {
        const near = lines[k].list[i[k]],
          far = lines[k].L - near;
        if (!wide[2 * k]) {
          free *= smooth(0, 0.3, near);
          edge[k] = min(edge[k], near);
        }
        if (!wide[2 * k + 1]) {
          free *= smooth(0, 0.3, far);
          edge[k] = min(edge[k], far);
        }
      }
    if (len > 0) {
      len = sqrt(len);
      for (let k = 0; k < 3; k++) {
        const r = d[k] < 0 ? lines[k].r : lines[k].e;
        q[k] += d[k] * r * (1 - free + free / len);
      }
    }
    for (const c of cuts) {
      const over =
        free * ((q[0] - c[3]) * c[0] + (q[1] - c[4]) * c[1] + (q[2] - c[5]) * c[2]);
      if (over > 0) {
        q[0] -= over * c[0];
        q[1] -= over * c[1];
        q[2] -= over * c[2];
      }
    }
    // What each open face has lost.
    for (let k = 0; k < 3; k++)
      for (let side = 0; side < 2; side++) {
        const f = open[2 * k + side];
        if (!f) continue;
        const t = side ? q[k] / lines[k].L : 1 - q[k] / lines[k].L;
        if (t < 0.4) continue;
        const u = (k + 1) % 3,
          v = (k + 2) % 3;
        const a = q[u] / lines[u].L - 0.5,
          b = q[v] / lines[v].L - 0.5;
        // A face is what two or three breaks have left, not one plane.
        let back = f[0];
        for (let i = 0; i < f.length; i += 3)
          back = max(back, f[i] + f[i + 1] * a + f[i + 2] * b);
        back *= free;
        // The break itself belongs to the joint, so it runs on through the
        // blocks that share it and their faces stay flush.
        if (shown) {
          let bare = 1;
          if (wide[2 * k + side] < 9)
            bare =
              (shown(k, side, lo[u] + q[u] - 0.1, lo[v] + q[v] - 0.1) +
                shown(k, side, lo[u] + q[u] + 0.1, lo[v] + q[v] - 0.1) +
                shown(k, side, lo[u] + q[u] - 0.1, lo[v] + q[v] + 0.1) +
                shown(k, side, lo[u] + q[u] + 0.1, lo[v] + q[v] + 0.1)) /
              4;
          back += bare * (k === 2 ? 0.45 : 1) * scars(lo[u] + q[u], lo[v] + q[v], seed + 7 * k);
        }
        back = min(back, 0.45 * lines[k].L) * smooth(0.4, 1, t);
        q[k] += side ? -back : back;
      }
    v = out.vertex(place(lo[0] + q[0], lo[1] + q[1], lo[2] + q[2]), edge, tone);
    made.set(name, v);
    return v;
  }
  for (let k = 0; k < 3; k++)
    for (let side = 0; side < 2; side++) {
      const a = (k + 1) % 3,
        b = (k + 2) % 3;
      const A = lines[a].list,
        B = lines[b].list;
      const see = [];
      let some = false;
      for (let v = 0; v < size[b] - 1; v++)
        for (let u = 0; u < size[a] - 1; u++) {
          const w =
            shown?.(k, side, lo[a] + (A[u] + A[u + 1]) / 2, lo[b] + (B[v] + B[v + 1]) / 2) ??
            true;
          see.push(w);
          some ||= w;
        }
      if (!some) continue;
      const W = size[a] - 1,
        H = size[b] - 1;
      const seen = (u, v) => u >= 0 && v >= 0 && u < W && v < H && see[v * W + u];
      for (let v = 0; v < H; v++)
        for (let u = 0; u < W; u++) {
          // One square more than what is in the open, to pass under the lip of
          // the block beside it.
          if (!seen(u, v) && !seen(u - 1, v) && !seen(u + 1, v) && !seen(u, v - 1) && !seen(u, v + 1))
            continue;
          const at = (x, y) => {
            const i = [0, 0, 0];
            i[k] = side ? size[k] - 1 : 0;
            i[a] = x;
            i[b] = y;
            return vertex(i);
          };
          const c = [at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)];
          if (side) out.quad(c[0], c[1], c[2], c[3]);
          else out.quad(c[3], c[2], c[1], c[0]);
        }
    }
}

// Rock breaks in shallow scoops that meet in blunt ridges. Metres of recess at
// a point of a joint plane.
function scars(a, b, seed) {
  const size = 1.7;
  const i0 = floor(a / size),
    j0 = floor(b / size);
  let least = 9;
  for (let j = j0 - 1; j <= j0 + 1; j++)
    for (let i = i0 - 1; i <= i0 + 1; i++) {
      const h = hashCell(i, j, seed + 811);
      const x = a - (i + (h & 255) / 255) * size,
        y = b - (j + ((h >>> 8) & 255) / 255) * size;
      const turn = ((h >>> 16) & 255) * 0.02464,
        lean = 0.2 * (((h >>> 24) & 255) / 255) ** 1.5;
      const out =
        0.09 * (((h >>> 5) & 63) / 63) +
        lean * (cos(turn) * x + sin(turn) * y) +
        0.07 * (x * x + y * y);
      if (out < least) least = out;
    }
  return clamp(0.2 - least, 0, 0.4);
}

const none = { mesh: null };

export function cliff(s, height, blocked = () => false) {
  const record = rockOf(s);
  if (!record) return none;
  const p = plate(s),
    { nx, nz } = p;
  const mask = bareRock(s, height, p);
  if (!mask) return none;
  const joints = jointing(record, s.seed, hillside(s));
  const { toJoints, toWorld, leafIn, visit } = joints;

  // Tiles of the plate with the range of the ground, to skip blocks quickly.
  const tile = max(1.6, 4 * p.pitch),
    tx = ceil(p.width / tile),
    tz = ceil(p.length / tile);
  const low = new Float32Array(tx * tz).fill(1e3),
    high = new Float32Array(tx * tz).fill(-1e3),
    rocky = new Uint8Array(tx * tz);
  let top = -1e3,
    bottom = 1e3;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = p.x(i),
        z = p.z(j),
        y = height(x, z);
      // A node on the line between two tiles belongs to both.
      for (const u of [floor((x + p.hx - 0.01) / tile), floor((x + p.hx + 0.01) / tile)])
        for (const v of [floor((z + p.hz - 0.01) / tile), floor((z + p.hz + 0.01) / tile)]) {
          if (u < 0 || v < 0 || u >= tx || v >= tz) continue;
          const t = v * tx + u;
          low[t] = min(low[t], y);
          high[t] = max(high[t], y);
          if (mask[j * nx + i]) rocky[t] = 1;
        }
      if (mask[j * nx + i]) {
        top = max(top, y);
        bottom = min(bottom, y);
      }
    }
  let near = [];
  visit(
    [-p.hx, p.hx, max(bottom, s.level + deepest) - 1, top + 0.5, -p.hz, p.hz],
    (c, r) => {
      let a = 1e3,
        b = -1e3,
        some = false;
      for (
        let v = max(0, floor((c[2] - r + p.hz) / tile));
        v <= min(tz - 1, floor((c[2] + r + p.hz) / tile));
        v++
      )
        for (
          let u = max(0, floor((c[0] - r + p.hx) / tile));
          u <= min(tx - 1, floor((c[0] + r + p.hx) / tile));
          u++
        ) {
          const t = v * tx + u;
          if (!rocky[t]) continue;
          some = true;
          a = min(a, low[t]);
          b = max(b, high[t]);
        }
      return !some || c[1] - r > b || c[1] + r < a - 1.2;
    },
    (leaf) => near.push(leaf),
  );

  // How much of each block the surface covers.
  const share = (s.rockiness ?? 64) / 100;
  const spot = [0, 0, 0];
  for (let n = 0; n < near.length; n++) {
    const leaf = near[n];
    const { centre } = leaf;
    let under = 0,
      rock = 0,
      free = true,
      deep = 1e3;
    for (let i = 0; i < 27; i++) {
      const a = (i % 3) * 0.4 + 0.1,
        b = (floor(i / 3) % 3) * 0.4 + 0.1,
        c = floor(i / 9) * 0.4 + 0.1;
      toWorldNear(joints, leaf, a, b, c, spot);
      const x = clamp(spot[0], -p.hx, p.hx),
        z = clamp(spot[2], -p.hz, p.hz);
      const y = height(x, z);
      if (spot[1] < y - 0.05) under++;
      deep = min(deep, y - spot[1]);
      if (mask[p.node(x, z)]) rock++;
      if (spot[1] > y - 0.12 && blocked(x, z, 0.25)) free = false;
    }
    leaf.cover = under / 27;
    leaf.rock = rock > 0;
    // What the surface cuts too deeply has broken again: a part of it stands.
    const longest = max(...leaf.hi.map((v, k) => v - leaf.lo[k]));
    if (
      leaf.rock &&
      (free ? longest > 2.3 && leaf.cover > 0.22 && leaf.cover < 0.52 : longest > 1 && leaf.cover > 0.4)
    ) {
      const parts = visit.part(leaf);
      if (parts) {
        near.push(...parts);
        leaf.broken = true;
        continue;
      }
    }
    // Broken ground: blocks go missing together, not one here and one there.
    const loss = lattice3(centre[0] / 3.1, centre[1] / 2.6, centre[2] / 3.1, s.seed + 211);
    const missing = leaf.rock && deep < 0.35 && loss > 0.62 - 0.42 * share && leaf.cover < 0.93;
    leaf.stands = leaf.cover > 0.5 && free && !missing;
    leaf.gone = leaf.rock && missing && leaf.cover > 0.5;
    leaf.kept = !free;
    leaf.known = true;
  }
  near = near.filter((leaf) => !leaf.broken);
  // Nothing hangs in the air: from the bottom up, a block needs stone or
  // ground under half of its base, or the rock behind it.
  near.sort((a, b) => a.centre[1] - b.centre[1]);
  const stands = (q) => {
    const leaf = leafIn(q);
    if (leaf.known) return leaf.stands;
    const c = toWorld(q[0], q[1], q[2], spot);
    return c[1] < height(clamp(c[0], -p.hx, p.hx), clamp(c[2], -p.hz, p.hz));
  };
  for (const leaf of near) {
    if (!leaf.stands) continue;
    let held = 0;
    for (let i = 0; i < 9; i++) {
      const q = [
        leaf.lo[0] + (leaf.hi[0] - leaf.lo[0]) * (0.17 + 0.33 * (i % 3)),
        leaf.lo[1] + (leaf.hi[1] - leaf.lo[1]) * (0.17 + 0.33 * floor(i / 3)),
        leaf.lo[2] - 0.04,
      ];
      if (stands(q)) held++;
    }
    leaf.held = held / 9;
    if (held < 5) {
      leaf.stands = false;
      leaf.gone = leaf.rock;
    }
  }

  // Weather opens a face from the outside. A gap under a standing block, or
  // between two, is a block that never had the room to come out.
  const met = (leaf, axis, side) => {
    const q = [0, 0, 0],
      a = (axis + 1) % 3,
      b = (axis + 2) % 3;
    let n = 0;
    for (let i = 0; i < 9; i++) {
      q[axis] = side ? leaf.hi[axis] + 0.04 : leaf.lo[axis] - 0.04;
      q[a] = leaf.lo[a] + (leaf.hi[a] - leaf.lo[a]) * (0.17 + 0.33 * (i % 3));
      q[b] = leaf.lo[b] + (leaf.hi[b] - leaf.lo[b]) * (0.17 + 0.33 * floor(i / 3));
      if (stands(q)) n++;
    }
    return n / 9;
  };
  for (let i = near.length - 1; i >= 0; i--) {
    const leaf = near[i];
    if (leaf.stands || leaf.kept || leaf.cover < 0.08) continue;
    if (
      met(leaf, 2, 1) > 0.4 ||
      (min(met(leaf, 0, 0), met(leaf, 0, 1)) > 0.5 && met(leaf, 2, 0) > 0.5) ||
      (min(met(leaf, 1, 0), met(leaf, 1, 1)) > 0.5 && met(leaf, 2, 0) > 0.5)
    ) {
      leaf.stands = true;
      leaf.gone = false;
    }
  }

  const out = mason();
  const area = mask.reduce((a, b) => a + b, 0) * p.pitch ** 2;
  // Finer where there is little rock, within the triangles allowed.
  const pitch = clamp(sqrt(area / 6000), 0.24, 1.2);
  const wall = [];
  for (const leaf of near) {
    if (!leaf.stands) continue;
    const block = dress(leaf);
    if (!block) continue;
    const before = out.triangles;
    carve(out, block, pitch, s.seed);
    if (out.triangles > before) wall.push(leaf);
  }

  // Which faces of a block are in the open, and how they have weathered.
  function dress(leaf) {
    const { lo, hi, key, centre } = leaf;
    const rnd = (k) => hashCell(key, k, 313) / 4294967296;
    const size = [0, 1, 2].map((k) => hi[k] - lo[k]);
    const shown = (k, side, a, b) => {
      const q = [0, 0, 0];
      q[k] = side ? hi[k] + 0.03 : lo[k] - 0.03;
      q[(k + 1) % 3] = a;
      q[(k + 2) % 3] = b;
      return !stands(q);
    };
    const wide = [];
    let some = false;
    for (let k = 0; k < 3; k++)
      for (let side = 0; side < 2; side++) {
        let n = 0;
        const a = (k + 1) % 3,
          b = (k + 2) % 3;
        for (let i = 0; i < 9; i++)
          if (
            shown(
              k,
              side,
              lo[a] + size[a] * (0.12 + 0.38 * (i % 3)),
              lo[b] + size[b] * (0.12 + 0.38 * floor(i / 3)),
            )
          )
            n++;
        wide.push(n);
        some ||= n > 0;
      }
    if (!some) return null;
    // Longest in the weather: the top of the hill, and the reach of the lake.
    const wet = 1 - smooth(0.35, 1.5, abs(centre[1] - s.level - 0.3));
    const crest = wide[5] > 4 ? smooth(0.55, 1, leaf.held ?? 1) * (0.25 + 0.75 * rnd(40)) : 0;
    // One block in four on the crest has been rounded into a corestone.
    const worn = max(wet * (0.3 + 0.7 * rnd(41)), crest * (rnd(39) < 0.27 ? 0.9 : 0.16));
    const [sharp, blunt] = record.corner;
    const least = min(...size);
    // Only a free edge wears round. Where two blocks touch, the joint between
    // them stays a hairline.
    const corner = wide.map((o, i) =>
      o
        ? sharp + (blunt - sharp) * rnd(42 + i) + worn * record.worn * least * (0.4 + 1.1 * rnd(48 + i))
        : 0,
    );
    const open = wide.map((o, i) => {
      if (!o || i === 4) return null;
      const L = size[i >> 1],
        U = size[((i >> 1) + 1) % 3],
        V = size[((i >> 1) + 2) % 3];
      // One face in three stands back from its neighbours or leans.
      const apart = rnd(54 + i) < 0.34 ? rnd(57 + i) : 0;
      const f = [0.22 * apart * apart, 0.12 * apart * (rnd(60 + i) - 0.5) * U, 0.12 * apart * (rnd(66 + i) - 0.5) * V];
      for (let n = 0; n < (apart ? 2 : 0); n++) {
        const a = 6.283 * rnd(72 + 6 * n + i),
          g = 0.16 + 0.5 * rnd(84 + 6 * n + i) ** 1.6,
          reach = 0.12 + 0.5 * rnd(96 + 6 * n + i);
        const u = g * cos(a) * U,
          v = g * sin(a) * V;
        // Starts `reach` of the way from the middle to the edge it points at.
        f.push(-reach * 0.5 * (abs(u) + abs(v)), u, v);
      }
      return f.map((c) => c * min(1, 0.5 + 0.5 * L));
    });
    return {
      lo, hi, key, corner, shown, wide, open,
      cuts: breaks(size, wide, rnd, worn),
      place: (a, b, c) => settle(toWorld(a, b, c), key),
    };
  }
  // Broken corners and edges. Each cut is a plane through a point near an open
  // corner; the block keeps what lies behind it.
  function breaks(size, wide, rnd, worn, extra = 0) {
    const cuts = [];
    const n = floor(1 + 2.6 * rnd(80) + extra);
    for (let i = 0; i < n; i++) {
      const pick = [0, 1, 2].map((k) => {
        const a = wide[2 * k],
          b = wide[2 * k + 1];
        return a && b ? (rnd(90 + 7 * i + k) < 0.5 ? 0 : 1) : a ? 0 : b ? 1 : -1;
      });
      const free = pick.filter((v) => v >= 0).length;
      if (free < 2) continue;
      // Leave one axis out to break an edge instead of a corner.
      const leave = rnd(120 + i) < 0.55 ? floor(rnd(130 + i) * 3) : -1;
      const v = pick.map((side, k) =>
        side < 0
          ? 0.12 * (rnd(140 + 5 * i + k) - 0.5)
          : (side ? 1 : -1) * (k === leave ? 0.16 * (rnd(150 + i) - 0.3) : 0.35 + rnd(160 + 5 * i + k)),
      );
      const len = hypot(...v);
      const depth = min(...size) * (0.08 + 0.42 * rnd(180 + i) ** 1.5);
      const at = [0, 1, 2].map(
        (k) => (pick[k] < 0 ? size[k] / 2 : pick[k] ? size[k] : 0),
      );
      const u = v.map((c) => c / len);
      cuts.push([...u, ...at.map((c, k) => c - u[k] * depth)]);
    }
    return cuts;
  }
  // Slight relief that belongs to the place of a point, so that the faces of a
  // block still meet, and the straight cut at the edge of the plate.
  function settle(q, key) {
    const [x, y, z] = q;
    for (let k = 0; k < 3; k++)
      q[k] +=
        0.075 * lattice3(x * 0.8 + 9 * k, y * 0.8, z * 0.8, s.seed + 301 + k) +
        0.018 * lattice3(x * 2.7, y * 2.7 + 9 * k, z * 2.7, s.seed + 311 + k);
    q[0] = clamp(q[0], -p.hx, p.hx);
    q[2] = clamp(q[2], -p.hz, p.hz);
    return q;
  }

  const wallTriangles = out.triangles;
  const rubble = scree();
  // Fragments that fell: they slide down the ground until it is gentle enough
  // to keep them, big ones farther, and rest on the ground or on each other.
  function scree() {
    const list = [];
    const { largest, median, angle } = record.rubble;
    const hold = Math.tan((angle * PI) / 180);
    const wishes = [];
    for (const leaf of near) {
      // Besides the gaps in the wall, some of what once stood in front of it.
      const outer = !leaf.stands && leaf.rock && leaf.cover > 0.1 && leaf.key % 100 < 34 * share;
      if (!leaf.gone && !outer) continue;
      const rnd = (k) => hashCell(leaf.key, k, 727) / 4294967296;
      const size = [0, 1, 2].map((k) => leaf.hi[k] - leaf.lo[k]);
      const n = 1 + floor(2.2 * rnd(0));
      for (let i = 0; i < n; i++) {
        const k = i ? 0.22 + 0.4 * rnd(1 + i) : 0.62 + 0.38 * rnd(1);
        const d = size.map((L, a) =>
          clamp(L * k * (0.75 + 0.4 * rnd(10 + 3 * i + a)), 0.22, largest),
        );
        wishes.push({ leaf, rnd: (c) => rnd(100 * (i + 1) + c), d, big: Math.cbrt(d[0] * d[1] * d[2]) });
      }
    }
    // Same order whatever happened elsewhere.
    wishes.sort((a, b) => b.big - a.big || a.leaf.key - b.leaf.key);
    const slope = (x, z) => {
      const a = height(x - 0.5, z) - height(x + 0.5, z),
        b = height(x, z - 0.5) - height(x, z + 0.5);
      return [a, b, hypot(a, b)];
    };
    for (const { leaf, rnd, d, big } of wishes) {
      let x = leaf.centre[0] + 0.8 * (rnd(1) - 0.5),
        z = leaf.centre[2] + 0.8 * (rnd(2) - 0.5);
      let run = (0.3 + 1.1 * big) * (0.5 + rnd(3)),
        dx = 0,
        dz = 0;
      for (let i = 0; i < 90; i++) {
        const [a, b, g] = slope(x, z);
        if (g > 1e-3) {
          dx = 0.6 * dx + (0.4 * a) / g;
          dz = 0.6 * dz + (0.4 * b) / g;
        }
        if (g < hold * 0.96) {
          run -= 0.3;
          if (run < 0) break;
        }
        const l = max(1e-3, hypot(dx, dz));
        x += (0.3 * dx) / l;
        z += (0.3 * dz) / l;
      }
      const wide = 0.5 * max(d[0], d[1]);
      let ok = false;
      for (let i = 0; i < 12 && !ok; i++) {
        const a = i * 2.4 + 6.28 * rnd(5),
          r = i * 0.16 * (0.5 + big);
        const u = x + r * cos(a),
          v = z + r * sin(a);
        if (
          p.margin(u, v) < wide + 0.3 ||
          height(u, v) < s.level + deepest ||
          slope(u, v)[2] > hold ||
          blocked(u, v, wide + 0.25)
        )
          continue;
        if (list.some((o) => hypot(o.x - u, o.z - v) < 0.8 * (o.wide + wide))) continue;
        ok = true;
        x = u;
        z = v;
      }
      if (!ok) continue;
      list.push({ x, z, wide, d, big, rnd, key: leaf.key });
    }
    for (const r of list) {
      const { x, z, d, rnd } = r;
      const [a, b] = slope(x, z);
      // Lies on its largest face, along the ground, a little askew.
      const [w2, w1, h] = d.slice().sort((q, t) => t - q);
      const nrm = [a, 1, b];
      const l = hypot(...nrm);
      const up = [
        nrm[0] / l + 0.34 * (rnd(20) - 0.5),
        nrm[1] / l,
        nrm[2] / l + 0.34 * (rnd(21) - 0.5),
      ];
      const ul = hypot(...up);
      up.forEach((c, k) => (up[k] = c / ul));
      const yaw = 6.283 * rnd(22);
      let ex = [cos(yaw), 0, sin(yaw)];
      const dd = ex[0] * up[0] + ex[2] * up[2];
      ex = ex.map((c, k) => c - dd * up[k]);
      const el = hypot(...ex);
      ex = ex.map((c) => c / el);
      const ez = [
        ex[1] * up[2] - ex[2] * up[1],
        ex[2] * up[0] - ex[0] * up[2],
        ex[0] * up[1] - ex[1] * up[0],
      ];
      // Sit on the lowest ground under the four corners.
      let y = 1e3;
      for (let i = 0; i < 4; i++) {
        const u = 0.36 * w2 * (i & 1 ? 1 : -1),
          v = 0.36 * w1 * (i & 2 ? 1 : -1);
        const X = x + u * ex[0] + v * ez[0],
          Z = z + u * ex[2] + v * ez[2];
        y = min(y, height(X, Z) - u * ex[1] - v * ez[1]);
      }
      y += (0.5 - 0.07 - 0.05 * rnd(23)) * h;
      r.y = y;
      r.h = h;
      const size = [w2, w1, h];
      const wet = 1 - smooth(0.2, 1.2, y - s.level);
      const worn = max(0.55 * wet, 0.18 + 0.3 * rnd(24));
      const wide = [9, 9, 9, 9, 9, 9];
      carve(
        out,
        {
          lo: [0, 0, 0],
          hi: size,
          key: hashCell(r.key, floor(rnd(25) * 1e6), 3),
          corner: wide.map((_, k) => record.corner[1] + worn * record.worn * h * (0.4 + 0.9 * rnd(400 + k))),
          cuts: breaks(size, wide, (k) => rnd(200 + k), worn, 2.5),
          wide,
          open: wide.map((_, i) => [0, 0.14 * (rnd(30 + i) - 0.5) * h, 0.14 * (rnd(37 + i) - 0.5) * h]),
          shown: null,
          place: (a1, b1, c1) => {
            const u = a1 - w2 / 2,
              v = b1 - w1 / 2,
              t = c1 - h / 2;
            return settle(
              [
                x + u * ex[0] - v * ez[0] + t * up[0],
                y + u * ex[1] - v * ez[1] + t * up[1],
                z + u * ex[2] - v * ez[2] + t * up[2],
              ],
            );
          },
        },
        clamp(r.big / 3.4, 0.16, pitch * 1.2),
        s.seed,
      );
    }
    return list;
  }

  const mesh = out.done();
  mesh.normal = normals(mesh);

  // Height of the rock on a fine raster: plants stand on it, the ground sinks
  // under it, and it says how much sky each point sees.
  const fine = max(0.2, p.pitch / 2),
    fx = round(p.width / fine) + 1,
    fz = round(p.length / fine) + 1;
  const roof = new Float32Array(fx * fz).fill(-1e3);
  rasterise(mesh, wallTriangles, roof, fine, fx, fz, p);
  const sink = lower();
  rasterise(mesh, wallTriangles, roof, fine, fx, fz, p, true);
  const soil = meshHeight((k) => sink[k], p);
  bury(mesh, (x, z) => height(x, z) - soil(x, z));
  light(mesh, roof, fine, fx, fz, p, height);

  // The ground sinks just behind the lowest rock around each node. Where rock
  // ends, soil comes down to it in a bank no steeper than soil can be.
  function lower() {
    const own = new Float32Array(p.size),
      ground = new Float32Array(p.size);
    const bare = [];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        own[k] = ground[k] = height(p.x(i), p.z(j));
        const u = round((p.x(i) + p.hx) / fine),
          v = round((p.z(j) + p.hz) / fine);
        // Among the rock it goes below everything within two nodes, so that no
        // cell of it can lean out between two blocks.
        const r = max(1, round((mask[k] ? 2 : 1) * (p.pitch / fine)));
        let n = 0,
          all = 0,
          least = 1e3;
        for (let b = max(0, v - r); b <= min(fz - 1, v + r); b++)
          for (let a = max(0, u - r); a <= min(fx - 1, u + r); a++) {
            all++;
            const y = roof[b * fx + a];
            if (y > -999) {
              n++;
              least = min(least, y);
            }
          }
        if (n > (mask[k] ? 0 : 0.7 * all))
          ground[k] = min(own[k], least - (mask[k] ? 0.3 : 0.16));
        else if (mask[k]) bare.push(k);
      }
    const rest = new Uint8Array(p.size);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        rest[k] =
          mask[k] || blocked(p.x(i), p.z(j), 0.3) ? 1 : 0;
      }
    // Rock with no block left on it follows the ground beside it.
    for (const k of bare)
      for (const d of [-1, 1, -nx, nx])
        if (k + d >= 0 && k + d < p.size) ground[k] = min(ground[k], ground[k + d]);
    const step = 1.05 * p.pitch;
    const pass = (k, d) => {
      if (rest[k]) return;
      const fall = ground[k + d] + max(step * (abs(d) === 1 || abs(d) === nx ? 1 : 1.41), own[k] - own[k + d]);
      if (ground[k + d] < own[k + d] - 0.01 && fall < ground[k]) ground[k] = fall;
    };
    for (let turn = 0; turn < 2; turn++) {
      for (let j = 1; j < nz - 1; j++)
        for (let i = 1; i < nx - 1; i++)
          for (const d of [-1, -nx, -nx - 1, -nx + 1]) pass(j * nx + i, d);
      for (let j = nz - 2; j > 0; j--)
        for (let i = nx - 2; i > 0; i--)
          for (const d of [1, nx, nx + 1, nx - 1]) pass(j * nx + i, d);
    }
    for (let k = 0; k < p.size; k++) ground[k] = max(0, own[k] - ground[k]);
    return ground;
  }

  const at = (x, z) =>
    roof[
      clamp(round((z + p.hz) / fine), 0, fz - 1) * fx +
        clamp(round((x + p.hx) / fine), 0, fx - 1)
    ];
  // Highest rock around each node, for whoever swims or sails.
  const tops = new Float32Array(p.size).fill(-60);
  const wide = max(1, round(p.pitch / 2 / fine));
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const u = round((p.x(i) + p.hx) / fine),
        v = round((p.z(j) + p.hz) / fine);
      let y = -60;
      for (let b = max(0, v - wide); b <= min(fz - 1, v + wide); b++)
        for (let a = max(0, u - wide); a <= min(fx - 1, u + wide); a++)
          y = max(y, roof[b * fx + a]);
      tops[j * nx + i] = y;
    }
  // What one stands on: the rock where it covers the sunken ground.
  const stand = Object.assign(
    (x, z) => {
      return max(height(x, z) - soil(x, z), at(x, z));
    },
    { plate: p },
  );
  // A tree needs a ledge with room for its roots, and few ledges have one.
  const barren = (x, z) => {
    if (!mask[p.node(x, z)]) return false;
    const y = stand(x, z);
    for (let i = 0; i < 6; i++)
      if (abs(stand(x + 0.7 * cos(i * 1.047), z + 0.7 * sin(i * 1.047)) - y) > 0.4)
        return true;
    return hashCell(round(x * 8), round(z * 8), s.seed + 17) % 100 > 13;
  };
  return {
    mesh,
    barren,
    sink,
    tops,
    stand,
    rubble,
    blocks: wall,
    joints,
    mask,
    stats: { near: near.length, wall: wallTriangles, all: mesh.index.length / 3, pitch },
  };
}

function toWorldNear(joints, { lo, hi, centre }, a, b, c, out) {
  const { M } = joints;
  const u = (hi[0] - lo[0]) * (a - 0.5),
    v = (hi[1] - lo[1]) * (b - 0.5),
    t = (hi[2] - lo[2]) * (c - 0.5);
  for (let k = 0; k < 3; k++)
    out[k] = centre[k] + u * M[0][k] + v * M[1][k] + t * M[2][k];
  return out;
}

function normals({ position: P, index: I }) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < I.length; i += 3) {
    const a = 3 * I[i],
      b = 3 * I[i + 1],
      c = 3 * I[i + 2];
    const ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      N[k] += x;
      N[k + 1] += y;
      N[k + 2] += z;
    }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l;
    N[i + 1] /= l;
    N[i + 2] /= l;
  }
  return N;
}

// Leaves out what the ground hides, and the vertices nobody uses any more.
function bury(mesh, ground) {
  const { position: P, normal: N, wear, tone, index: I } = mesh;
  const under = new Uint8Array(P.length / 3);
  for (let i = 0; i < under.length; i++)
    under[i] = P[3 * i + 1] < ground(P[3 * i], P[3 * i + 2]) - 0.06 ? 1 : 0;
  const name = new Int32Array(under.length).fill(-1);
  let n = 0,
    m = 0;
  for (let i = 0; i < I.length; i += 3) {
    if (under[I[i]] && under[I[i + 1]] && under[I[i + 2]]) continue;
    for (let k = 0; k < 3; k++) {
      const v = I[i + k];
      if (name[v] < 0) name[v] = n++;
      I[m++] = name[v];
    }
  }
  const pick = (a, w) => {
    const b = new Float32Array(n * w);
    for (let i = 0; i < name.length; i++)
      if (name[i] >= 0) for (let k = 0; k < w; k++) b[name[i] * w + k] = a[i * w + k];
    return b;
  };
  mesh.position = pick(P, 3);
  mesh.normal = pick(N, 3);
  mesh.wear = pick(wear, 4);
  mesh.tone = pick(tone, 1);
  mesh.index = I.slice(0, m);
}

function rasterise({ position: P, index: I }, walls, roof, step, fx, fz, p, rest) {
  for (let i = rest ? 3 * walls : 0; i < (rest ? I.length : 3 * walls); i += 3) {
    const a = 3 * I[i],
      b = 3 * I[i + 1],
      c = 3 * I[i + 2];
    const ax = (P[a] + p.hx) / step,
      az = (P[a + 2] + p.hz) / step,
      bx = (P[b] + p.hx) / step,
      bz = (P[b + 2] + p.hz) / step,
      cx = (P[c] + p.hx) / step,
      cz = (P[c + 2] + p.hz) / step;
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (abs(det) < 1e-9) continue;
    for (let v = max(0, ceil(min(az, bz, cz))); v <= min(fz - 1, max(az, bz, cz)); v++)
      for (let u = max(0, ceil(min(ax, bx, cx))); u <= min(fx - 1, max(ax, bx, cx)); u++) {
        const k = ((bz - cz) * (u - cx) + (cx - bx) * (v - cz)) / det,
          l = ((cz - az) * (u - cx) + (ax - cx) * (v - cz)) / det;
        if (k < -1e-6 || l < -1e-6 || k + l > 1 + 1e-6) continue;
        const y = k * P[a + 1] + l * P[b + 1] + (1 - k - l) * P[c + 1];
        if (y > roof[v * fx + u]) roof[v * fx + u] = y;
      }
  }
}

// Share of the sky above each vertex, from the horizon in six directions.
function light(mesh, roof, step, fx, fz, p, height) {
  const { position: P, normal: N, wear } = mesh;
  const base = new Float32Array(roof.length);
  for (let v = 0; v < fz; v++)
    for (let u = 0; u < fx; u++) {
      const k = v * fx + u;
      base[k] = roof[k] > -999 ? roof[k] : height(u * step - p.hx, v * step - p.hz) - 0.1;
    }
  const reach = [0.35, 0.9, 2.4];
  for (let i = 0, n = P.length / 3; i < n; i++) {
    const x = P[3 * i] + 0.1 * N[3 * i],
      y = P[3 * i + 1] + 0.1 * N[3 * i + 1],
      z = P[3 * i + 2] + 0.1 * N[3 * i + 2];
    let sum = 0,
      weight = 0;
    for (let d = 0; d < 6; d++) {
      const a = d * 1.0472 + 0.3,
        c = cos(a),
        q = sin(a);
      const face = 0.35 + max(0, c * N[3 * i] + q * N[3 * i + 2]);
      let h = 0;
      for (const r of reach) {
        const u = clamp(round((x + c * r + p.hx) / step), 0, fx - 1),
          v = clamp(round((z + q * r + p.hz) / step), 0, fz - 1);
        const up = base[v * fx + u] - y;
        if (up > 0) h = max(h, up / hypot(up, r));
      }
      sum += face * (1 - h);
      weight += face;
    }
    wear[4 * i + 3] = sum / weight;
  }
}
