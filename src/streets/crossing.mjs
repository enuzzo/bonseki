import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { chain, roadDefaults, trackField, onEdge } from "./ways.mjs";
import { hiddenSetts } from "../land/hidden-stones.mjs";
import { teaLanes } from "./stone-street.mjs";
import { streetDetails } from "./street-dressing.mjs";
import { embankment } from "./embankment.mjs";
import { fits, hangers, lacquered, steel } from "./footbridge.mjs";
import { bonbori, festoon } from "./bonbori.mjs";
import { frame } from "./lot.mjs";
import { park } from "./vehicles.mjs";
import { MAT, joinery } from "../buildings/joinery.mjs";

const { abs, min, max, hypot, sin, cos, ceil, floor, round, PI } = Math;
const timber = [0x9e7957, 0x927157, 0xab8767, 0x997555, 0xa78463, 0x89715c];
const flags = [0xaea395, 0xb3a99a, 0xaaa79c, 0x989589, 0xaca394, 0xb8ab96];
const granite = 0xa79983;
const iron = 0x453e37;
const p3 = (p, w = 0, h = 0) => [p.x + p.dz * w, p.y + h, p.z - p.dx * w];
const low = (p, w, bed) => bed(p.x + p.dz * w, p.z - p.dx * w);

function runs(q, predicate) {
  const spans = [];
  for (let i = 0; i < q.length; i++) {
    if (!predicate(q[i])) continue;
    const a = i;
    while (i + 1 < q.length && predicate(q[i + 1])) i++;
    if (i > a) spans.push([a, i]);
  }
  return spans;
}

// The surface is the envelope of the banks, clearance above mean water
// and launch ramps. Its grade is bounded outwards from the high points.
// Piles, landings and arch springings sample the edited bed independently.
export function grade(path, bed, sea, houses = [], stage = null) {
  const q = chain(path, undefined, plateOf(bed));
  if (!q.length) return { q, bridges: [], flats: [] };
  const half = path.width * 0.5;
  const dt = q[1].at;
  const clearance = 0.59 + (0.37 * path.rise) / 100;
  const edge = half + (path.bridge === 1 ? 0.05 : 0.013);
  const sections = ceil(edge / 0.2);
  for (const p of q) {
    p.floor = bed(p.x, p.z);
    p.hi = max(p.floor, low(p, -half * 0.9, bed), low(p, half * 0.9, bed));
    p.lo = min(p.floor, low(p, -half * 0.9, bed), low(p, half * 0.9, bed));
    p.free = !houses.some((h) => h.covers(p.x, p.z, -0.12));
    p.wet = p.lo < sea + 0.12 && p.free;
    p.y = p.hi + 0.044;
    if (!stage || !p.free) continue;
    // Sample across the deck at half the grid pitch. A tributary may
    // run off-centre, and the surface also extends UNDER the dry banks.
    let level = sea,
      bank = p.hi;
    for (let j = -sections; j <= sections; j++) {
      const w = (edge * j) / sections;
      const y = sea + low(p, w, stage);
      const ground = low(p, w, bed);
      bank = max(bank, ground);
      if (y > level && y > ground + 0.001) level = y;
    }
    p.bank = bank;
    if (level > sea) {
      p.wet = true;
      p.deck = max(level + clearance, bank + 0.044);
      p.y = max(p.y, p.deck);
    }
  }
  // A bank can pass just between two input stations.
  for (let i = 1; i < q.length - 1; i++)
    if (q[i].free && q[i - 1].wet && q[i + 1].wet) q[i].wet = true;
  // A paved landing belongs on the street above a steep revetment.
  // Leave the actual waterline unchanged and extend only the ramp up
  // the bank. Stay within one metre and out of building footprints.
  if (path.paving >= 3) {
    for (const [a, b] of runs(q, (p) => p.wet)) {
      for (const dir of [-1, 1]) {
        const end = dir === 1 ? b : a;
        for (let i = end + dir; abs(i - end) * dt < 1; i += dir) {
          const p = q[i],
            next = q[i + dir];
          if (
            !p?.free ||
            !next?.free ||
            p.wet ||
            next.wet ||
            next.hi - p.hi <= dt * 0.24
          )
            break;
          p.ramp = next.ramp = true;
        }
      }
    }
  }
  for (const [a, b] of runs(q, (p) => p.wet || p.ramp)) {
    const len = (b - a) * dt;
    const base = sea + clearance;
    const left = max(base, q[a].y),
      right = max(base, q[b].y);
    const hump =
      min(1, len / 9.2) * path.rise * 0.01 * [0.33, 1.42, 1.84][path.bridge];
    for (let i = a; i <= b; i++) {
      const t = (i - a) / (b - a);
      q[i].y = max(q[i].y, left + (right - left) * t + 4 * t * (1 - t) * hump);
    }
  }
  for (const dir of [1, -1]) {
    for (
      let i = dir === 1 ? 1 : q.length - 2;
      i >= 0 && i < q.length;
      i += dir
    ) {
      const p = q[i],
        n = q[i - dir];
      if (!p.free || !n.free) continue;
      // Keep the path on the soil even on steep slopes unless it is an
      // actual landing. Do not span a whole valley on invisible stilts.
      if (n.wet || n.ramp) {
        const y = n.y - dt * 0.24;
        if (y > p.y) {
          p.y = y;
          p.ramp = true;
        }
      }
    }
  }
  const bridges = runs(q, (p) => p.free && (p.wet || p.ramp)).map(([a, b]) => {
    if (a > 0 && q[a - 1].free) a--;
    if (b + 1 < q.length && q[b + 1].free) b++;
    return [a, b];
  });
  for (const [a, b] of bridges) {
    for (let i = a; i <= b; i++) {
      const p = q[i];
      p.lifted = true;
      // The dry end board can be wider than the wet part of the ramp.
      if (stage) {
        p.hi = p.bank;
        p.y = max(p.y, p.hi + 0.044);
      }
    }
    // Soften the knuckle at the crest, always clearing the true ground.
    for (let pass = 0; pass < 2; pass++) {
      const prev = q.map((p) => p.y);
      for (let i = a + 1; i < b; i++)
        q[i].y = max(
          q[i].hi + 0.044,
          q[i].deck ?? -Infinity,
          0.25 * prev[i - 1] + 0.5 * prev[i] + 0.25 * prev[i + 1],
        );
    }
  }
  for (const [i, span] of bridges.entries()) {
    const through = outlet(q, span[0], span[1], path, bed);
    if (through) bridges[i] = through;
  }
  const flats = runs(q, (p) => p.free && !p.lifted);
  for (const [i, p] of q.entries()) {
    if (!p.lifted && path.paving === 1) p.y = p.floor + 0.047;
    if (!p.lifted && path.paving === 2) p.y = p.hi + 0.098;
  }
  return { q, bridges, flats };
}

