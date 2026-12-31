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
  if (!any) return null;
  // A strip of soil two steps wide between rock and rock would hang in the air
  // when a block under it is missing.
  const reachable = grown(mask, p, 2).map((v) => 1 - v);
  return grown(reachable, p, 2).map((v) => 1 - v);
}

// Mesh under construction. `wear` holds, per vertex, the metres to the nearest
// shut joint along each of the three families, and the light from the sky.
// `tone` holds a number between 0 and 1 for the whole block, and the metres
// down from its top.
function mason() {
  let position = new Float32Array(1 << 16),
    wear = new Float32Array(1 << 16),
    tone = new Float32Array(1 << 15),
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
      tone = grow(tone, 2 * n + 2);
      wear.set(edge, 4 * n);
      wear[4 * n + 3] = 1;
      tone.set(block, 2 * n);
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
      tone: tone.slice(0, 2 * n),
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
      // A line in the middle, or the distance from two shut sides reads 0
      // all over the face.
      n = max(wide[2 * k] || wide[2 * k + 1] ? 1 : 2, round(inner / pitch));
    // A tight joint needs one step at its lip, a worn corner two.
    const list = r > 0.08 ? [0, 0.32 * r] : r > 0 ? [0] : [];
    for (let i = 0; i <= n; i++) list.push(r + (inner * i) / n);
    if (e > 0.08) list.push(L - 0.32 * e);
    if (e > 0) list.push(L);
    // The nearest line moves to where a break meets the edge, so that the
    // break is as straight as the plane that made it.
    const moved = new Set([0, list.length - 1]);
    for (const c of cuts) {
      const t =
        c[k] > 0.05 ? L - c[6] / c[k] : c[k] < -0.05 ? -c[6] / c[k] : -1;
      if (t < r + 0.04 || t > L - e - 0.04) continue;
      let best = -1;
      for (let i = 1; i < list.length - 1; i++)
        if (
          list[i] >= r &&
          list[i] <= L - e &&
          (best < 0 || abs(list[i] - t) < abs(list[best] - t))
        )
          best = i;
      if (
        best < 0 ||
        moved.has(best) ||
        t < list[best - 1] + 0.03 ||
        t > list[best + 1] - 0.03
      )
        continue;
      if (list[best] === r || list[best] === L - e) continue;
      list[best] = t;
      moved.add(best);
    }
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
        for (let side = 0; side < 2; side++) {
          const away = side ? far : near,
            o = wide[2 * k + side];
          if (away > (o ? 0.3 : 1) || o > 8) continue;
          const a = (k + 1) % 3,
            b = (k + 2) % 3;
          // In a face that is open in part, each point asks for itself.
          if (
            o &&
            shown(
              k,
              side,
              lo[a] + clamp(lines[a].list[i[a]], 0.02, lines[a].L - 0.02),
              lo[b] + clamp(lines[b].list[i[b]], 0.02, lines[b].L - 0.02),
            )
          )
            continue;
          free *= smooth(0, 0.3, away);
          if (!o) edge[k] = min(edge[k], away);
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
        free *
        ((q[0] - c[3]) * c[0] + (q[1] - c[4]) * c[1] + (q[2] - c[5]) * c[2]);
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
          back +=
            bare *
            (k === 2 ? 0.45 : 1) *
            scars(lo[u] + q[u], lo[v] + q[v], seed + 7 * k);
        }
        back = min(back, 0.45 * lines[k].L) * smooth(0.4, 1, t);
        q[k] += side ? -back : back;
      }
    v = out.vertex(place(lo[0] + q[0], lo[1] + q[1], lo[2] + q[2]), edge, [
      tone,
      shown ? lines[2].L - q[2] : 9,
    ]);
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
            shown?.(
              k,
              side,
              lo[a] + (A[u] + A[u + 1]) / 2,
              lo[b] + (B[v] + B[v + 1]) / 2,
            ) ?? true;
          see.push(w);
          some ||= w;
        }
      if (!some) continue;
      const W = size[a] - 1,
        H = size[b] - 1;
      const seen = (u, v) =>
        u >= 0 && v >= 0 && u < W && v < H && see[v * W + u];
      for (let v = 0; v < H; v++)
        for (let u = 0; u < W; u++) {
          // One square more than what is in the open, to pass under the lip of
          // the block beside it.
          if (
            !seen(u, v) &&
            !seen(u - 1, v) &&
            !seen(u + 1, v) &&
            !seen(u, v - 1) &&
            !seen(u, v + 1)
          )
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

// Most of a joint is a plane. Here and there rock has broken off it in shallow
// scoops that meet in ridges. Metres of recess at a point of a joint plane.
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
  return (
    clamp(0.2 - least, 0, 0.3) *
    smooth(0.1, 0.35, lattice3(a / 3.7, b / 3.7, 0, seed + 823))
  );
}

