// Adapted from Netmilk's Vita Ignota, src/aquarium/scapes/madrepore.ts
// (stag, finger, shelves, maze) and src/aquarium/coral.ts
// (acropora, plates, fan). Copyright (c) 2026 Netmilk Studio. MIT.
// The same small catalogue serves the renderer and the depth survey.
// All sides are present, as the observer can walk around this reef.
import { Vector3 } from "three";
import { hashCell } from "../land/landform.mjs";
const { sin, cos, sqrt, PI } = Math;
const tau = 2 * PI,
  golden = PI * (3 - sqrt(5));
const point = (x, y, z) => new Vector3(x, y, z);
const unitAt = (seed, key, i) => hashCell(key, i, seed) / 4294967296;

// stag + finger. Every fork starts at its parent's endpoint. Keep a
// quadratically bent centreline and shorten the intervals towards the light.
export function stag(seed, limb, bud) {
  const stems = 4,
    span = 0.47,
    height = 0.75;
  const rise = point(0, 1, 0),
    size = Math.hypot(span, height);
  const shoots = [];
  function finger(a, b, c, thick, level, key) {
    const mid = a.clone().addScaledVector(b, 2).add(c).multiplyScalar(0.25);
    const end = thick * (level === 2 ? 0.62 : 0.8);
    const path = [a, mid, c];
    const radii = [thick, (thick + end) * 0.5, end];
    if (level === 2) {
      // Additional roll of the axial lip, sampled from acropora's tip.
      path.splice(2, 0, c.clone().lerp(mid, 0.24));
      radii.splice(2, 1, end, end * 0.59);
    }
    shoots.push([
      path,
      radii,
      level ? 5 : 6,
      [0, 0.32, 0.56][level],
      [0.32, 0.56, 1][level],
      key,
    ]);
    if (level !== 1) return;
    // acropora: spiral lateral buds. Use an actual point of the sampled
    // finger to avoid a gap on its concave side, even on a tilted colony.
    const az = golden * key + 0.5 * unitAt(seed, key, 90);
    const shoot = point(cos(az), 0.8, sin(az)).normalize();
    const tip = mid
      .clone()
      .addScaledVector(shoot, thick * (2.6 + 1.6 * unitAt(seed, key, 8)));
    shoots.push([
      [mid, tip],
      [thick * 0.57, thick * 0.31],
      4,
      0.44,
      0.93,
      key + 97,
    ]);
  }
  function fork(from, dir, length, thick, level, key) {
    const r = (i) => unitAt(seed, key, i);
    const bend = dir.clone().addScaledVector(rise, 0.42).normalize();
    const b = from.clone().addScaledVector(dir, length * 0.5);
    const c = b.clone().addScaledVector(bend, length * 0.5);
    finger(from, b, c, thick, level, key);
    if (level === 2) return;
    const kids = level ? 2 : 3;
    const side = point(0.3, 0.2, 1).cross(bend).normalize();
    const other = bend.clone().cross(side);
    for (let j = 0; j < kids; j++) {
      // One child carries the main axis past an oblique, shorter twig.
      // This avoids making the same two-pronged fork at every tip.
      const a = (tau * j) / kids + 5 * r(1) + 0.36 * r(15 + j);
      const open = level
        ? (j ? 0.63 : 0.13) + 0.38 * r(2 + j)
        : 0.5 + 0.28 * r(2 + j);
      const next = bend
        .clone()
        .addScaledVector(side, open * cos(a))
        .addScaledVector(other, open * sin(a))
        .normalize();
      fork(
        c,
        next,
        length * (level && j ? 0.46 + 0.37 * r(5 + j) : 0.74 + 0.2 * r(5 + j)),
        thick * 0.82,
        level + 1,
        key * 4 + j + 1,
      );
    }
  }
  for (let i = 0; i < stems; i++) {
    const d = sqrt((i + 0.35) / stems),
      w = golden * i + seed;
    const direction = point(
      1.25 * span * d * cos(w),
      height * (1.05 - 0.45 * d),
      span * d * sin(w),
    ).normalize();
    fork(
      point(0.1 * span * cos(w), -0.076, 0.1 * span * sin(w)),
      direction,
      size * 0.42 * (0.85 + 0.3 * unitAt(seed, i, 90)),
      0.043,
      0,
      i + 1,
    );
  }
  // Normalize axes about the holdfast, not about the box centre. A change
  // to a branch must not float the foot or break the mean water plane.
  let x = 0,
    y = 0,
    z = 0;
  for (const [path] of shoots)
    for (const p of path) {
      x = Math.max(x, Math.abs(p.x));
      y = Math.max(y, p.y);
      z = Math.max(z, Math.abs(p.z));
    }
  const scale = point(0.443 / x, 0.747 / y, 0.386 / z);
  for (const [path, radii, sides, from, to, key] of shoots) {
    const points = path.map((p) => p.clone().multiply(scale));
    limb(points, radii, 0, sides, true, from, to, key);
    // acropora's smaller cups spiral up the flanks, toward the axial
    // polyp. Measure the root on the actual polyline after normalization.
    const count = path.length === 4 ? 3 : from === 0.32 ? 2 : 0;
    for (let i = 0; i < count; i++) {
      const t = 0.32 + (1.53 * (i + unitAt(seed, key, i + 32) * 0.65)) / count;
      const row = Math.floor(t),
        u = t - row;
      const p = points[row].clone().lerp(points[row + 1], u);
      const axis = points[row + 1].clone().sub(points[row]).normalize();
      const side = point(0.18, 0.06, 1).cross(axis).normalize();
      const a = golden * (i + key);
      const radial = side
        .clone()
        .multiplyScalar(cos(a))
        .addScaledVector(axis.clone().cross(side), sin(a));
      const r = radii[row] + (radii[row + 1] - radii[row]) * u;
      const start = p.clone().addScaledVector(radial, 0.49 * r);
      const end = p
        .addScaledVector(radial, r * (1.46 + 0.48 * unitAt(seed, key, i + 48)))
        .addScaledVector(axis, 1.08 * r);
      bud(
        start,
        end,
        0.52 * r,
        4,
        0,
        a,
        from,
        0.77 + 0.18 * unitAt(seed, key, 19 + i),
      );
    }
  }
}