function interp(p, q, t) {
  const x = p.dx + (q.dx - p.dx) * t,
    z = p.dz + (q.dz - p.dz) * t;
  const scale = 1 / max(0.001, hypot(x, z));
  return {
    x: p.x + (q.x - p.x) * t,
    y: p.y + (q.y - p.y) * t,
    z: p.z + (q.z - p.z) * t,
    dx: x * scale,
    dz: z * scale,
    at: p.at + (q.at - p.at) * t,
  };
}
function at(q, f) {
  const i = floor(f);
  return f === i ? q[i] : interp(q[i], q[i + 1], f - i);
}
// Each timber course follows the turn. Adjacent end faces share the same
// transverse line. The narrow dark joint remains real at macro scale.
function panel(
  g,
  a,
  b,
  left,
  right,
  bottomA,
  bottomB,
  top,
  m,
  c,
  tone = 1,
  cap = true,
) {
  const p = p3(a, left, top),
    q = p3(b, left, top),
    r = p3(b, right, top),
    s = p3(a, right, top);
  const P = p3(a, left, bottomA),
    Q = p3(b, left, bottomB),
    R = p3(b, right, bottomB),
    S = p3(a, right, bottomA);
  const id = g.random();
  const opts = { id, shade: tone * 0.84 };
  if (cap) g.face(p, q, r, s, m, c, { id, shade: tone });
  g.face(P, p, s, S, m, c, opts);
  g.face(R, r, q, Q, m, c, opts);
  if (m === MAT.stone) {
    // Use cumulative station for the masonry courses instead of
    // restarting a vertical joint at every tessellation boundary.
    g.face(Q, q, p, P, MAT.ashlar, c, { ...opts, v: -b.at });
    g.face(S, s, r, R, MAT.ashlar, c, { ...opts, v: a.at });
  } else {
    g.face(Q, q, p, P, m, c, opts);
    g.face(S, s, r, R, m, c, opts);
  }
  g.face(P, S, R, Q, m, c, { id, shade: tone * 0.61 });
}
function beams(g, q, a, b, l, r, top, thick, m, c) {
  const n = max(1, ceil((b - a) / 4));
  for (let j = 0; j < n; j++) {
    const p = at(q, a + ((b - a) * j) / n),
      v = at(q, a + ((b - a) * (j + 1)) / n);
    panel(g, p, v, l, r, top - thick, top - thick, top, m, c);
  }
}

