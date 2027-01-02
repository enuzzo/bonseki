// A wet tropical forest on steep ground: trees in storeys, big leaves and ferns under
// them, and a carpet of creeper over whatever is too steep for a trunk. Runs in the
// population worker. The wood is a set of real trees (props/jungle), the leaves are
// domes of photographed branches drawn by scrub.js, set where the real crowns had theirs.
import { plate } from "../land/plate.mjs";
import { cavesOf, inCave } from "../land/cave.mjs";
import { rockOf } from "../land/lithology.mjs";
import { hashCell, groundNoise } from "../land/landform.mjs";
import { crowns } from "./jungle-crowns.mjs";
const { PI, cos, floor, hypot, max, min, sin } = Math;

// Layers of the sheet: creeper, heliconia, tree fern, glossy crown, cecropia,
// albizia, lianas, bird's-nest fern. How wide and tall one dome of each grows.
const size = [
  [0.95, 0.62],
  [0.8, 1.25],
  [1.05, 1],
  [1.2, 1],
  [1.25, 1.05],
  [1.35, 0.85],
  [0.6, 1],
  [0.7, 0.75],
];
const woods = Object.keys(crowns);
// Layers of the sheet of crowns: small glossy, drooping with red young leaves,
// feathery, cecropia, overgrown, narrow, in flower.
const broad = [
  [2, 5],
  [0, 6],
  [1, 4],
  [4, 3],
];

