import { courtyardBorder } from "./courtyard-border.mjs";
import { cushion, shard, islet } from "../land/islets.mjs";
import { MAT, joinery } from "./joinery.mjs";
import { line } from "../streets/ways.mjs";
import { plate } from "../land/plate.mjs";
import { hashCell } from "../land/landform.mjs";
const { round, abs, PI, cos, sin, hypot, max, min } = Math;
const randomFor = (id) => {
  let i = 0;
  return () => hashCell(id, i++, 8143) / 4294967296;
};
// The garden opens to the closest point of the nearest actual street.
// Its long edge follows the street, including at a bend and at an end.
function approach(x, z, routes) {
  let nearest = Infinity,
    phi = 0;
  for (const p of routes)
    for (let j = 1; j < p.length; j++) {
      const [u, v] = p[j - 1],
        du = p[j][0] - u,
        dv = p[j][1] - v;
      const t = max(
        0,
        min(1, ((x - u) * du + (z - v) * dv) / max(0.0001, du * du + dv * dv)),
      );
      const a = u + t * du - x,
        b = v + t * dv - z,
        d = hypot(a, b);
      if (d < nearest) {
        nearest = d;
        phi = Math.atan2(a, b);
      }
    }
  return phi;
}
export function courtyardSites(courts, paths, plane = plate()) {
  if (!courts?.length) return [];
  const routes = paths.map((way) => line(way, plane));
  return courts.map(({ mark: [, x, z, size, r, id], y }) => {
    const phi = approach(x, z, routes),
      random = randomFor(id),
      sign = random() < 0.5 ? -1 : 1;
    const a = 0.814 * r,
      b = 0.522 * r;
    const stones = [
      [
        -sign * (0.306 + random() * 0.116),
        -0.171 - random() * 0.157,
        0.254,
        0.258 + random() * 0.097,
      ],
      [
        sign * (0.31 + random() * 0.2),
        0.15 + random() * 0.114,
        0.186,
        0.159 + random() * 0.067,
      ],
      [sign * (0.56 + random() * 0.085), -0.455, 0.124, 0.147],
    ].slice(0, r < 1.53 ? 1 : r < 2.64 ? 2 : 3);
    const open = r > 1.78 && (id % 3 === 1 || (id % 3 === 0 && r < 3));
    const meadow = open && r < 3 && random() < 0.64;
    return { x, z, y, r, id, a, b, phi, size, stones, open, meadow };
  });
}
export function courtPacket(courts, paths, prior, shade, plane = plate()) {
  const sites = courtyardSites(courts, paths, plane);
  if (!sites.length) return null;
  const key = JSON.stringify(sites);
  if (prior?.key === key) {
    for (const entry of prior.contacts) shade(...entry);
    return { cached: true, key, sites };
  }
  const g = joinery(537),
    contacts = [];
  for (const site of sites) {
    const { x, y, z, phi, a, b, r, id } = site;
    contacts.push([x, z, a + 0.147, 0.305, b + 0.142, phi]);
    g.at(x, y, z, phi, () =>
      g.isolated(0, () =>
        buildCourt(
          g,
          site,
          randomFor(id ^ 1725),
          Math.min(1, 28 / sites.length),
        ),
      ),
    );
  }
  for (const entry of contacts) shade(...entry);
  return { key, sites, contacts, mesh: g.finish() };
}
function organicBed(g, c, R, detail, channels) {
  const { r, a, b, id } = c,
    phase = id * 0.000965;
  const n = 2 * min(36, 8 + round(r * 8 * detail));
  const contour = (t, k) => {
    const u = cos(t),
      v = -sin(t);
    const p =
      0.911 +
      0.058 * sin(3 * t + phase) +
      0.038 * sin(7 * t + phase * 2.7) +
      0.017 * cos(13 * t + phase);
    const shape = (s) => Math.sign(s) * Math.pow(abs(s), 0.774);
    const x = p * a * k * shape(u),
      z = p * b * k * shape(v),
      fit = min(1, (r * 0.837) / hypot(x, z));
    return [fit * x, fit * z];
  };
  const rim = Array.from({ length: n }, (_, i) => contour((i * 2 * PI) / n, 1));
  const spec = { channels, id: -r, groundUV: true };
  // A low earthen berm straddles the height difference to the meadow.
  // No cutout or billboard. The primer, shadow and colour agree.
  for (let i = 0; i < n; ++i) {
    const j = (i + 1) % n,
      [x, z] = rim[i],
      [u, v] = rim[j];
    g.face([0, 0, 0], [x, 0, z], [u, 0, v], null, MAT.rake, 0xffffff, spec);
    const garden = c.meadow;
    const distance = (t) =>
      0.733 +
      0.124 * sin(2 * t + phase * 1.67) +
      0.071 * cos(3 * t - phase) +
      0.043 * sin(6 * t + phase);
    const slope = (idx) =>
      garden
        ? distance((2 * PI * idx) / n)
        : 0.937 + 0.083 * sin((5 * PI * 2 * idx) / n + phase);
    const mound = [
      [-0.019, 0.871],
      [0.019, 0.952],
      [0.082, 1.014],
      [0.108, 1.068],
      [0.004, 1.13],
      [-0.117, 1.166],
    ];
    const bank = (idx, u, v, k) => {
      const [up, d] = mound[k];
      const t = (idx * 2 * PI) / n;
      const amount = k < 3 ? slope(idx) : 1,
        radius = k === 2 ? 0.44 + 0.563 * amount : d * amount;
      const h =
        k === 0
          ? -0.022
          : k === 5
            ? -0.145
            : up *
                max(
                  0.31,
                  0.67 +
                    0.237 * sin(3 * t + phase) +
                    0.325 * cos(7 * t + phase) +
                    0.087 * sin(17 * t + phase),
                ) +
              0.005 * sin(23 * t + phase);
      return [u * radius, h, v * radius];
    };
    for (let k = 1; k < mound.length; ++k) {
      const color = [0x495428, 0x809241, 0x718528, 0x5d6e29, 0x5d662c][k - 1];
      g.face(
        bank(i, x, z, k - 1),
        bank(i, x, z, k),
        bank(j, u, v, k),
        bank(j, u, v, k - 1),
        MAT.cushion,
        color,
        { id: phase % 1, shade: 0.988 },
      );
    }
    const edge = bank(i, x, z, 1);
    if (garden && detail > 0.33) {
      const colour = R() < 0.41 ? 0x7d8b27 : 0x5e7828;
      const v = 0.074 + 0.073 * R();
      cushion(
        g,
        R,
        edge[0],
        -0.012,
        edge[2],
        v,
        v * 0.8,
        0.032 + 0.062 * R(),
        colour,
        7,
      );
    }
    const d = (0.043 + 0.046 * R()) * min(r, 2.4);
    if (detail > 0.24 && R() < 0.68)
      cushion(
        g,
        R,
        x * 1.061,
        -0.044,
        z * 1.061,
        d,
        d * 0.752,
        0.055 + d * 0.515,
        0x738729,
        7,
      );
    else if (R() < 0.21)
      shard(
        g,
        R,
        x,
        -0.013,
        z,
        d * 0.895,
        d * 0.637,
        d * 0.77,
        0.138,
        0x716b64,
        true,
      );
  }
}