// The road continues beyond the cut. Seat the first joint on the
// surveyed level of the dry pavement, not the last submerged sample.
function outlet(q, a, b, path, bed) {
  if (path.paving !== 3 || path.bridge !== 0 || path.width < 2.6) return;
  const last = q.length - 1,
    dir = a === 0 ? 1 : -1;
  if ((a !== 0 && b !== last) || (a === 0 && b === last)) return;
  const edge = dir > 0 ? a : b;
  const end = q[edge];
  const p = plateOf(bed),
    toX = p.hx - abs(end.x),
    toZ = p.hz - abs(end.z);
  if (min(toX, toZ) < -0.00001 || max(toX, toZ) <= path.width * 0.5 + 0.6)
    return;
  if (!onEdge([end.x, end.z], p) || !end.wet || q[b].at - q[a].at < 2) return;
  if (
    // Square to the side it leaves by, not running along it.
    abs(toX < toZ ? end.dx : end.dz) < 0.99996 ||
    Math.min(Math.abs(end.dx), Math.abs(end.dz)) > 1e-5
  )
    return;
  let joint = dir > 0 ? b : a;
  for (let j = 0; j < 12; j++, joint += dir) {
    const p = q[joint];
    if (!p || !p.free || p.wet) return;
    if (p.hi - p.lo > 0.018 || abs(p.floor - end.floor) < 0.05) continue;
    // Continue the span back to level ground under both pavements.
    // The survey down the centre alone can miss an undercut shoulder.
    const side = path.width * 0.5 + 1.07;
    if ([-side, side].some((w) => abs(low(p, w, bed) - p.floor) > 0.017))
      continue;
    const h = p.floor + 0.011;
    if (q.slice(a, b + 1).some((v) => v.deck > h || v.hi > h + 0.008)) return;
    // The clipping plane remains open, including the last kerbstone.
    for (let i = edge; i !== joint + dir; i += dir) {
      const v = q[i];
      v.y = h;
      v.lifted = true;
      v.outlet = true;
    }
    return dir > 0 ? [edge, joint] : [joint, edge];
  }
}