// The nodes within `reach` steps of the marked ones.
function grown(mark, { nx, nz, size }, reach) {
  const row = new Uint8Array(size),
    all = new Uint8Array(size);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      if (mark[j * nx + i])
        row.fill(
          1,
          j * nx + max(0, i - reach),
          j * nx + min(nx, i + reach + 1),
        );
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      if (row[j * nx + i])
        for (let v = max(0, j - reach); v <= min(nz - 1, j + reach); v++)
          all[v * nx + i] = 1;
  return all;
}

const none = { mesh: null };

export function cliff(s, height, blocked = () => false, fineness = 1) {
  const record = rockOf(s);
  if (!record?.joints) return none;
  const p = plate(s),
    { nx, nz } = p;
  const mask = bareRock(s, height, p);
  if (!mask) return none;
  const joints = jointing(record, s.seed, hillside(s));
  const { toJoints, toWorld, leafIn, visit } = joints;

  // The rock goes on under the soil around it: whoever looks into a joint
  // finds stone at the bottom.
  const around = grown(mask, p, max(1, round(1.2 * p.density)));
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
      for (const u of [
        floor((x + p.hx - 0.01) / tile),
        floor((x + p.hx + 0.01) / tile),
      ])
        for (const v of [
          floor((z + p.hz - 0.01) / tile),
          floor((z + p.hz + 0.01) / tile),
        ]) {
          if (u < 0 || v < 0 || u >= tx || v >= tz) continue;
          const t = v * tx + u;
          low[t] = min(low[t], y);
          high[t] = max(high[t], y);
          if (around[j * nx + i]) rocky[t] = 1;
        }
      if (mask[j * nx + i]) {
        top = max(top, y);
        bottom = min(bottom, y);
      }
    }
  // Lowest and highest value of a tile map under a block.
  const span = (c, r, some) => {
    for (
      let v = max(0, floor((c[2] - r + p.hz) / tile));
      v <= min(tz - 1, floor((c[2] + r + p.hz) / tile));
      v++
    )
      for (
        let u = max(0, floor((c[0] - r + p.hx) / tile));
        u <= min(tx - 1, floor((c[0] + r + p.hx) / tile));
        u++
      )
        some(v * tx + u);
  };
  let near = [];
  visit(
    [-p.hx, p.hx, max(bottom, s.level + deepest) - 1, top + 0.5, -p.hz, p.hz],
    (c, r) => {
      let a = 1e3,
        b = -1e3;
      span(c, r, (t) => {
        if (!rocky[t]) return;
        a = min(a, low[t]);
        b = max(b, high[t]);
      });
      return a > 999 || c[1] - r > b || c[1] + r < a - 2;
    },
    (leaf) => near.push(leaf),
  );

  // How much of each block the surface covers.
  const share = (s.rockiness ?? 64) / 100;
  const spot = [0, 0, 0];
  for (let n = 0; n < near.length; n++) {
    const leaf = near[n];
    const { centre } = leaf;
    let lowest = 1e3;
    span(centre, leaf.reach ?? 0, (t) => (lowest = min(lowest, low[t])));
    if (leaf.reach && centre[1] + leaf.reach < lowest - 0.4) {
      // Whole under the ground.
      leaf.cover = 1;
      leaf.rock = leaf.stands = leaf.known = true;
      leaf.gone = leaf.kept = leaf.cut = false;
      continue;
    }
    let under = 0,
      rock = 0,
      free = true,
      inside = true,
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
      const node = p.node(x, z);
      if (mask[node]) rock++;
      if (!around[node]) inside = false;
      if (spot[1] > y - 0.12 && blocked(x, z, 0.25)) free = false;
    }
    leaf.cover = under / 27;
    leaf.rock = rock > 0;
    // What the surface cuts too deeply has broken again: a part of it stands.
    const longest = max(...leaf.hi.map((v, k) => v - leaf.lo[k]));
    if (
      (leaf.rock && longest > 2.3 && leaf.cover > 0.22 && leaf.cover < 0.52) ||
      (leaf.rock &&
        !inside &&
        longest > 0.9 &&
        leaf.cover > 0 &&
        leaf.cover < 0.5)
    ) {
      const parts = visit.part(leaf);
      if (parts) {
        near.push(...parts);
        leaf.broken = true;
        continue;
      }
    }
    // Broken ground: blocks go missing together, not one here and one there.
    const loss = lattice3(
      centre[0] / 3.1,
      centre[1] / 2.6,
      centre[2] / 3.1,
      s.seed + 211,
    );
    // One that reaches under the soil beyond the rock cannot: it carries it.
    const missing =
      leaf.rock &&
      free &&
      inside &&
      deep < 0.35 &&
      loss > 0.62 - 0.42 * share &&
      leaf.cover < 0.93;
    // Around the bare rock, and under houses and roads, it goes on as well, cut
    // down to the ground that lies on it.
    leaf.stands =
      leaf.cover > (leaf.rock && free && inside ? 0.5 : 0.02) && !missing;
    leaf.gone = leaf.rock && missing && leaf.cover > 0.5;
    leaf.kept = !free;
    // Such a block ends where the soil or the road begins.
    leaf.cut = !leaf.rock || ((!free || !inside) && leaf.cover < 0.5);
    leaf.rim = !inside;
    leaf.known = true;
  }
  near = near.filter((leaf) => !leaf.broken);
  // Nothing hangs in the air: from the bottom up, a block needs stone or
  // ground under half of its base, or the rock behind it.
  near.sort((a, b) => a.centre[1] - b.centre[1]);
  const stands = (q) => {
    const leaf = leafIn(q);
    if (leaf.known && !(leaf.stands && leaf.cut)) return leaf.stands;
    const c = toWorld(q[0], q[1], q[2], spot);
    return (
      c[1] + 0.07 < height(clamp(c[0], -p.hx, p.hx), clamp(c[2], -p.hz, p.hz))
    );
  };
  // Weather takes first what is thin and has nothing beside it.
  for (const leaf of near) {
    if (!leaf.stands || !leaf.rock || leaf.cut || leaf.cover > 0.97) continue;
    const [a, b, h] = [0, 1, 2].map((k) => leaf.hi[k] - leaf.lo[k]);
    if (h > 0.26 && h < 0.85 * min(a, b)) continue;
    const beside = [
      met(leaf, 0, 0),
      met(leaf, 0, 1),
      met(leaf, 1, 0),
      met(leaf, 1, 1),
    ];
    const alone = beside.filter((v) => v < 0.4).length;
    if (
      (h < 0.26 && alone > 2) ||
      (a < 0.5 * h && max(beside[0], beside[1]) < 0.6) ||
      (b < 0.5 * h && max(beside[2], beside[3]) < 0.6) ||
      (h > 1.25 * min(a, b) && alone > 2)
    )
      leaf.thin = true;
  }
  for (const leaf of near)
    if (leaf.thin && leaf.rim) leaf.cut = true;
    else if (leaf.thin) {
      leaf.stands = false;
      leaf.gone = true;
    }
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
    if (held < 5 && leaf.rock && !leaf.rim) {
      leaf.stands = false;
      leaf.gone = leaf.rock;
    }
  }

  // Weather opens a face from the outside. A gap under a standing block, or
  // between two, is a block that never had the room to come out.
  function met(leaf, axis, side) {
    const q = [0, 0, 0],
      a = (axis + 1) % 3,
      b = (axis + 2) % 3;
    let n = 0;
    for (let i = 0; i < 9; i++) {
      q[axis] = side ? leaf.hi[axis] + 0.04 : leaf.lo[axis] - 0.04;
      q[a] = leaf.lo[a] + (leaf.hi[a] - leaf.lo[a]) * (0.17 + 0.33 * (i % 3));
      q[b] =
        leaf.lo[b] + (leaf.hi[b] - leaf.lo[b]) * (0.17 + 0.33 * floor(i / 3));
      if (stands(q)) n++;
    }
    return n / 9;
  }
  for (let i = near.length - 1; i >= 0; i--) {
    const leaf = near[i];
    if (leaf.stands || leaf.thin || leaf.kept || leaf.cover < 0.08) continue;
    if (
      met(leaf, 2, 0) > 0.5 &&
      (met(leaf, 2, 1) > 0.4 ||
        min(met(leaf, 0, 0), met(leaf, 0, 1)) > 0.5 ||
        min(met(leaf, 1, 0), met(leaf, 1, 1)) > 0.5)
    ) {
      leaf.stands = true;
      leaf.gone = false;
    }
  }

  // How deep the open air reaches in each tile, through the missing blocks.
  const pit = low.slice();
  for (const { stands, centre, reach = 2 } of near)
    if (!stands)
      span(centre, reach, (t) => (pit[t] = min(pit[t], centre[1] - reach)));

  const out = mason();
  const area = mask.reduce((a, b) => a + b, 0) * p.pitch ** 2;
  // Finer where there is little rock, within the triangles allowed.
  const pitch = clamp(fineness * sqrt(area / 5000), 0.24, 1.2);
  const wall = [];
  for (const leaf of near) {
    if (!leaf.stands) continue;
    let air = 1e3;
    span(leaf.centre, leaf.reach ?? 2, (t) => (air = min(air, pit[t])));
    if (leaf.centre[1] + (leaf.reach ?? 2) < air - 0.1) continue;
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
      if (stands(q)) return false;
      if (!leaf.cut) return true;
      // Nobody sees what is under the soil.
      toWorld(q[0], q[1], q[2], spot);
      return (
        around[
          p.node(clamp(spot[0], -p.hx, p.hx), clamp(spot[2], -p.hz, p.hz))
        ] > 0
      );
    };
    const wide = [];
    let some = false;
    for (let k = 0; k < 3; k++)
      for (let side = 0; side < 2; side++) {
        let n = 0;
        const a = (k + 1) % 3,
          b = (k + 2) % 3;
        // Close enough together to find the hole a small block has left.
        const u = clamp(ceil(size[a] / 0.8), 3, 7),
          v = clamp(ceil(size[b] / 0.8), 3, 7);
        for (let i = 0; i < u * v; i++)
          if (
            shown(
              k,
              side,
              lo[a] + size[a] * (0.08 + (0.84 * (i % u)) / (u - 1)),
              lo[b] + size[b] * (0.08 + (0.84 * floor(i / u)) / (v - 1)),
            )
          )
            n++;
        // From 0, shut, to 9, all in the open.
        wide.push(n && clamp(floor((9 * n) / (u * v)), 1, 9));
        some ||= n > 0;
      }
    if (!some) return null;
    // Granodiorite breaks sharp. Only the edges of a top in the open have lost
    // some centimetres, a little more where the lake works on them.
    const wet = 1 - smooth(0.35, 1.5, abs(centre[1] - s.level - 0.3));
    const [sharp, blunt] = record.corner;
    // Where two blocks touch, the joint between them stays a hairline.
    const corner = wide.map((o, i) =>
      !o
        ? 0
        : i === 5
          ? (sharp + (blunt - sharp) * rnd(47)) * (1 + 1.4 * wet)
          : sharp * (1 + wet * rnd(42 + i)),
    );
    const open = wide.map((o, i) => {
      if (!o || i === 4) return null;
      const L = size[i >> 1],
        U = size[((i >> 1) + 1) % 3],
        V = size[((i >> 1) + 2) % 3];
      // One face in four stands back from its neighbours or leans.
      const apart = rnd(54 + i) < 0.24 ? rnd(57 + i) : 0;
      const f = [
        0.22 * apart * apart,
        0.12 * apart * (rnd(60 + i) - 0.5) * U,
        0.12 * apart * (rnd(66 + i) - 0.5) * V,
      ];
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
      lo,
      hi,
      key,
      corner,
      shown,
      wide,
      open,
      cuts: breaks(size, wide, rnd),
      place:
        leaf.kept || leaf.cut
          ? (a, b, c) => {
              const q = settle(toWorld(a, b, c));
              if (leaf.cut || blocked(q[0], q[2], 0.35))
                q[1] = min(q[1], height(q[0], q[2]) - 0.07);
              return q;
            }
          : (a, b, c) => settle(toWorld(a, b, c)),
    };
  }
  // Broken corners and edges. Each cut is a plane through a point near an open
  // corner; the block keeps what lies behind it.
  function breaks(size, wide, rnd, extra = 0) {
    const cuts = [];
    const n = floor(0.35 + 2 * rnd(80) + extra);
    for (let i = 0; i < n; i++) {
      const pick = [0, 1, 2].map((k) => {
        const a = wide[2 * k],
          b = wide[2 * k + 1];
        return a && b
          ? rnd(90 + 7 * i + k) < 0.5
            ? 0
            : 1
          : a
            ? 0
            : b
              ? 1
              : -1;
      });
      const free = pick.filter((v) => v >= 0).length;
      if (free < 2) continue;
      // Leave one axis out to break an edge instead of a corner.
      const leave = rnd(120 + i) < 0.55 ? floor(rnd(130 + i) * 3) : -1;
      const v = pick.map((side, k) =>
        side < 0
          ? 0.12 * (rnd(140 + 5 * i + k) - 0.5)
          : (side ? 1 : -1) *
            (k === leave
              ? 0.16 * (rnd(150 + i) - 0.3)
              : 0.35 + rnd(160 + 5 * i + k)),
      );
      const len = hypot(...v);
      const depth = min(...size) * (0.05 + 0.4 * rnd(180 + i) ** 2);
      const at = [0, 1, 2].map((k) =>
        pick[k] < 0 ? size[k] / 2 : pick[k] ? size[k] : 0,
      );
      const u = v.map((c) => c / len);
      cuts.push([...u, ...at.map((c, k) => c - u[k] * depth), depth]);
    }
    return cuts;
  }
  // Slight relief that belongs to the place of a point, so that the faces of a
  // block still meet, and the straight cut at the edge of the plate.
  function settle(q) {
    const [x, y, z] = q;
    for (let k = 0; k < 3; k++)
      q[k] +=
        0.03 * lattice3(x * 0.8 + 9 * k, y * 0.8, z * 0.8, s.seed + 301 + k) +
        0.01 * lattice3(x * 2.7, y * 2.7 + 9 * k, z * 2.7, s.seed + 311 + k);
    q[0] = clamp(q[0], -p.hx, p.hx);
    q[2] = clamp(q[2], -p.hz, p.hz);
    return q;
  }

  const wallTriangles = out.triangles;
  // Height of the rock on a fine raster: plants stand on it, the ground sinks
  // under it, and it says how much sky each point sees.
  const fine = max(0.2, p.pitch / 2),
    fx = round(p.width / fine) + 1,
    fz = round(p.length / fine) + 1;
  const roof = new Float32Array(fx * fz).fill(-1e3);
  rasterise(out.done(), wallTriangles, roof, fine, fx, fz, p);
  // For each node of the drawn ground: metres to go down, and whether all the
  // nodes around it go down too.
  let drop;
  const sink = lower();
  const soil = meshHeight((k) => sink[k], p);
  // What one stands on: the rock where it is bare, or the ground.
  const on = (x, z) =>
    roof[
      clamp(round((z + p.hz) / fine), 0, fz - 1) * fx +
        clamp(round((x + p.hx) / fine), 0, fx - 1)
    ];
  const stand = Object.assign(
    (x, z) =>
      max(on(x, z), height(x, z) - (soil(x, z) > 0.05 ? soil(x, z) : 0)),
    { plate: p },
  );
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
      const outer =
        !leaf.stands &&
        leaf.rock &&
        leaf.cover > 0.1 &&
        leaf.key % 100 < 60 * share;
      if (!leaf.gone && !outer) continue;
      const rnd = (k) => hashCell(leaf.key, k, 727) / 4294967296;
      const size = [0, 1, 2].map((k) => leaf.hi[k] - leaf.lo[k]);
      const n = 2 + floor(3 * rnd(0));
      for (let i = 0; i < n; i++) {
        const k = i ? 0.22 + 0.4 * rnd(1 + i) : 0.62 + 0.38 * rnd(1);
        const d = size.map((L, a) =>
          clamp(L * k * (0.75 + 0.4 * rnd(10 + 3 * i + a)), 0.22, largest),
        );
        wishes.push({
          leaf,
          rnd: (c) => rnd(100 * (i + 1) + c),
          d,
          big: Math.cbrt(d[0] * d[1] * d[2]),
        });
      }
    }
    // Same order whatever happened elsewhere.
    wishes.sort((a, b) => b.big - a.big || a.leaf.key - b.leaf.key);
    // Each piece lands on those already there, so the heap grows until it is
    // as steep as rubble can lie.
    const heap = new Float32Array(p.size);
    const pile = meshHeight((k) => heap[k], p);
    const top = (x, z) => height(x, z) + pile(x, z);
    const firm = (x, z) => stand(x, z) + pile(x, z);
    const slope = (x, z) => {
      const a = top(x - 0.5, z) - top(x + 0.5, z),
        b = top(x, z - 0.5) - top(x, z + 0.5);
      return [a, b, hypot(a, b)];
    };
    for (const { leaf, rnd, d, big } of wishes) {
      let x = leaf.centre[0] + 0.8 * (rnd(1) - 0.5),
        z = leaf.centre[2] + 0.8 * (rnd(2) - 0.5);
      let run = 1.3 * big * big * rnd(3),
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
      const [w2, w1, h] = d.slice().sort((q, r) => r - q);
      const wide = 0.25 * (w2 + w1);
      // A stone lies on something flat, not across a gap.
      const even = (u, v, w, size) => {
        let least = 1e3,
          most = -1e3;
        for (let i = 0; i < 9; i++) {
          const y = stand(
            u + ((i % 3) - 1) * 0.7 * w,
            v + (floor(i / 3) - 1) * 0.7 * w,
          );
          least = min(least, y);
          most = max(most, y);
        }
        return most - least < 0.3 + 0.55 * size;
      };
      const fits = (u, v) =>
        p.margin(u, v) > wide + 0.3 &&
        height(u, v) > s.level + deepest &&
        (big < 1.3 || height(u, v) < s.level + 2.2) &&
        even(u, v, wide, big) &&
        slope(u, v)[2] < hold &&
        !blocked(u, v, wide + 0.25) &&
        !list.some((o) => hypot(o.x - u, o.z - v) < 0.78 * (o.wide + wide));
      let ok = fits(x, z);
      for (let i = 1; i < 12 && !ok; i++) {
        const a = i * 2.4 + 6.28 * rnd(5),
          r = i * 0.16 * (0.5 + big);
        const u = x + r * cos(a),
          v = z + r * sin(a);
        if (!fits(u, v)) continue;
        ok = true;
        x = u;
        z = v;
      }
      if (!ok) continue;
      const [a, b] = slope(x, z);
      list.push({
        x,
        z,
        wide,
        d,
        big,
        rnd,
        key: leaf.key,
        a,
        b,
        floor: firm(x, z),
      });
      for (
        let j = max(0, ceil(p.v(z) - wide * p.density));
        j <= min(nz - 1, p.v(z) + wide * p.density);
        j++
      )
        for (
          let i = max(0, ceil(p.u(x) - wide * p.density));
          i <= min(nx - 1, p.u(x) + wide * p.density);
          i++
        ) {
          const near = 1 - (hypot(p.x(i) - x, p.z(j) - z) / wide) ** 2;
          if (near > 0) heap[j * nx + i] += 0.7 * h * min(1, 1.6 * near);
        }
    }
    for (const r of list) {
      const { x, z, d, rnd, a, b } = r;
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
      // It settles a little among the others.
      const y = r.floor + (0.5 - 0.1 - 0.06 * rnd(23)) * h;
      r.y = y;
      r.h = h;
      const size = [w2, w1, h];
      const wet = 1 - smooth(0.2, 1.2, y - s.level);
      const worn = 0.3 * wet + 0.1 * rnd(24);
      const wide = [9, 9, 9, 9, 9, 9];
      carve(
        out,
        {
          lo: [0, 0, 0],
          hi: size,
          key: hashCell(r.key, floor(rnd(25) * 1e6), 3),
          corner: wide.map(
            (_, k) =>
              record.corner[1] +
              worn * record.worn * h * (0.4 + 0.9 * rnd(400 + k)),
          ),
          cuts: breaks(size, wide, (k) => rnd(200 + k), 2),
          wide,
          open: wide.map((_, i) => [
            0,
            0.14 * (rnd(30 + i) - 0.5) * h,
            0.14 * (rnd(37 + i) - 0.5) * h,
          ]),
          shown: null,
          place: (a1, b1, c1) => {
            const u = a1 - w2 / 2,
              v = b1 - w1 / 2,
              t = c1 - h / 2;
            return settle([
              x + u * ex[0] - v * ez[0] + t * up[0],
              y + u * ex[1] - v * ez[1] + t * up[1],
              z + u * ex[2] - v * ez[2] + t * up[2],
            ]);
          },
        },
        clamp(r.big / 2, 0.24, 1.2),
        s.seed,
      );
    }
    return list;
  }

  const mesh = out.done();

  rasterise(mesh, wallTriangles, roof, fine, fx, fz, p, true);
  const open = grown(sink, p, 2);
  bury(mesh, (x, z) => (open[p.node(x, z)] ? -1e3 : height(x, z)));
  // The limit holds for every place and every brush: too many, and it is all
  // done again a little coarser.
  const count = mesh.index.length / 3;
  if (count > triangleLimit && fineness < 6)
    return cliff(
      s,
      height,
      blocked,
      fineness * 1.06 * sqrt(count / triangleLimit),
    );
  crease(mesh);
  light(mesh, roof, fine, fx, fz, p, height);

  // Where rock is bare the ground sinks below all of it, and is not drawn on
  // the way down (render/rock-face.js). At the bottom it is the dark one sees
  // through the last hairline between two blocks.
  function lower() {
    const sunk = new Float32Array(p.size);
    drop = new Float32Array(2 * p.size);
    const r = max(1, round((2 * p.pitch) / fine));
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (!around[k]) continue;
        const u = round((p.x(i) + p.hx) / fine),
          v = round((p.z(j) + p.hz) / fine);
        const y = roof[v * fx + u];
        // Soil that no rock carries went down with the block it lay on.
        if (!mask[k] && y > height(p.x(i), p.z(j)) - 0.4) continue;
        let least = 1e3;
        for (let b = max(0, v - r); b <= min(fz - 1, v + r); b++)
          for (let a = max(0, u - r); a <= min(fx - 1, u + r); a++) {
            const y = roof[b * fx + a];
            if (y > -999) least = min(least, y);
          }
        if (least < 999)
          sunk[k] = max(0.3, height(p.x(i), p.z(j)) - least + 0.3);
      }
    // No clod stays in the air alone.
    for (let k = nx; k < p.size - nx; k++)
      if (!sunk[k]) {
        const beside = [
          sunk[k - 1],
          sunk[k + 1],
          sunk[k - nx],
          sunk[k + nx],
        ].filter(Boolean);
        if (beside.length > 2) sunk[k] = min(...beside);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        let inner = sunk[k] ? 1 : 0;
        for (let v = max(0, j - 1); v <= min(nz - 1, j + 1); v++)
          for (let u = max(0, i - 1); u <= min(nx - 1, i + 1); u++)
            if (!sunk[v * nx + u]) inner = 0;
        drop[2 * k] = sunk[k];
        drop[2 * k + 1] = inner;
      }
    return sunk;
  }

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
  // A tree needs a ledge with room for its roots, and few ledges have one.
  const barren = (x, z) => {
    if (rubble.some((r) => hypot(r.x - x, r.z - z) < r.wide + 0.35))
      return true;
    if (!around[p.node(x, z)]) return false;
    const y = stand(x, z);
    for (let i = 0; i < 6; i++)
      if (
        abs(stand(x + 0.7 * cos(i * 1.047), z + 0.7 * sin(i * 1.047)) - y) > 0.4
      )
        return true;
    return hashCell(round(x * 8), round(z * 8), s.seed + 17) % 100 > 13;
  };
  return {
    mesh,
    barren,
    soil,
    sink: drop,
    tops,
    stand,
    rubble,
    blocks: wall,
    joints,
    mask,
    stats: {
      near: near.length,
      wall: wallTriangles,
      all: mesh.index.length / 3,
      pitch,
    },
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

// A broken edge is an edge: the faces around a vertex share its normal only
// when they turn by less than some twenty-five degrees. Otherwise each group
// gets a vertex of its own.
function crease(mesh) {
  const { position: P, wear: W, tone: K, index: I } = mesh;
  const count = P.length / 3,
    faces = I.length / 3;
  const F = new Float32Array(I.length),
    size = new Float32Array(faces);
  const start = new Uint32Array(count + 1);
  for (let f = 0; f < faces; f++) {
    const a = 3 * I[3 * f],
      b = 3 * I[3 * f + 1],
      c = 3 * I[3 * f + 2];
    const ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    const l = hypot(x, y, z);
    size[f] = l;
    F[3 * f] = l ? x / l : 0;
    F[3 * f + 1] = l ? y / l : 1;
    F[3 * f + 2] = l ? z / l : 0;
    for (let k = 0; k < 3; k++) start[I[3 * f + k] + 1]++;
  }
  for (let i = 0; i < count; i++) start[i + 1] += start[i];
  const next = start.slice(),
    ring = new Uint32Array(I.length);
  for (let i = 0; i < I.length; i++) ring[next[I[i]]++] = i;
  const from = [],
    N = [];
  const index = new Uint32Array(I.length);
  for (let v = 0; v < count; v++) {
    const list = ring.subarray(start[v], start[v + 1]);
    // Biggest faces first: slivers join them and do not bend them.
    list.sort((a, b) => size[floor(b / 3)] - size[floor(a / 3)] || a - b);
    const first = from.length;
    for (const corner of list) {
      const f = floor(corner / 3),
        s = size[f];
      let g = first;
      for (; g < from.length; g++) {
        const l = hypot(N[3 * g], N[3 * g + 1], N[3 * g + 2]) || 1;
        if (
          F[3 * f] * N[3 * g] +
            F[3 * f + 1] * N[3 * g + 1] +
            F[3 * f + 2] * N[3 * g + 2] >
            0.905 * l ||
          !s
        )
          break;
      }
      if (g === from.length) {
        from.push(v);
        N.push(0, 0, 0);
      }
      for (let k = 0; k < 3; k++) N[3 * g + k] += F[3 * f + k] * s;
      index[corner] = g;
    }
  }
  const pick = (a, w) => {
    const b = new Float32Array(from.length * w);
    for (let i = 0; i < from.length; i++)
      for (let k = 0; k < w; k++) b[i * w + k] = a[from[i] * w + k];
    return b;
  };
  mesh.normal = Float32Array.from(N);
  for (let i = 0; i < N.length; i += 3) {
    const l = hypot(N[i], N[i + 1], N[i + 2]);
    for (let k = 0; k < 3; k++)
      mesh.normal[i + k] = l ? N[i + k] / l : k === 1 ? 1 : 0;
  }
  mesh.position = pick(P, 3);
  mesh.wear = pick(W, 4);
  mesh.tone = pick(K, 2);
  mesh.index = index;
}

// Leaves out what the ground hides, and the vertices nobody uses any more.
function bury(mesh, ground) {
  const { position: P, wear, tone, index: I } = mesh;
  const under = new Uint8Array(P.length / 3);
  for (let i = 0; i < under.length; i++)
    under[i] = P[3 * i + 1] < ground(P[3 * i], P[3 * i + 2]) - 0.05 ? 1 : 0;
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
      if (name[i] >= 0)
        for (let k = 0; k < w; k++) b[name[i] * w + k] = a[i * w + k];
    return b;
  };
  mesh.position = pick(P, 3);
  mesh.wear = pick(wear, 4);
  mesh.tone = pick(tone, 2);
  mesh.index = I.slice(0, m);
}

