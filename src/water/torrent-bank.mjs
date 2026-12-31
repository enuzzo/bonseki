import { plate } from "../land/plate.mjs";
import { meshHeight } from "../render/ground-ray.mjs";
import { hashCell, groundNoise } from "../land/landform.mjs";
import { tuft } from "../plants/undergrowth.mjs";

const { abs, min, max, floor, hypot, sin, cos } = Math;
const granite = [
  0x625e56, 0x897e68, 0x776b5e, 0x908e84, 0x828580, 0x706961, 0x585954,
];
const moss = [0x596a37, 0x4d6128, 0x616338, 0x58683b];
const cushion = [0x637332, 0x52632d, 0x748239, 0x4e5e28, 0x758731];

// Two-pass distance to the flooded vertices. Ignore the submerged support
// ring and the sea. Use the same triangle interpolation as the ground.
export function torrentBank(s, grid, map) {
  const p = plate(s),
    { nx: side, pitch } = p;
  const field = (read) => meshHeight(read, p);
  const stage = field((k) => map[4 * k]);
  const dist = new Float32Array(grid.length).fill(8);
  let flooded = 0;
  for (let k = 0; k < dist.length; k++) {
    const stage = map[4 * k];
    if (stage > 0 && stage + s.level > grid[k] + 0.001) {
      dist[k] = 0;
      flooded++;
    }
  }
  if (!flooded) return null;
  for (const dir of [1, -1]) {
    const stride = dir * side;
    for (let j = 0; j < dist.length; j++) {
      const i = dir > 0 ? j : dist.length - 1 - j,
        u = j % side;
      if (u) dist[i] = min(dist[i], dist[i - dir] + pitch);
      if (j < side) continue;
      const prev = i - stride;
      dist[i] = min(dist[i], dist[prev] + pitch);
      if (u) dist[i] = min(dist[i], dist[prev - dir] + pitch * Math.SQRT2);
      if (u < side - 1)
        dist[i] = min(dist[i], dist[prev + dir] + pitch * Math.SQRT2);
    }
  }
  const away = field((i) => dist[i]);
  const speed = field((i) => hypot(map[i * 4 + 1], map[i * 4 + 2]));
  const vx = field((i) => map[i * 4 + 1]);
  const vz = field((i) => map[i * 4 + 2]);
  // Cover the full cell diagonal at an oblique shoreline.
  const wet = (x, z, r = 0) => away(x, z) < pitch * Math.SQRT2 + r;
  // Limit cost on long networks. Location-keyed sequences keep the groups
  // on the same stones regardless of traversal order.
  function scatter(at, bare, add) {
    const density = s.bed === 5 ? 0 : (s.density ?? 61) * 0.01;
    const grow = (s.growth ?? 74) * 0.01;
    const stone = (s.rockiness ?? 64) * 0.01;
    const budget = min(1, 1850 / flooded);
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] > 2.5) continue;
      const key = hashCell(i, 830, s.seed);
      const r = (j) => hashCell(j, key, 659) / 4294967296;
      if (r(0) > budget) continue;
      const x = p.x((i % side) + r(1) - 0.5),
        z = p.z(floor(i / side) + r(2) - 0.5);
      if (p.margin(x, z) < 0.5) continue;
      const d = away(x, z),
        y = at(x, z),
        cover = s.level + stage(x, z) - y;
      const patch = groundNoise(x * 0.88, z * 0.62, s.seed + 532);
      const gx = at(x - 0.16, z) - at(x + 0.16, z),
        gz = at(x, z - 0.16) - at(x, z + 0.16);
      const grade = hypot(gx, gz) / 0.32;
      const flow = speed(x, z);
      const wall = grade > 1.17;
      const edge = Math.atan2(gx, gz);
      const damp = cover > -0.16;
      // Break the eroded wall at its measured toe and crest. A common
      // dip unites two or three irregular ledges into a single outcrop.
      // Keep loose gravel off these faces, especially under a falling sheet.
      if (wall || (d < 1.38 && grade > 0.65 && !damp)) {
        if (
          flow > 0.51 ||
          cover > 0.08 ||
          r(80) > stone * (wall ? 0.91 : 0.48) ||
          p.margin(x, z) < 1.2
        )
          continue;
        const nx = sin(edge),
          nz = cos(edge);
        // Measure the faster water downhill before extending the slabs
        // over it. Narrow the lip of an overfall rather than hiding it.
        const inlet = speed(x + 0.37 * nx, z + 0.37 * nz);
        const length = 0.32 + 0.27 * r(81);
        const high = at(x - nx * length, z - nz * length);
        const low = at(x + nx * length, z + nz * length);
        const base = min(y - 0.21, max(y - 3.1, low - 0.14));
        const top = max(y + 0.21, min(y + 2.6, high + 0.08));
        const count = min(4, 1 + floor((top - base) * (0.51 + 0.56 * r(82))));
        const dip = 0.36 * sin(x * 0.93 + z * 0.44) + 0.18 * patch;
        const ledge = (0.51 + 0.89 * r(83) ** 1.2) * (1 - 0.18 * min(1, inlet));
        const crown = 0.41 + 0.31 * r(84);
        const thick = (top - base) / count;
        for (let l = 0; l < count; l++) {
          const a = (l + 0.5) / count;
          // Recess upper courses into the slope and stagger joints.
          const side = (r(89 + l) - 0.5) * 0.42;
          const shift = (0.52 - a) * length * 1.11;
          const u = x + nz * side + nx * shift;
          const v = z - nx * side + nz * shift;
          const w = ledge * (0.73 + 0.56 * r(93 + l));
          const depth = w * (crown + 0.16 * r(98 + l));
          const cy =
            base + a * (top - base) + thick * 0.25 * (r(184 + l) - 0.5);
          const h = thick * (1.09 + 0.36 * r(103 + l));
          // Under a ledge the current can graze the foot of the
          // wall. Exclude stones in the stream but keep a support
          // on the dry side when the flow is parallel to its face.
          const brace =
            l === 0 &&
            count > 1 &&
            away(u, v) > 0.16 &&
            cy - s.level - stage(u, v) > 0.33 * h &&
            Math.abs(nx * vx(u, v) + nz * vz(u, v)) < 0.5 * speed(u, v);
          if (
            (!brace && speed(u, v) > 0.59) ||
            (cy > at(u, v) + h * 0.37 &&
              cy > at(u - 0.25 * nx, v - 0.25 * nz) + h * 0.37)
          )
            continue;
          const mossy = grow > 0 && r(108 + l) < grow * (0.79 + 0.58 * patch);
          const palette = mossy ? moss : granite;
          const az = edge + 0.61 * (r(114 + l) - 0.5);
          const placed = add(
            15 + ((key + l) % 5),
            palette[(key + l) % palette.length],
            u,
            cy,
            v,
            w,
            h,
            depth,
            az,
            dip,
            "rock",
          );
          if (!placed) continue;
          // Root a small clump just inside the exposed lip of a ledge.
          if (r(120 + l) < grow * (1.53 + 0.66 * patch)) {
            const x0 = u + nx * depth * 0.29,
              z0 = v + nz * depth * 0.29;
            const y0 = cy + h * 0.34;
            if (y0 <= max(s.level + stage(x0, z0), at(x0, z0))) continue;
            // Overlapping cushions on the exposed upper joint. Limit
            // their thickness independently of the height of the slab.
            for (let c = 0; c < 2; c++) {
              const reach = (c ? 0.16 : -0.12) * w;
              const front = (c ? 0.22 : 0.12) * depth;
              const height = min(0.21, h * (0.21 + 0.09 * r(170 + l + c)));
              const slide = reach * cos(dip) - h * 0.36 * sin(dip);
              add(
                3 + ((key + l + c) % 3),
                cushion[(key + l + c) % cushion.length],
                u + cos(az) * slide + sin(az) * front,
                cy + h * 0.36 * cos(dip) + reach * sin(dip),
                v - sin(az) * slide + cos(az) * front,
                w * (c ? 0.43 : 0.61),
                height,
                depth * (c ? 0.53 : 0.84),
                az,
                dip,
                "moss",
              );
            }
            if (!bare(x0, z0))
              tuft(
                l % 2 ? 11 : 13,
                x0,
                y0,
                z0,
                key + l,
                0.39 + 0.37 * r(126 + l),
                add,
              );
          }
        }
        continue;
      }
      // Half-buried blocks project out of the shallows in small groups.
      // The fast core stays open and deep pools keep their gravel bed.
      if (
        cover > -0.16 &&
        cover < 0.53 &&
        flow < 1.48 &&
        y > s.level &&
        r(130) < stone * (0.25 + 0.17 * patch)
      ) {
        const w = 0.42 + 0.42 * r(131);
        const az = edge + 0.52 * (r(132) - 0.5);
        for (let l = 0; l < 3; l++) {
          const a = az + (l === 1 ? 1.2 : -1.9);
          const shift = l ? w * 0.47 : 0;
          const u = x + shift * sin(a),
            v = z + shift * cos(a);
          const h = at(u, v);
          if (speed(u, v) > 1.48 || abs(h - y) > 0.38) continue;
          const size = l ? w * (0.33 + 0.36 * r(133 + l)) : w;
          // A shallow-water stone must rest on both sides of the
          // rim. Do not perch it on a ledge overhanging a free fall.
          if (
            at(u + sin(edge) * size * 0.44, v + cos(edge) * size * 0.44) <
            h - size * 0.48
          )
            continue;
          add(
            15 + ((key + l) % 5),
            granite[(key + l) % granite.length],
            u,
            h + 0.04 * size,
            v,
            size,
            size * (0.7 + 0.39 * r(138 + l)),
            size * 0.82,
            az + 0.29 * l,
            0.25 * (r(143 + l) - 0.5),
            "rock",
          );
        }
        continue;
      }
      // Retain narrow fans of fern and sedge on ledges above the wash.
      if (
        d > 0.48 &&
        cover < -0.03 &&
        grade < 1.23 &&
        r(4) < grow * (1.41 + 1.03 * patch) &&
        !bare(x, z)
      ) {
        const form = d < 1.03 ? 9 : patch > 0.18 ? 11 : 13;
        tuft(form, x, y, z, key, 0.33 + 0.5 * r(6), add);
        if (r(151) < 0.58) {
          const u = x + 0.19 * cos(edge),
            v = z - 0.19 * sin(edge);
          if (!bare(u, v) && at(u, v) > s.level + stage(u, v) + 0.01)
            tuft(
              r(152) < 0.11 ? 1 : 14,
              u,
              at(u, v),
              v,
              key + 1,
              0.28 + 0.36 * r(153),
              add,
            );
        }
      }
      if (r(5) > density * (1.05 - 0.22 * d + 0.55 * patch)) continue;
      const rock = d > 0.5;
      const span = rock ? min(0.93, 0.12 + 0.66 * d) : 0.32;
      const w = 0.08 + span * r(7) ** 1.5;
      const colors =
        cover < -0.03 &&
        d > 0.45 &&
        grow > 0 &&
        r(8) < grow * (0.59 + 0.54 * patch)
          ? moss
          : granite;
      const angle = edge + 0.71 * (r(10) - 0.5);
      const h = w * (rock ? 0.47 + 0.51 * r(11) : 0.31 + 0.24 * r(11));
      add(
        rock && w > 0.33 ? 15 + (key % 5) : 20,
        colors[key % colors.length],
        x,
        y - 0.08 * h,
        z,
        w,
        h,
        w * (0.48 + 0.38 * r(12)),
        angle,
        (r(13) - 0.5) * 0.48,
        "rock",
      );
      if (grade > 0.97) continue;
      const count = (damp ? 6 : 2) + floor(3 * r(14));
      for (let j = 0; j < count; j++) {
        const a = angle + 2.4 * j,
          radius = 0.13 + 0.33 * r(17 + j);
        const u = x + radius * cos(a),
          v = z + radius * sin(a);
        if (abs(at(u, v) - y) > radius * 1.08) continue;
        const size = 0.034 + 0.127 * r(32 + j) ** 2;
        add(
          20,
          granite[floor(r(45 + j) * granite.length)],
          u,
          at(u, v) - size * 0.044,
          v,
          size,
          size * (0.39 + 0.29 * r(57 + j)),
          size * 0.74,
          a,
          0.41 * (r(70 + j) - 0.5),
          "rock",
        );
      }
    }
  }
  // Byte mask on the ground mesh only. The dry strip of weathered
  // rock is part of the cut and stays put as the water recedes.
  const exposure = Uint8Array.from(dist, (d) =>
    Math.round(255 * max(0, 1 - d / 2.5)),
  );
  return { away, wet, scatter, exposure };
}