function canalBridge(g, q, a, b, r, bed, foot, support, rail, clear) {
  const girder = 0x284552,
    paint = clear ? 0x2a5fb0 : 0xa63826,
    trim = 0xc08843;
  const deck = r + 0.57;
  const length = q[b].at - q[a].at;
  const n = max(2, round(length / 1.53));
  const edge = a === 0 ? a : b,
    land = a === 0 ? b : a;
  const station = (u) => at(q, land + (edge - land) * u);
  const blade = (x, w, y, h, material, col) => {
    beams(g, q, a, b, x - w * 0.5, x + w * 0.5, y, h, material, col);
  };
  blade(0, deck * 2, -0.01, 0.167, MAT.concrete, 0x64666a);
  blade(0, r * 2, 0.002, 0.048, MAT.asphalt, 0x3e414a);
  for (const s of [-1, 1]) {
    blade(s * (r + 0.285), 0.57, 0.063, 0.089, MAT.concrete, 0x939597);
    blade(s * (r - 0.014), 0.049, 0.067, 0.053, MAT.kerb, 0x968b74);
    blade(s * (r - 0.16), 0.054, 0.006, 0.007, MAT.marking, 0xcac0a2);
    blade(s * (deck - 0.29), 0.105, -0.145, 0.27, MAT.steel, girder);
    blade(s * (deck - 0.29), 0.256, -0.404, 0.058, MAT.steel, 0x405964);
    if (!rail) continue;
    const x = s * (deck - 0.098);
    if (clear) {
      // The railing of the quay goes on over the water, front to the walkers.
      const bays = max(1, round((length - 0.3) / 2)),
        stop = (i) =>
          p3(
            station((0.15 + ((length - 0.3) * i) / bays) / length),
            s * (deck - 0.13),
            0.063,
          );
      for (let i = 0; i < bays; i++) {
        const [u, v] = [stop(i), stop(i + 1)];
        g.bay(
          (i * 3 + s + round(length * 7)) % 8 ? "rail_blue" : "rail_blue_b",
          ...(s > 0 === (a !== 0) ? [v, u] : [u, v]),
          2,
        );
      }
    } else
      for (const y of [0.29, 0.58, 0.815])
        blade(
          x,
          y > 0.8 ? 0.098 : 0.044,
          y,
          y > 0.8 ? 0.064 : 0.043,
          MAT.metal,
          paint,
        );
    for (let i = 0; i <= n; i++) {
      const p = station((0.095 + ((length - 0.19) * i) / n) / length);
      const steel = i === 0 || i === n;
      if (clear && !steel) continue;
      const pt = (y) => p3(p, x, y);
      const w = steel ? 0.129 : 0.08;
      g.rod(pt(0.05), pt(0.886), w, MAT.metal, paint, 6);
      g.rod(pt(0.066), pt(0.156), w * 1.52, MAT.castIron, girder, 6);
      g.rod(pt(0.851), pt(0.903), w * 1.18, MAT.metal, trim, 6);
      if (i === 0 || i === n) {
        g.rod(pt(0.901), pt(0.969), 0.217, MAT.metal, girder, 8);
        g.rod(pt(0.966), pt(1.235), 0.174, MAT.tube, 0xffc574, 8);
        g.rod(pt(1.234), pt(1.298), 0.233, MAT.metal, girder, 8);
        g.rod(pt(1.284), pt(1.345), 0.096, MAT.metal, trim, 6);
        g.source(...pt(1.08), 0xffb358, i === 0 ? 3.25 : 1.47, 2.46);
      }
    }
  }
  if (clear) return;
  // Twin pilings register as obstacles for any boat in the edited world.
  for (let j = 1; j <= ceil(length / 7); j++) {
    const p = station((j - 0.48) / ceil(length / 7));
    g.rod(
      p3(p, -deck + 0.16, -0.485),
      p3(p, deck - 0.16, -0.485),
      0.21,
      MAT.concrete,
      0x858183,
    );
    for (const s of [-1, 1]) {
      const [x, y, z] = p3(p, s * (r - 0.27), -0.48),
        base = bed(x, z) - 0.13;
      if (base >= y) continue;
      support(x, z, 0.44, y);
      foot(x, z, 0.38, 0.53);
      g.rod([x, base, z], [x, y, z], 0.438, MAT.concrete, 0x827d78, 10);
      g.rod([x, y - 0.195, z], [x, y, z], 0.534, MAT.steel, girder, 10);
    }
  }
}