function rakedBed(g, c, R, detail) {
  const { a, b, r, stones } = c;
  // 10 bits along each axis. A single level surface from a measured
  // quad, no extra attributes and no textures per planted garden.
  const values = stones.map(([u, v]) => {
    const pack = (f) => Math.round((1 + f / r) * 511.5);
    return (pack(u * a) + pack(v * b) * 1024 + 0.5) / 1048576;
  });
  const [red, green = 0, blue = 0] = values;
  if (c.open) return organicBed(g, c, R, detail, { r: red, g: green, b: blue });
  g.face([-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], MAT.rake, 0xffffff, {
    channels: { r: red, g: green, b: blue },
    id: r,
    u: -a,
    v: -b,
    width: a * 2,
    height: b * 2,
  });
  const t = min(0.052, r * 0.047);
  for (let dir of [-1, 1]) {
    g.box(0, -0.09, dir * (b - t / 2), 2 * a, 0.192, t, MAT.wood, 0x684d38);
    g.box(
      dir * (a - t / 2),
      -0.09,
      0,
      t,
      0.192,
      2 * (b - t),
      MAT.wood,
      0x684d38,
    );
  }
}
function buildCourt(g, c, R, detail) {
  rakedBed(g, c, R, detail);
  courtyardBorder(g, R, c, detail);
  for (const [i, stone] of c.stones.entries())
    islet(g, randomFor(c.id ^ (739825 * (i + 1))), c, stone, i, detail);
}
