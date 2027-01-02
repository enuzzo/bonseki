// Real rock laid over a hillside. A scanned face walks over the ground from the
// point where it is put, so lengths stay true on any slope and nothing is
// stretched; its torn border dives into the soil, where plants take over.
// Around a house the same rock becomes the level shelf the house stands on.
import { plate } from "./plate.mjs";
import { rockOf } from "./lithology.mjs";
import { hashCell } from "./landform.mjs";
import { rasterise, light } from "./cliff.mjs";
import { frame } from "../streets/lot.mjs";
import { facesOf } from "./scans.mjs";
import { bookOf, layBeds } from "./strata.mjs";
import { reach, basin } from "../buildings/coast-house.mjs";
import { clearance, onStairs } from "../streets/stairs.mjs";
import { cavesOf } from "./cave.mjs";
import { gape, line, trim } from "./lining.mjs";
import { loading } from "../streets/railway.mjs";
import { overSlip } from "../streets/slipway.mjs";
import { overQuays } from "../streets/quay.mjs";
import { overHeap } from "./breakwater.mjs";
const { abs, ceil, cos, floor, hypot, max, min, round, sin, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Around a wall: metres kept level, metres before the hill may rise again and
// how fast, how rough the level part is, and how tall the boulders are that
// nobody took away from the brink.
export const shelf = {
  level: 2.6,
  free: 7,
  rise: 0.8,
  relief: 0.12,
  brink: 1.1,
};
const steps = 14;
const overlap = 0.9;

// Slow hills of chance between 0 and 1, three metres apart.
function patch(x, z, seed) {
  const i = floor(x),
    j = floor(z),
    a = smooth(0, 1, x - i),
    b = smooth(0, 1, z - j);
  const at = (u, v) => (hashCell(u, v, seed) % 1000) / 1000;
  return (
    (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
    (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  );
}

export function clad(s, height, blocked = () => false, spared) {
  const record = rockOf(s),
    faces = record?.scan && !record.beds && facesOf(record.scan);
  if (record?.beds ? !bookOf(record.scan) : !faces || !s.faces?.length)
    return { mesh: null };
  const caves = cavesOf(s) ?? [];
  const p = plate(s),
    { nx, nz } = p;

  // Height and slope of the ground on its grid, read hundreds of thousands of
  // times below. The slope is taken over a metre and a half.
  const H = new Float32Array(p.size),
    E = new Float32Array(p.size),
    F = new Float32Array(p.size);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) H[j * nx + i] = height(p.x(i), p.z(j));
  const o = max(1, round(0.8 * p.density));
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = max(0, i - o),
        b = min(nx - 1, i + o),
        c = max(0, j - o),
        d = min(nz - 1, j + o);
      E[j * nx + i] = (H[j * nx + a] - H[j * nx + b]) / ((b - a) * p.pitch);
      F[j * nx + i] = (H[c * nx + i] - H[d * nx + i]) / ((d - c) * p.pitch);
    }
  const q = new Float64Array(4);
  // Height, then normal, of the ground under a point.
  function under(x, z) {
    const u = clamp(p.u(x), 0, nx - 1.001),
      v = clamp(p.v(z), 0, nz - 1.001);
    const i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      k = j * nx + i;
    const w0 = (1 - a) * (1 - b),
      w1 = a * (1 - b),
      w2 = (1 - a) * b,
      w3 = a * b;
    const e = E[k] * w0 + E[k + 1] * w1 + E[k + nx] * w2 + E[k + nx + 1] * w3,
      f = F[k] * w0 + F[k + 1] * w1 + F[k + nx] * w2 + F[k + nx + 1] * w3;
    const l = 1 / Math.sqrt(e * e + f * f + 1);
    q[0] = H[k] * w0 + H[k + 1] * w1 + H[k + nx] * w2 + H[k + nx + 1] * w3;
    q[1] = e * l;
    q[2] = l;
    q[3] = f * l;
    return q;
  }

  const homes = (s.houses ?? []).map((h) => ({
    h,
    q: frame(h),
    local: frame(h).local,
    y: height(h.x, h.z),
  }));
  const flight = onStairs(s.stairs);
  // How high rock may stand here, or Infinity far from any wall.
  function ceiling(x, z) {
    let top = min(
      clearance(s, x, z),
      loading(s.railway, x, z),
      s.slipway ? overSlip(s.slipway, x, z) + 0.1 : Infinity,
      overQuays(s.quays, x, z),
      s.breakwater ? overHeap(s, x, z, height(x, z)) : Infinity,
    );
    for (const { h, local, y } of homes) {
      const [a, b] = local(x, z);
      const away = hypot(max(0, abs(a) - h.w / 2), max(0, abs(b) - h.d / 2));
      // A tower house is dug into the slope: the rock only keeps out of it.
      if (h.style === 7) {
        if (away < 0.5) top = min(top, height(x, z) - 0.1 + 2 * away);
        continue;
      }
      const left =
        shelf.brink *
        smooth(shelf.level, shelf.level + 2, away) *
        smooth(0.5, 0.66, patch(x / 2.6, z / 2.6, s.seed + 31));
      top = min(top, y + 0.02 + left + shelf.rise * max(0, away - shelf.free));
      // Under the pool, and before its clear side, the rock was cut away.
      if (h.style !== 6) continue;
      const beside = max(
        reach[0] - 2.2 - a,
        a - reach[1],
        reach[2] + 1.6 - b,
        b - reach[3],
      );
      if (beside < 0.9)
        top = min(top, y + 1 - basin.deep - 0.42 + 1.6 * max(0, beside));
    }
    return top;
  }

  const laid = record.beds
    ? layBeds(s, p, record, under, ceiling, spared)
    : null;
  const {
    worn,
    P,
    U,
    T,
    I,
    from = [],
  } = laid ?? { worn: [], P: [], U: [], T: [], I: [] };
  const spans = [];
  if (laid) {
    for (let i = P.length / 3; i--;) from.push(0);
    spans.push([0, 0, I.length]);
  } else
    s.faces.forEach(([kind, x0, z0, spin, scale, sunk], order) => {
      const face = faces[kind];
      if (!face) return;
      const { position: S, rim, uv, twin, index } = face,
        n = rim.length,
        base = P.length / 3;
      under(clamp(x0, -p.hx, p.hx), clamp(z0, -p.hz, p.hz));
      const N = [q[1], q[2], q[3]];
      // Up the slope, and to its right.
      let up = [-N[1] * N[0], 1 - N[1] * N[1], -N[1] * N[2]];
      let l = hypot(...up);
      up = l > 1e-3 ? up.map((v) => v / l) : [0, 0, -1];
      const right = [
        up[1] * N[2] - up[2] * N[1],
        up[2] * N[0] - up[0] * N[2],
        up[0] * N[1] - up[1] * N[0],
      ];
      const c = cos((spin * PI) / 180),
        e = sin((spin * PI) / 180);
      const place = new Float32Array(3 * n),
        flat = new Float32Array(n),
        done = new Int32Array(n).fill(-1);
      for (let i = 0; i < n; i++) {
        // Both sides of a seam land on the same spot, to the last bit.
        if (done[twin[i]] >= 0) {
          const k = 3 * done[twin[i]];
          place.set(place.subarray(k, k + 3), 3 * i);
          flat[i] = flat[k / 3];
          continue;
        }
        done[twin[i]] = i;
        const a = scale * (S[3 * i] * c - S[3 * i + 1] * e),
          b = scale * (S[3 * i] * e + S[3 * i + 1] * c),
          far = hypot(a, b);
        let x = x0,
          z = z0,
          dx = (a * right[0] + b * up[0]) / (far || 1),
          dy = (a * right[1] + b * up[1]) / (far || 1),
          dz = (a * right[2] + b * up[2]) / (far || 1);
        for (let k = 0; k < steps; k++) {
          under(x, z);
          const t = dx * q[1] + dy * q[2] + dz * q[3];
          dx -= t * q[1];
          dy -= t * q[2];
          dz -= t * q[3];
          l = 1 / (hypot(dx, dy, dz) || 1);
          dx *= l;
          dy *= l;
          dz *= l;
          x += (dx * far) / steps;
          z += (dz * far) / steps;
          if (!record.sheer) continue;
          // On a wall a hair sideways is metres of height: back to the height the
          // step was meant to reach, straight up or down the slope.
          const wanted = q[0] + (dy * far) / steps;
          for (let r = 0; r < 2; r++) {
            under(x, z);
            const gx = -q[1] / (q[2] || 1e-3),
              gz = -q[3] / (q[2] || 1e-3),
              back = (wanted - q[0]) / (1 + gx * gx + gz * gz);
            x += clamp(back * gx, -0.3, 0.3);
            z += clamp(back * gz, -0.3, 0.3);
          }
        }
        under(x, z);
        let out = scale * S[3 * i + 2] - sunk;
        out -= max(0, 1 - (rim[i] * scale) / 1.1) * max(0.9, out + 0.6);
        const [y0, n0, n1, n2] = q,
          x1 = x,
          z1 = z;
        const over = (d) => {
          x = x1 + d * n0;
          z = z1 + d * n2;
          return y0 + d * n1 - max(ceiling(x, z), under(x, z)[0] + 0.03);
        };
        let above = over(out);
        // Worn level where people walk: the cracks stay, the bumps go. A bump is
        // pushed back the way it came out, or it would smear along the slope.
        if (above > 0) {
          flat[i] = smooth(0, 0.5, above);
          let lo = min(0, out),
            hi = out;
          for (let k = 0; k < 7; k++) {
            const mid = (lo + hi) / 2;
            if (over(mid) > 0) hi = mid;
            else lo = mid;
          }
          out = lo + shelf.relief * Math.tanh(above / 1.5);
          over(out);
        }
        let y = y0 + out * n1;
        // Under a house the rock stays, worn level: the floor stands on it.
        // Under a stair it goes on as it is: the ceiling keeps it below the slab.
        if (
          blocked(x, z, 0.15) &&
          !flight(x, z, 0.4) &&
          !homes.some(({ q }) => q.covers(x, z, 1.4))
        )
          y = min(y, height(x, z) - 0.12);
        place[3 * i] = x;
        place[3 * i + 1] = y;
        place[3 * i + 2] = z;
      }
      // The mouth of a cave stays open, with a clean lip.
      const open = caves.length
        ? trim(place, index, (x, y, z) => gape(caves, x, y, z))
        : null;
      for (const v of place) P.push(v);
      for (const v of flat) {
        worn.push(v);
        from.push(order);
      }
      const start = I.length;
      for (let i = 0; i < n; i++) {
        U.push(uv[2 * i], uv[2 * i + 1]);
        T.push(
          record.sheets?.[kind] ?? kind,
          (hashCell(order, 7, s.seed) % 1000) / 1000,
        );
      }
      const inside = (k) => p.margin(place[3 * k], place[3 * k + 2]) > 0.02;
      // Beside a steep cut worn rock can fold over itself and show its back.
      const folded = (a, b, d) => {
        const at = (k, i) => place[3 * k + i],
          [ux, uy, uz] = [0, 1, 2].map((i) => at(b, i) - at(a, i)),
          [vx, vy, vz] = [0, 1, 2].map((i) => at(d, i) - at(a, i)),
          x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        under(at(a, 0), at(a, 2));
        return x * q[1] + y * q[2] + z * q[3] < 0;
      };
      const buried = (k) =>
        place[3 * k + 1] < under(place[3 * k], place[3 * k + 2])[0] - 0.06;
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i],
          b = index[i + 1],
          d = index[i + 2];
        if (!inside(a) || !inside(b) || !inside(d)) continue;
        if (open?.[a] && open[b] && open[d]) continue;
        if (buried(a) && buried(b) && buried(d)) continue;
        if (flat[a] && flat[b] && flat[d] && folded(a, b, d)) continue;
        I.push(base + a, base + b, base + d);
      }
      spans.push([order, start, I.length]);
    });

  const fine = clamp(p.pitch / 2, 0.1, 0.4),
    fx = ceil(p.width / fine) + 1,
    fz = ceil(p.length / fine) + 1;
  const roof = new Float32Array(fx * fz).fill(-1e3),
    owner = new Int16Array(fx * fz).fill(-1);
  for (const [order, start, end] of spans) {
    const index = I.slice(start, end),
      before = roof.slice();
    rasterise(
      { position: P, index },
      index.length / 3,
      roof,
      fine,
      fx,
      fz,
      p,
      false,
    );
    for (let k = 0; k < roof.length; k++)
      if (roof[k] > before[k]) owner[k] = order;
  }
  const cell = (x, z) =>
    clamp(round((z + p.hz) / fine), 0, fz - 1) * fx +
    clamp(round((x + p.hx) / fine), 0, fx - 1);
  const on = (x, z) => roof[cell(x, z)];
  // Faces overlap. What lies well inside another one is never seen; the depth
  // is taken across the slope, or a steep wall would lose what shows. The foot
  // of a boulder under its own belly stays.
  const deep = (k) => {
    const x = P[3 * k],
      z = P[3 * k + 2];
    if (owner[cell(x, z)] === from[k]) return false;
    return (on(x, z) - P[3 * k + 1]) * under(x, z)[2] > overlap;
  };
  const mesh = compact(
    P,
    U,
    T,
    worn,
    I.filter((_, i) => {
      const k = i - (i % 3);
      return !(deep(I[k]) && deep(I[k + 1]) && deep(I[k + 2]));
    }),
  );
  mesh.normal = normals(mesh);
  mesh.wear = new Float32Array((4 * mesh.position.length) / 3);
  light(mesh, roof, fine, fx, fz, p, height);
  // How much soil can gather: the height of rock above the ground around it.
  for (let i = 0; i < mesh.wear.length / 4; i++) {
    const x = mesh.position[3 * i],
      z = mesh.position[3 * i + 2];
    mesh.wear[4 * i] = mesh.position[3 * i + 1] - under(x, z)[0];
    mesh.wear[4 * i + 1] = mesh.flat[i];
  }
  delete mesh.flat;
  for (const c of caves)
    if (faces[record.lining])
      line(mesh, c, faces[record.lining], record.sheets[record.lining], height);

  const stand = Object.assign((x, z) => max(on(x, z), height(x, z)), {
    plate: p,
  });
  const tops = new Float32Array(p.size).fill(-60);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const y = on(p.x(i), p.z(j));
      if (y > -999) tops[j * nx + i] = y;
    }
  // Things grow in the soil between the rocks, and in a few cracks.
  const barren = (x, z) =>
    on(x, z) > height(x, z) + 0.03 &&
    hashCell(round(x * 8), round(z * 8), s.seed + 17) % 100 > 6;
  return {
    mesh: Object.assign(mesh, { scan: record.scan }),
    barren,
    sink: new Float32Array(2 * p.size),
    tops,
    stand,
    rubble: [],
    blocks: [],
  };
}