function boards(g, q, a, b, r, wood = true) {
  for (let i = a; i < b; i++) {
    const L = q[i],
      R = q[i + 1];
    const head = interp(L, R, 0.022),
      tail = interp(L, R, 0.977);
    const shade = 0.91 + g.random() * 0.14;
    const w = r + 0.013 * g.random();
    panel(
      g,
      head,
      tail,
      -w,
      w,
      -0.075,
      -0.075,
      0,
      wood ? MAT.marineTimber : MAT.wood,
      timber[floor(g.random() * timber.length)],
      shade,
    );
    // Flat nail heads sit flush with the plank. Kept only above water.
    if (wood)
      for (const e of [-1, 1]) {
        const p = interp(L, R, 0.48),
          x = e * (r - 0.154);
        g.face(
          p3(p, x - 0.01, 0.002),
          p3(p, x, 0.003).map((u, k) => u + [0.011 * p.dx, 0, 0.011 * p.dz][k]),
          p3(p, x + 0.01, 0.002),
          p3(p, x, 0.003).map(
            (u, k) => u + [-0.011 * p.dx, 0, -0.011 * p.dz][k],
          ),
          MAT.metal,
          iron,
        );
      }
  }
}
function walk(g, q, a, b, r, bed, planks, foot) {
  if (planks) {
    boards(g, q, a, b, r, false);
    for (const e of [-1, 1])
      beams(
        g,
        q,
        a,
        b,
        r * e * 0.7 - 0.06,
        r * e * 0.7 + 0.06,
        -0.073,
        0.158,
        MAT.wood,
        0x674832,
      );
    return;
  }
  // Stagger the joints between courses. Tilt each corner independently to
  // seat the small stone on the actual triangle, then bevel the upper lip.
  const n = max(1, round((2 * r) / 0.54));
  for (let row = 0; row < n; row++) {
    const l = -r + (2 * r * row) / n + 0.012,
      v = -r + (2 * r * (row + 1)) / n - 0.012;
    for (let i = a; i < b;) {
      // Measure each row's own arc so tight bends take fewer inner stones.
      const centre = (l + v) / 2;
      const length = i === a && row % 2 ? 0.185 : 0.337 + 0.15 * g.random();
      let end = i,
        arc = 0;
      do {
        const L = p3(q[end], centre),
          R = p3(q[++end], centre);
        arc += hypot(L[0] - R[0], L[2] - R[2]);
      } while (end < b && arc < length && end - i < 6);
      if (end === b - 1) end++;
      const p = at(q, i + 0.045),
        t = at(q, end - 0.045);
      const corners = [p3(p, l), p3(t, l), p3(t, v), p3(p, v)];
      const tint = flags[floor(g.random() * flags.length)];
      const height = 0.019 + 0.015 * g.random();
      const middle = interp(p, t, 0.5);
      const M = p3(middle, (l + v) * 0.5);
      foot(M[0], M[2], min(0.61, 0.71 * (v - l)), 0.36);
      for (const P of corners) P[1] = bed(P[0], P[2]) + height;
      // Each corner wears independently. Keep the path seed sequence
      // identical so a new surface cannot rearrange the next bridge.
      const rim = corners.map(([x, y, z]) => {
        const wear = 0.052 + 0.023 * sin(73 * x + 47 * z);
        return [x + (M[0] - x) * wear, y + 0.011, z + (M[2] - z) * wear];
      });
      g.face(...rim, MAT.flagstone, tint, { width: 1, height: 1 });
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4,
          [x, y, z] = corners[j],
          [u, h, w] = corners[k];
        g.face(corners[j], corners[k], rim[k], rim[j], MAT.flagstone, tint, {
          width: 1,
          height: 0.04,
          shade: 0.95,
        });
        g.face(
          [x, y - 0.14, z],
          [u, h - 0.14, w],
          corners[k],
          corners[j],
          MAT.stone,
          tint,
          { shade: 0.61 },
        );
      }
      i = end;
    }
  }
}
function bents(g, q, a, b, r, bed, foot, paint, support, clear) {
  const n = max(1, ceil((q[b].at - q[a].at) / 2.75));
  const w = r * 0.743;
  for (const s of [-1, 1]) {
    const x = s * w;
    beams(
      g,
      q,
      a,
      b,
      x - 0.086,
      x + 0.086,
      -0.073,
      0.195,
      MAT.wood,
      paint ? 0x923727 : 0x72503a,
    );
  }
  if (r > 1) beams(g, q, a, b, -0.071, 0.071, -0.073, 0.18, MAT.wood, 0x774e34);
  for (let i = 0; i <= n; i++) {
    const t = at(q, a + ((b - a) * i) / n),
      p = (u, z = 0) => p3(t, u, z);
    g.rod(p(-r, -0.295), p(r, -0.295), 0.155, MAT.wood, 0x79543b);
    for (const s of [-1, 1]) {
      if (clear) continue;
      const x = s * w,
        B = p(x, -0.35),
        y = bed(B[0], B[2]) - 0.27;
      if (y >= B[1] - 0.02) continue;
      foot(B[0], B[2], 0.273, 0.86);
      support(B[0], B[2], 0.21, B[1]);
      g.rod([B[0], y, B[2]], B, 0.209, MAT.marineTimber, 0x735640, 9, 0.886);
      g.rod(p(x, -0.487), p(x, -0.421), 0.212, MAT.metal, 0x53433a, 9);
      if (B[1] - y > 1.17)
        g.rod(p(x, -1.03), p(x * 0.25, -0.36), 0.105, MAT.wood, 0x835b40);
    }
  }
}
// Raking struts seated in the walls carry the deck where boats must pass.
function struts(g, q, a, b, r) {
  const length = b - a;
  for (const dir of [1, -1]) {
    const from = at(q, dir > 0 ? a + length * 0.07 : b - length * 0.07);
    for (const s of [-1, 1])
      for (const [reach, drop] of [
        [0.36, 1.5],
        [0.21, 1.05],
      ]) {
        const to = at(q, dir > 0 ? a + length * reach : b - length * reach);
        const x = s * r * 0.743;
        const p = p3(from, x, -drop),
          v = p3(to, x, -0.27);
        g.rod(p, v, 0.17, MAT.wood, 0x8b3425, 8);
      }
  }
}
function arches(g, q, a, b, r, bed, foot, support) {
  const len = q[b].at - q[a].at;
  // Each bay is cut from a parabolic intrados, with individual ring stones.
  const count = max(1, round(len / 7.6));
  for (let j = 0; j <= count; j++) {
    const p = at(q, a + ((b - a) * j) / count);
    const bottom =
      min(
        low(p, r * 0.91, bed),
        p.floor ?? low(p, 0, bed),
        low(p, -r * 0.91, bed),
      ) - 0.42;
    const h = p.y - bottom - 0.15;
    if (h > 0.06) {
      g.at(p.x, bottom, p.z, Math.atan2(p.dx, p.dz), () => {
        g.box(0, h / 2, 0, 2 * r + 0.12, h, 0.674, MAT.stone, 0x938872);
        g.box(0, h - 0.19, 0, 2 * r + 0.21, 0.167, 0.81, MAT.stone, 0xbfae92);
        for (const e of [-1, 1]) {
          const side = e * (r + 0.054);
          const y = h * 0.762;
          g.rod(
            [side, -0.16, 0],
            [side, y, 0],
            0.612,
            MAT.stone,
            0xa79880,
            6,
            0.86,
          );
          g.rod(
            [side, y, 0],
            [side, y + 0.28, 0],
            0.522,
            MAT.stone,
            0xb4a58c,
            6,
            0.18,
          );
        }
      });
      foot(p.x, p.z, 0.8, 0.86);
      const n = max(1, ceil((2 * r) / 0.72));
      for (let m = 0; m <= n; m++) {
        const [x, y, z] = p3(p, r * ((2 * m) / n - 1), -0.15);
        support(x, z, 0.715, y);
      }
    }
    if (j === count) break;
    const start = a + ((b - a) * j) / count,
      span = (b - a) / count;
    const n = max(9, round(span * 0.73)),
      dip = min(1.37, (len / count) * 0.202);
    function arch(t) {
      return -0.39 - dip * (1 - 4 * t * (1 - t));
    }
    for (let k = 0; k < n; k++) {
      const x = k / n,
        y = (k + 1) / n;
      const A = at(q, start + span * x),
        B = at(q, start + span * y);
      panel(g, A, B, -r, r, arch(x), arch(y), -0.063, MAT.stone, granite, 0.94);
      const u = at(q, start + (span * (k + 0.017)) / n),
        v = at(q, start + (span * (k + 0.983)) / n);
      // The wedge-shaped reveal is proud of the spandrel.
      const tone = flags[(k + 3 * j) % flags.length];
      for (const sign of [-1, 1]) {
        const left = sign < 0 ? -r - 0.047 : r - 0.008;
        const right = sign < 0 ? -r + 0.008 : r + 0.047;
        const lift = k === floor(n * 0.5) ? 0.37 : 0.238;
        const U = { ...u, y: u.y + arch(x) },
          V = { ...v, y: v.y + arch(y) };
        panel(
          g,
          U,
          V,
          left,
          right,
          -0.037,
          -0.037,
          lift,
          MAT.plaster,
          tone,
          1.12,
        );
      }
    }
  }
  for (let i = a; i < b; i += 2) {
    panel(
      g,
      q[i],
      at(q, min(i + 1.967, b)),
      -r - 0.05,
      r + 0.05,
      -0.094,
      -0.094,
      0,
      MAT.stone,
      0xbcae9c,
    );
  }
}
function railing(g, q, a, b, r, style) {
  const stone = style === 1,
    red = style >= 2;
  const n = max(1, ceil((q[b].at - q[a].at) / 1.63));
  const c = red ? 0xb93820 : 0x825c40;
  for (const e of [-1, 1]) {
    const x = e * (r - (stone ? 0.051 : 0.07));
    if (stone) {
      beams(
        g,
        q,
        a,
        b,
        x - 0.104,
        x + 0.104,
        0.572,
        0.599,
        MAT.stone,
        0xa49783,
      );
      beams(
        g,
        q,
        a,
        b,
        x - 0.136,
        x + 0.136,
        0.642,
        0.085,
        MAT.plaster,
        0xc0b29e,
      );
    } else {
      beams(
        g,
        q,
        a,
        b,
        x - 0.058,
        x + 0.058,
        0.85,
        0.086,
        MAT.wood,
        red ? 0x362a26 : 0x987251,
      );
      beams(g, q, a, b, x - 0.031, x + 0.031, 0.342, 0.071, MAT.wood, c);
      if (red)
        beams(g, q, a, b, x - 0.031, x + 0.031, 0.62, 0.086, MAT.wood, c);
    }
    for (let i = 0; i <= n; i++) {
      const p = at(q, a + ((b - a) * i) / n);
      const end = i === 0 || i === n;
      if (stone && !end) continue;
      const P = (u) => p3(p, x, u);
      if (stone) {
        g.rod(P(-0.057), P(0.76), 0.308, MAT.stone, 0xae9e87);
        g.rod(P(0.75), P(0.86), 0.366, MAT.plaster, 0xc4b49f);
        g.rod(P(0.85), P(0.94), 0.32, MAT.plaster, granite, 4, 0.63);
      } else {
        g.rod(P(-0.206), P(0.902), end ? 0.154 : 0.108, MAT.wood, c);
        g.rod(P(-0.093), P(0.084), end ? 0.182 : 0.122, MAT.metal, iron);
        g.rod(
          P(0.9),
          P(0.957),
          end ? 0.177 : 0.128,
          MAT.metal,
          red ? 0x392d29 : 0x675343,
        );
        if (red && end) {
          g.rod(P(0.93), P(1.06), 0.113, MAT.metal, 0xe3b664, 8, 0.54);
          g.rod(P(1.06), P(1.11), 0.067, MAT.metal, 0xc6a156, 8, 0.12);
        }
        if (red && i < n) {
          const o = at(q, a + ((b - a) * (i + 0.5)) / n);
          g.rod(p3(o, x, 0.02), p3(o, x, 0.611), 0.066, MAT.wood, c);
        }
      }
    }
  }
}