// shelves + plates. Leaves reach farther in the direction of their own
// growth. A raised lip turns under the shelf and joins the common stalk.
export function shelves(seed, vertex, ring, close, limb, bud) {
  const stalk = [
    point(0, -0.071, 0),
    point(-0.06, 0.24, 0.03),
    point(0.01, 0.5, 0.012),
  ];
  limb(stalk, [0.085, 0.06, 0.037], 1, 6, false);
  const span = 0.48;
  for (let i = 0; i < 3; i++) {
    const to = i * golden + seed;
    const reach = span * (1.09 - 0.13 * i) * (0.9 + 0.2 * unitAt(seed, i, 0));
    const base = i
      ? stalk[1].clone().lerp(stalk[2], i === 1 ? 0.33 : 0.965)
      : stalk[0].clone().lerp(stalk[1], 0.745);
    const uv = 0.28 * i;
    const rim = [],
      inner = [];
    let prev = [vertex(base.clone().add(point(0, 0.024, 0)), uv, uv, 1, 0.18)];
    for (const [t, under] of [
      [0.42, 0],
      [0.79, 0],
      [1, 0],
      [0.97, 1],
    ]) {
      const next = [];
      for (let k = 0; k < 36; k++) {
        const a = (tau * k) / 36,
          lean = 0.5 + 0.5 * cos(a - to);
        const wave =
          sin(5 * a + 2 * i + seed) +
          0.6 * sin(8 * a + i) +
          0.35 * sin(13 * a + seed);
        const d =
          reach * (0.46 + 0.54 * lean ** 0.8) * t * (1 + 0.06 * wave * t);
        const x = d * cos(a),
          z = 0.86 * d * sin(a);
        const lift =
          0.022 +
          span *
            (0.154 * lean * t ** 1.5 +
              0.035 * wave * t * t +
              0.029 * sin(9 * t + i) -
              0.051 * under);
        const p = base.clone().add(point(x, lift, z));
        if (t === 1) rim.push(p);
        if (t === 0.79) inner.push(p);
        next.push(vertex(p, uv + x, uv + z, 1, t * (1 - 0.32 * under)));
      }
      ring(prev, next);
      prev = next;
    }
    close(prev, vertex(base.clone().sub(point(0, 0.051, 0)), uv, uv, 1, 0.02));
    // Short, separately lit heads along the exposed lip. Their origins
    // are barycentric points on a triangle in the outermost strip.
    for (let j = 0; j < 60; j++) {
      const r = (h) => unitAt(seed, 60 * i + j, h);
      const f = ((j + 0.87 * r(7)) * rim.length) / 60,
        k = Math.floor(f);
      const foot = rim[k]
        .clone()
        .lerp(rim[(k + 1) % rim.length], f - k)
        .lerp(inner[k], 0.06 + 0.56 * r(4) ** 2);
      const a = (tau * f) / rim.length + 0.54 * (r(2) - 0.5);
      const reach = 0.008 + 0.02 * r(1);
      const tip = foot
        .clone()
        .add(point(reach * cos(a), 0.017 + 0.027 * r(3), reach * sin(a)));
      foot.y -= 0.006;
      bud(foot, tip, 0.009 + 0.011 * r(5), 5, 1, a, 0.77, 1.1);
    }
  }
}

// maze. A low-frequency folded wall in model space breaks the silhouette.
// The narrower septa and valleys come from the filtered relief texture.
export function maze({ x, y, z }, seed) {
  const k = 4.65;
  const u = k * x + 1.1 * sin(k * 0.45 * y + seed);
  const v = k * y + 1.1 * sin(k * 0.45 * z + 2 * seed);
  const w = k * z + 1.1 * sin(k * 0.45 * x + 3 * seed);
  const g = sin(u) * cos(v) + sin(v) * cos(w) + sin(w) * cos(u);
  return Math.exp(-((g / 0.54) ** 2));
}