function compact(P, U, T, W, I) {
  const name = new Int32Array(P.length / 3).fill(-1),
    index = new Uint32Array(I.length);
  let n = 0;
  for (let i = 0; i < I.length; i++) {
    if (name[I[i]] < 0) name[I[i]] = n++;
    index[i] = name[I[i]];
  }
  const pick = (a, w) => {
    const b = new Float32Array(n * w);
    for (let i = 0; i < name.length; i++)
      if (name[i] >= 0)
        for (let k = 0; k < w; k++) b[name[i] * w + k] = a[i * w + k];
    return b;
  };
  return {
    position: pick(P, 3),
    uv: pick(U, 2),
    tone: pick(T, 2),
    flat: pick(W, 1),
    index,
  };
}

// Smooth across the seams of the photograph.
function normals({ position: P, index: I }) {
  const N = new Float32Array(P.length),
    first = new Map(),
    same = new Uint32Array(P.length / 3);
  for (let i = 0; i < same.length; i++) {
    const key = P[3 * i] + "," + P[3 * i + 1] + "," + P[3 * i + 2];
    if (!first.has(key)) first.set(key, i);
    same[i] = first.get(key);
  }
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [3 * same[I[i]], 3 * same[I[i + 1]], 3 * same[I[i + 2]]];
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
  for (let i = 0; i < same.length; i++) {
    const k = 3 * same[i],
      l = hypot(N[k], N[k + 1], N[k + 2]) || 1;
    if (same[i] === i) for (let d = 0; d < 3; d++) N[k + d] /= l;
    else for (let d = 0; d < 3; d++) N[3 * i + d] = N[k + d];
  }
  return N;
}