// The camera looks across the longest clear run of water next to a
// stone arch. A missing bridge, a filled channel or a new lot can remove it.
function canalView(q, a, b, r, sea, bed, buildings, best) {
  const span = q[b].at - q[a].at;
  if (span < 4 || (best && best.span >= span)) return best;
  const { x, z, dx, dz } = at(q, (a + b) / 2);
  for (const side of [1, -1]) {
    const point = (u, w, h) => [
      x + dx * u + side * dz * w,
      sea + h,
      z + dz * u - side * dx * w,
    ];
    const eye = point(-1.14 * r, 16, 3.8);
    const target = point(r, 1, 0.2);
    let clear = true;
    for (let i = 1; i <= 30; i++) {
      const t = i / 30;
      const [u, , v] = point(r * (1 - 2.14 * t), 1 + 15 * t, 0);
      if (
        plateOf(bed).margin(u, v) <= 0.1 ||
        bed(u, v) > sea - 0.03 ||
        buildings.some((h) => h.covers(u, v, 0.2))
      ) {
        clear = false;
        break;
      }
    }
    if (clear) return { span, eye, target };
  }
  return best;
}

// Festival lanterns under the edge of an arched bridge, doubled by the water.
function garland(g, q, a, b, r, drop = 0.12) {
  const span = q[b].at - q[a].at,
    count = Math.max(3, Math.round(span / 0.92));
  for (let k = 1; k < count; k++) {
    const at = q[a].at + (span * k) / count;
    let i = a;
    while (i < b - 1 && q[i + 1].at < at) i++;
    const p = q[i],
      n = q[i + 1],
      t = (at - p.at) / (n.at - p.at);
    const x = p.x + (n.x - p.x) * t,
      y = p.y + (n.y - p.y) * t,
      z = p.z + (n.z - p.z) * t;
    for (const s of [-1, 1])
      bonbori(
        g,
        x - s * p.dz * (r + 0.24),
        y - drop,
        z + s * p.dx * (r + 0.24),
        Math.atan2(p.dz, -p.dx),
        0.82,
        k % 2 ? 3 : 0,
      );
  }
}
export function connections(
  s,
  bed,
  shade,
  revision = 0,
  prior = null,
  stage = null,
) {
  const roads = s.paths ?? [];
  const walls = s.landform === 5;
  const key =
    roads.length || walls
      ? JSON.stringify([
          s.width,
          s.length,
          s.pitch,
          walls ? s.relief : 0,
          roads,
          s.seed,
          s.houses,
          roads.some(
            (p) =>
              p.paving === 3 && (p.rail ?? roadDefaults.rail) && p.width > 2.6,
          )
            ? s.garden
            : null,
          s.level,
          revision,
          stage ? s.springs : null,
          s.parked,
        ])
      : "";
  if (!roads.length && !walls)
    return { key, count: 0, spans: 0, mask: null, mesh: null };
  const cached = key === prior?.key;
  const contacts = [],
    piers = cached ? prior.piers : [];
  function support(x, z, d, top) {
    const level = s.level + (stage?.(x, z) ?? 0);
    if (bed(x, z) < level - 0.045 && top > level - 0.4 * d)
      piers.push([x, z, d, top - level]);
  }
  function foot(...args) {
    contacts.push(args);
  }

  const g = cached
    ? null
    : joinery(845 + s.seed, walls || roads.some((p) => p.paving === 3));
  const buildings = (s.houses ?? []).map((h) => frame(h));
  const granitePaths = new Map();
  const levels = new Map();
  if (g && walls) embankment(g, s, bed, foot);
  const mask = cached ? null : trackField(roads, 1024, plate(s));
  const views = [];
  const furnish = streetDetails(g, s, bed, buildings, foot, mask, views);
  const stops = g?.isolated(0, () => teaLanes(g, s, bed, foot, stage));
  let spans = 0,
    length = 0,
    canal = cached ? prior.canal : null;
  for (const route of roads) {
    const path = { ...roadDefaults, ...route },
      r = path.width * 0.5;
    const { q, bridges, flats } = grade(path, bed, s.level, buildings, stage);
    if (q.length < 2) continue;
    length += q.at(-1).at;
    spans += bridges.length;
    for (let i = 0; i < q.length; i += 2) {
      const p = q[i];
      if (!p.free) continue;
      const h = max(0, p.y - p.floor);
      shade(p.x, p.z, r * 1.14, 0.073 / (1 + h));
    }
    if (!g) continue;
    if (path.paving === 4) {
      granitePaths.set(path.id, q);
      g.isolated(0, () => furnish?.(path, q));
    }
    if (path.paving === 3) {
      furnish?.(path, q);
      // A useful dominant plane on edited streets. The projection fades
      // out away from this level, including on the bridge approaches.
      for (const p of q)
        if (p.free && !p.wet && !p.lifted) {
          const y = round(p.floor * 50) / 50;
          levels.set(y, (levels.get(y) ?? 0) + 1);
        }
    }
    for (const [a, b] of bridges) {
      const clear = walls && q[b].at - q[a].at < 15;
      // Between two streets at one height the girders run level.
      if (clear && (path.bridge === 0 || path.bridge === 3))
        for (let i = a, h = max(q[a].y, q[b].y); i <= b; i++) q[i].y = h;
      if (q[a].outlet || (clear && path.bridge === 0 && path.paving === 3)) {
        g.isolated(0, () =>
          canalBridge(g, q, a, b, r, bed, foot, support, path.rail, clear),
        );
        continue;
      }
      if (clear && path.bridge >= 2 && fits(q, a, b, r)) {
        if (path.bridge === 3) {
          steel(g, q, a, b, at);
          for (const [from, to] of hangers(q, a, b, at))
            festoon(g, from, to, 2, { sag: 0.05, size: 0.86, lit: 3 });
        } else {
          lacquered(g, q, a, b, at);
          garland(g, q, a, b, r, 0.36);
        }
        continue;
      }
      if (path.bridge === 1) {
        arches(g, q, a, b, r, bed, foot, support);
        if (path.paving === 4)
          canal = canalView(q, a, b, r, s.level, bed, buildings, canal);
      } else {
        bents(g, q, a, b, r, bed, foot, path.bridge >= 2, support, clear);
        if (clear) struts(g, q, a, b, r);
        boards(g, q, a, b, r);
      }
      if (path.rail) railing(g, q, a, b, r, path.bridge);
      if (clear && path.bridge >= 2) garland(g, q, a, b, r);
    }
    if (path.paving === 1 || path.paving === 2)
      for (let [a, b] of flats) {
        if (q[a - 1]?.lifted) a--;
        if (q[b + 1]?.lifted) b++;
        walk(g, q, a, b, r, bed, path.paving === 2, foot);
      }
  }
  if (g) g.isolated(0, () => park(g, s.parked, bed, foot));
  for (const args of cached ? prior.contacts : contacts) shade(...args);
  const mesh = g?.finish();
  return {
    key,
    contacts,
    piers,
    count: roads.length,
    spans,
    length,
    cached,
    stops,
    canal,
    // Objects modelled one by one, for props.mjs to set down.
    standing: cached ? prior.standing : mesh?.objects,
    waterfront: cached
      ? prior.waterfront
      : (views.sort(
          (a, b) => b.approach - a.approach || b.posts - a.posts,
        )[0] ?? null),
    hasAsphalt: roads.some((v) => v.paving === 3),
    hasGranite: granitePaths.size > 0,
    stones: granitePaths.size
      ? hiddenSetts(roads, s.houses ?? [], (p) => granitePaths.get(p.id))
      : [],
    streetLevel: [...levels].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    mask,
    mesh,
  };
}