// fan. Bring each curving twig back to the real, folded membrane by
// interpolating its faces, not a second approximation to their curvature.
export function fan(seed, vertex, limb, index) {
  const root = point(0, 0.142, 0);
  limb(
    [point(0, -0.08, 0), point(-0.024, 0.083, 0.015), root],
    [0.049, 0.03, 0.022],
    5,
    6,
    false,
  );
  const start = vertex(root, 0, 0, 3, 0);
  const web = [];
  let prev;
  const sectors = 32,
    steps = 5;
  for (let i = 0; i <= sectors; i++) {
    const row = [start],
      a = (i / sectors - 0.5) * 3.04;
    const margin =
      0.022 * sin(4.5 * a + 0.41) +
      0.062 * cos(9 * a + 0.42) +
      0.031 * sin(14 * a);
    web.push([root]);
    for (let j = 1; j <= steps; j++) {
      const t = j / steps,
        r = 0.58 - 0.055 * a * a + margin * t * t;
      const p = point(
        1.15 * r * t * sin(a) + 0.019 * t * sin(3.1 * a + 2.2 * t),
        root.y + t * (0.84 * r * cos(a) + 0.056),
        (0.108 + 0.61 * r * cos(a)) * t +
          0.061 * t * t * sin(2.4 * a + 0.6) +
          0.022 * t * cos(6 * a),
      );
      web[i].push(p);
      row.push(vertex(p, 0.52 * a * (0.15 + 0.85 * t), 0.73 * t, 3, t));
      if (i) {
        if (j > 1) index.push(prev[j - 1], prev[j], row[j - 1]);
        index.push(prev[j], row[j], row[j - 1]);
      }
    }
    prev = row;
  }
  function attach({ x, y }) {
    const s = Math.max(
      0.001,
      Math.min(sectors - 0.001, (0.5 + Math.atan2(x, y) / 3.04) * sectors),
    );
    const t = Math.min(0.999, Math.hypot(x, y)) * steps;
    const i = Math.floor(s),
      j = Math.floor(t),
      u = s - i,
      v = t - j;
    if (u + v < 1)
      return web[i][j]
        .clone()
        .multiplyScalar(1 - u - v)
        .addScaledVector(web[i + 1][j], u)
        .addScaledVector(web[i][j + 1], v);
    return web[i + 1][j + 1]
      .clone()
      .multiplyScalar(u + v - 1)
      .addScaledVector(web[i + 1][j], 1 - v)
      .addScaledVector(web[i][j + 1], 1 - u);
  }
  // The new branch follows the tangent of the old one before it turns.
  function twig(origin, angle, scale, level, key, from) {
    const r = (i) => unitAt(seed, key, i);
    const length = scale * (0.78 + 0.39 * r(1));
    const axis = point(sin(angle), cos(angle), 0).multiplyScalar(length);
    const arc = point(cos(angle), -sin(angle), 0).multiplyScalar(
      length * (r(3) - 0.5) * 0.29,
    );
    const lead = from
      .clone()
      .multiplyScalar(length * 0.8)
      .sub(axis)
      .multiplyScalar(0.8);
    const center = (t) =>
      origin
        .clone()
        .addScaledVector(axis, t)
        .addScaledVector(lead, t * (1 - t) ** 2)
        .addScaledVector(arc, sin(t * PI));
    const heading = (t) =>
      center(t + 0.025)
        .sub(center(t - 0.025))
        .normalize();
    const rows = [1, 2, 4][level],
      sides = [3, 4, 5][level];
    const path = [],
      radii = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        w = [0.004, 0.007, 0.013][level];
      path.push(attach(center(t)));
      radii.push(w * (1 - 0.46 * t) * (1 + 0.35 * (1 - t) ** 5));
    }
    limb(path, radii, 5, sides);
    if (!level) return;
    const mid = center(0.5),
      along = heading(0.5);
    twig(
      center(1),
      angle * 0.86 + (r(5) - 0.5) * 0.82,
      scale * 0.83,
      level - 1,
      key * 3,
      heading(0.97),
    );
    twig(
      mid,
      angle * 0.61 + 0.25 + 0.78 * r(6),
      scale * 0.78,
      level - 1,
      key * 3 + 1,
      along,
    );
    if (level > 1 || r(7) > 0.26)
      twig(
        mid,
        angle * 0.61 - 0.25 - 0.78 * r(8),
        scale * 0.74,
        level - 1,
        key * 3 + 2,
        along,
      );
  }
  for (let i = 0; i < 5; i++)
    twig(
      point(0, 0, 0),
      ((i - 2) * 2.88) / 5,
      0.369,
      2,
      i + 10,
      point(0, 1, 0),
    );
}