export function rasterise(
  { position: P, index: I },
  walls,
  roof,
  step,
  fx,
  fz,
  p,
  rest,
) {
  for (
    let i = rest ? 3 * walls : 0;
    i < (rest ? I.length : 3 * walls);
    i += 3
  ) {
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
    for (
      let v = max(0, ceil(min(az, bz, cz)));
      v <= min(fz - 1, max(az, bz, cz));
      v++
    )
      for (
        let u = max(0, ceil(min(ax, bx, cx)));
        u <= min(fx - 1, max(ax, bx, cx));
        u++
      ) {
        const k = ((bz - cz) * (u - cx) + (cx - bx) * (v - cz)) / det,
          l = ((cz - az) * (u - cx) + (ax - cx) * (v - cz)) / det;
        if (k < -1e-6 || l < -1e-6 || k + l > 1 + 1e-6) continue;
        const y = k * P[a + 1] + l * P[b + 1] + (1 - k - l) * P[c + 1];
        if (y > roof[v * fx + u]) roof[v * fx + u] = y;
      }
  }
}

// Share of the sky above each vertex, from the horizon in six directions.
export function light(mesh, roof, step, fx, fz, p, height) {
  const { position: P, normal: N, wear } = mesh;
  const base = new Float32Array(roof.length);
  for (let v = 0; v < fz; v++)
    for (let u = 0; u < fx; u++) {
      const k = v * fx + u;
      base[k] =
        roof[k] > -999
          ? roof[k]
          : height(u * step - p.hx, v * step - p.hz) - 0.1;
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