// `glades`: circles [x, z, radius] where no tree stands, such as a camp or a fall.
export function growJungle(s, height, barren, blocked, foot) {
  const amount = (s.growth ?? 74) / 100;
  if (!rockOf(s)?.jungle || !amount) return null;
  const p = plate(s),
    leaves = [],
    canopy = [],
    mats = [],
    trunks = [];
  // In front of a mouth there is only air: what hangs there comes from the brow.
  const before = (x, z) =>
    (cavesOf(s) ?? []).some((c) => {
      const [a, b] = c.local(x, z);
      return a > -2.5 && a < c.depth && Math.abs(b) < c.half(max(0, a)) + 0.4;
    });
  const open = (x, z, r = 0) =>
    (s.glades ?? []).some(([a, b, c]) => hypot(x - a, z - b) < c + r);
  const fall = (x, z, d) => [
    (height(x + d, z) - height(x - d, z)) / (2 * d),
    (height(x, z + d) - height(x, z - d)) / (2 * d),
  ];
  const dome = (kind, x, y, z, turn, scale, ex, ez, tone) =>
    leaves.push(
      x,
      y,
      z,
      turn,
      size[kind][0] * scale,
      size[kind][1] * scale,
      ex,
      ez,
      kind + 0.999 * tone,
    );

  // Trees: the ones that come first take the room.
  const standing = [];
  for (let i = 0; i < 1500 * p.share; i++) {
    const id = hashCell(i, 23, s.seed + 311);
    const rand = (k) => hashCell(id, k, 433) / 4294967296;
    const x = (rand(1) - 0.5) * (p.width - 2.4),
      z = (rand(2) - 0.5) * (p.length - 2.4),
      y = height(x, z),
      rise = y - s.level;
    if (rise < 2.1 + rand(3) || rand(4) > 0.25 + amount) continue;
    const [ex, ez] = fall(x, z, 0.9),
      steep = hypot(ex, ez);
    if (steep > 2.3 || barren(x, z) || blocked(x, z, 0.8) || open(x, z, 0.8))
      continue;
    // Those of the ridge stand over the others, those of a slope lean out of it.
    const big = 0.62 + 0.62 * rand(5) ** 1.5 - 0.12 * min(1, steep / 2),
      wide = 1.9 * big;
    if (standing.some((t) => hypot(t[0] - x, t[1] - z) < 0.66 * (t[2] + wide)))
      continue;
    standing.push([x, z, wide]);
    const wood = woods[floor(rand(6) * woods.length)],
      turn = 2 * PI * rand(7),
      c = cos(turn),
      n = sin(turn),
      lean = 0.22 * min(1, steep);
    const lx = -lean * (ex / (steep || 1)) + 0.1 * (rand(8) - 0.5),
      lz = -lean * (ez / (steep || 1)) + 0.1 * (rand(9) - 0.5);
    trunks.push([wood, x, y - 0.25 * big, z, turn, big, lx, lz, rand(10)]);
    foot(x, z, 0.7 * big, 0.8);
    const kin =
        groundNoise(0.09 * x, 0.09 * z, s.seed + 77) + 0.5 * (rand(11) - 0.5),
      // Two kinds share each part of the forest; now and then a stranger.
      pair = broad[max(0, min(3, floor(2 + 5 * kin)))],
      kind = rand(14) < 0.12 ? floor(7 * rand(15)) : pair[+(rand(16) < 0.4)],
      tone = rand(12);
    const balls = crowns[wood],
      top = balls.reduce((m, b) => max(m, b[1]), 0);
    balls.forEach(([bx, by, bz, r], k) => {
      const u = (bx * c + bz * n) * big,
        v = (-bx * n + bz * c) * big,
        h = by * big,
        out = hypot(u, v) || 1,
        q = (k2) => hashCell(id, 40 + 3 * k + k2, 433) / 4294967296;
      const wideness = (0.62 + 1.25 * r) * big * (0.9 + 0.3 * q(0));
      // The rim of an umbrella looks outwards, its top straight up.
      const away =
        min(0.8, (0.22 * out) / big) * (1.15 - by / top) * 2.2 + 0.08;
      canopy.push(
        x + u + lx * h,
        y + h - 0.1 * wideness,
        z + v + lz * h,
        2 * PI * q(1),
        1.28 * wideness,
        0.92 * wideness,
        (away * u) / out,
        (away * v) / out,
        kind + 0.999 * min(1, max(0, 0.72 * tone + 0.28 * q(2))),
      );
    });
  }

  // Curtains: what comes over an edge hangs straight down, in columns of its own length.
  const strands = [];
  const hang = (id, x, y, z, nx, nz, drop) => {
    const q = (n) => hashCell(id, n, 719) / 4294967296,
      own = floor(4 * q(0));
    for (let d = 0, k = 1; d < drop; k += 6) {
      const last = d > 0.6 * drop,
        tall = min(1.1, max(0.34, 0.6 + 0.5 * q(k))) * (last ? 0.8 : 1),
        out = 0.05 + 0.1 * q(k + 1) + 0.02 * d;
      strands.push(
        x + nx * out,
        y - d,
        z + nz * out,
        Math.atan2(nx, nz) + 1.1 * (q(k + 2) - 0.5),
        (0.34 + 0.2 * q(k + 3)) * (last ? 0.75 : 1),
        tall,
        0,
        0,
        (last && q(k + 4) < 0.5 ? 4 + floor(2 * q(k + 5)) : own) +
          0.05 +
          0.9 * q(k + 5),
      );
      d += tall * (0.42 + 0.2 * q(k + 1));
    }
  };
  for (const c of cavesOf(s) ?? [])
    // Over the brow of a cave, long at the sides and short in the middle.
    for (let i = 0; i < 9 * c.width; i++) {
      const id = hashCell(i, 5, s.seed + 61),
        q = (n) => hashCell(id, n, 83) / 4294967296,
        b = (q(1) - 0.5) * 2 * (c.half(0) + 0.5),
        group = groundNoise(0.55 * b, 3.1, s.seed + 9),
        side = Math.abs(b) / c.half(0);
      if (q(2) > 0.55 + 1.1 * group) continue;
      const [x, z] = c.world(-0.35 - 0.5 * q(3), b),
        top =
          max(
            1.5,
            c.vault(0.01, max(-0.97, min(0.97, b / c.half(0))) * c.half(0)),
          ) +
          0.5 +
          0.9 * q(4);
      hang(
        id,
        x,
        top,
        z,
        -c.ux,
        -c.uz,
        max(0.5, (0.5 + 2.6 * q(5) ** 2) * (0.5 + side) * (1 + group)),
      );
    }
  for (let i = 0; i < 5200 * p.share; i++) {
    const id = hashCell(i, 41, s.seed + 503),
      q = (n) => hashCell(id, n, 97) / 4294967296,
      x = (q(1) - 0.5) * (p.width - 2),
      z = (q(2) - 0.5) * (p.length - 2),
      y = height(x, z);
    if (
      y < s.level + 3 ||
      groundNoise(0.3 * x, 0.3 * z, s.seed + 7) < -0.05 ||
      inCave(s, x, z)
    )
      continue;
    const [ex, ez] = fall(x, z, 0.3),
      steep = hypot(ex, ez);
    if (steep < 1.2) continue;
    const nx = -ex / steep,
      nz = -ez / steep,
      foot = height(x + 0.7 * nx, z + 0.7 * nz);
    if (y - foot < 2.2) continue;
    for (let k = 0; k < 4; k++) {
      const w = (k - 1.5) * 0.24 + 0.2 * (q(4 + k) - 0.5);
      hang(
        hashCell(id, k, 3),
        x + 0.12 * nx + w * nz,
        y + 0.1,
        z + 0.12 * nz - w * nx,
        nx,
        nz,
        min(3.6, 0.75 * (y - foot)) * (0.35 + 0.65 * q(8 + k)),
      );
    }
  }

  // What covers the ground between them.
  const cell = 0.66,
    nx = floor(p.width / cell),
    nz = floor(p.length / cell);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const id = hashCell(i, j, s.seed + 907);
      const rand = (k) => hashCell(id, k, 271) / 4294967296;
      const x = (i + rand(1)) * cell - p.hx,
        z = (j + rand(2)) * cell - p.hz,
        y = height(x, z),
        rise = y - s.level;
      if (p.margin(x, z) < 0.3) continue;
      const near = groundNoise(0.37 * x, 0.37 * z, s.seed + 57),
        wide = groundNoise(0.12 * x, 0.12 * z, s.seed + 31);
      if (rise < 1.75 + 1.1 * rand(3) - 0.5 * near) continue;
      const [ex, ez] = fall(x, z, 0.4),
        steep = hypot(ex, ez),
        rocky = barren(x, z);
      // Over the mouth of a cave the ground is not there.
      const den = inCave(s, x, z);
      if (den && y < den.vault + 0.25) continue;
      if (blocked(x, z, 0.5) || (rise < 4 && open(x, z))) continue;
      // Creeper lies on any slope, tips downhill, as thick on a wall as on flat
      // ground; only bare rock is left to itself.
      const hung = groundNoise(0.5 * x, 0.5 * (z + y), s.seed + 19),
        many = min(7, 1.5 * hypot(1, steep)) * (rocky ? 0.75 : 1);
      for (let k = 0; k < many; k++) {
        const q = (n) => rand(30 + 8 * k + n);
        if (
          q(7) > (rocky ? 1.5 * hung - 0.05 + 0.5 * wide : 0.55 + 0.5 * amount)
        )
          continue;
        // Large sheets with small sprays over them: never one size of leaf.
        const u = x + (k && cell * (q(1) - 0.5)),
          v = z + (k && cell * (q(2) - 0.5)),
          w = k ? height(u, v) : y,
          small = k % 2,
          broad =
            (small ? 0.45 + 0.35 * q(0) : 0.75 + 0.5 * q(0)) *
            (rocky ? 0.72 : 1);
        if (w < s.level + 1.4 || (k && den)) continue;
        // A sheer face has no room for cushions: it hangs there.
        if (steep > 2.3 && !rocky) {
          if (q(8) < 0.5 || w < s.level + 2.2 || before(u, v)) continue;
          const drop = (0.7 + 1.9 * q(4)) * min(1, (w - s.level) / 5);
          hang(hashCell(id, k, 9), u, w, v, -ex / steep, -ez / steep, drop);
          continue;
        }
        const cling = 1 / (1 + 0.5 * max(0, steep - 1.4));
        mats.push(
          u,
          w + 0.02 + 0.06 * small,
          v,
          Math.atan2(-ex, -ez) + 1.5 * (q(3) - 0.5),
          broad,
          broad * (0.8 + 0.9 * q(4)) * cling,
          -max(-5, min(5, ex)),
          -max(-5, min(5, ez)),
          (q(5) < 0.86 ? 0 : 6) + 0.999 * q(6),
        );
      }
      let kind = 1,
        scale = 0.66 + 0.6 * rand(5);
      if (rocky) {
        // On bare rock only what hangs, and what lives in a crack.
        if (rand(4) > (0.03 + 0.16 * max(0, near + wide)) * amount) continue;
        kind = rand(6) < 0.6 ? 7 : 2;
        scale *= 0.6;
      } else if (steep < 1.5 && rand(4) < 0.34 + 0.4 * wide) {
        kind = near > 0.12 ? 1 : near > -0.2 ? 2 : 7;
        scale *= 0.85;
      } else continue;
      const turn = 2 * PI * rand(11),
        tilt = 0.32,
        bend = (v) => -min(1.6, max(-1.6, tilt * v));
      dome(
        kind,
        x,
        y - 0.08 * scale,
        z,
        turn,
        scale * (0.85 + 0.3 * rand(10)),
        bend(ex) + 0.1 * cos(turn),
        bend(ez) + 0.1 * sin(turn),
        rand(13),
      );
      foot(x, z, 0.3 * scale, 0.6);
    }
  return {
    leaves: new Float32Array(leaves),
    canopy: new Float32Array(canopy),
    mats: new Float32Array(mats),
    strands: new Float32Array(strands),
    trunks,
  };
}
