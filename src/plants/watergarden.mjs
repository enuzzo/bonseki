import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { BufferGeometry, Float32BufferAttribute, Color } from "three";
import { hashCell } from "../land/landform.mjs";
import { treeStart, treeForms } from "./arboretum.mjs";
const { abs, cos, sin, PI, min, max, hypot, sqrt, floor } = Math;
const whole = 2 * PI;
export const padID = treeStart + treeForms;
export const blossomID = padID + 1;
const random = (key, i) => hashCell(key, i, 5371) / 4294967296;
export const canFloat = (x, z, depth, p = plate()) =>
  depth > 0.19 && depth < 3 && p.margin(x, z) > 0.4;

// One small rhizome produces pads at different radii. Individual petioles
// can move a little at the waterline. The renderer follows the water mesh.
export function patch(mark, at, level, add, skip = () => false) {
  const [, x, z, scale, r, key] = mark;
  const n = (i) => random(key, i);
  const count = min(52, max(4, Math.ceil((r * r * 14) / scale) + 3));
  const taken = [];
  const age = n(180);
  let blossoms = 0;
  for (let j = 0; j < count * 2 && taken.length < count; j++) {
    const h = j ? Math.sqrt((n(j * 7) + j) / (2 * count)) : 0;
    const a = 2.39996323 * j + 0.7 * n(j * 7 + 1) + n(244) * whole;
    const u = x + r * h * cos(a),
      v = z + r * h * sin(a);
    const depth = level - at(u, v);
    if (!canFloat(u, v, depth, plateOf(at)) || skip(u, v)) continue;
    const open = blossoms < 3 && (j === 0 || n(7 * j + 2) < 0.047);
    const d =
      scale *
      (open
        ? 0.073 + 0.028 * n(j + 657)
        : (0.082 + 0.083 * n(7 * j + 3)) * (1 - 0.21 * h));
    if (
      taken.some(
        (p) => (p[0] - u) ** 2 + (p[1] - v) ** 2 < (p[2] + d) ** 2 * 0.81,
      )
    )
      continue;
    taken.push([u, v, d]);
    const az = a + PI + (n(j * 7 + 4) - 0.5) * 2;
    let hue;
    if (open) {
      hue = age < 0.67 ? 0xfffdf1 : age < 0.94 ? 0xffc7cf : 0xff7482;
      blossoms++;
    } else
      hue = [
        0x809355, 0x567a48, 0x798943, 0x85924d, 0x416846, 0x63833c, 0x6c7247,
        0x645435, 0x657d33, 0x6d9155, 0x406439, 0x698246,
      ][floor(n(j * 7 + 5) * 12)];
    // Tether neighbouring leaves to the same rhizome. Limit reach
    // in thin water so a stroke on a bank cannot pull a stalk ashore.
    const reach = min(0.93, (depth * 0.69) / (0.001 + h * r));
    const rx = u + reach * (x - u),
      rz = v + reach * (z - v);
    const fromBed = at(rx, rz) < level - 0.15;
    add(
      open ? blossomID : padID,
      hue,
      u,
      level + 0.012,
      v,
      d,
      d,
      d,
      az,
      0,
      fromBed ? rx : u,
      fromBed ? rz : v,
    );
  }
}

// A patch is optional. Wild colonies are ranked by seed and limited to
// shallow freshwater. An explicit stroke takes priority over spontaneous
// growth, and remains in the project when the pond is drained.
export function floatingSites(s, at, shadow = () => 0, garden) {
  const p = plate(s),
    row = 2 * Math.ceil(p.width) + 1;
  const leaves = [],
    flowers = [],
    cells = new Map();
  const key = (x, z) => floor((x + p.hx) * 2) + row * floor((z + p.hz) * 2);
  const shaded = (u, v) => shadow(u, v) > 140;
  const occupied = (x, z, d) => {
    const i = key(x, z);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const group = cells.get(i + dx + row * dz);
        if (group)
          for (const other of group) {
            if (
              (x - other[0]) ** 2 + (z - other[1]) ** 2 <
              (other[2] + d) ** 2 * 0.72
            )
              return true;
          }
      }
    const a = cells.get(i) || [];
    a.push([x, z, d]);
    cells.set(i, a);
    return false;
  };
  const color = new Color();
  function store(i, c, x, y, z, w, h, d, az, tilt, rx, rz) {
    const array = i === blossomID ? flowers : leaves;
    const maxCount = i === blossomID ? 100 : 1024;
    if (array.length >= maxCount * 11 || occupied(x, z, w)) return;
    color.set(c);
    array.push(
      x,
      z,
      w,
      az,
      color.r,
      color.g,
      color.b,
      at(x, z),
      rx,
      rz,
      at(rx, rz),
    );
  }
  if (s.type === 3 || s.type === 4) {
    garden.drawWater?.(store);
    const population = s.lilies ?? 0;
    for (
      let i = 0;
      i < 440 * p.share && population > 0 && leaves.length < 11 * 1024;
      i++
    ) {
      const n = (j) => random(s.seed + 1934 * i, j);
      if (n(9) * 100 >= population) continue;
      const x = n(1) * (p.width - 3) - (p.hx - 1.5),
        z = n(2) * (p.length - 3) - (p.hz - 1.5);
      const d = s.level - at(x, z);
      if (d < 0.35 || d > 1.92 || garden.bare(x, z) || shaded(x, z)) continue;
      if (s.type === 4 && (abs(x) < 3 || n(4) > 0.31)) continue;
      const radius = 0.56 + 0.96 * n(3);
      patch(
        [9, x, z, 0.81 + 0.32 * n(4), radius, hashCell(i, 93, s.seed)],
        at,
        s.level,
        store,
        (x, z) => garden.bare(x, z) || shaded(x, z),
      );
    }
  }
  return { pads: new Float32Array(leaves), flowers: new Float32Array(flowers) };
}

function surface() {
  const p = [],
    t = [],
    c = [],
    a = [];
  return {
    point(x, y, z, r, g, b, closed = [x, y, z]) {
      p.push(x, y, z);
      t.push(...closed);
      c.push(r, g, b);
      return p.length / 3 - 1;
    },
    face(j, k, l) {
      a.push(j, k, l);
    },
    finish() {
      const geo = new BufferGeometry();
      geo.setAttribute("position", new Float32BufferAttribute(p, 3));
      geo.setAttribute("closing", new Float32BufferAttribute(t, 3));
      geo.setAttribute("color", new Float32BufferAttribute(c, 3));
      geo.setIndex(a);
      geo.computeVertexNormals();
      return geo;
    },
  };
}
export function lilyLeaf() {
  const g = surface(),
    n = 32;
  g.point(0, 0.026, 0, 1.33, 1.31, 0.84);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      theta = 0.088 + (whole - 0.176) * t;
    const edge =
      (0.92 + 0.08 * cos(theta)) *
      (1 + 0.024 * sin(7 * theta) + 0.017 * cos(11 * theta));
    const lobe = 1 - 0.195 * Math.exp(-min(t, 1 - t) * 23);
    for (let j = 0; j < 3; j++) {
      const scale = [0.53, 0.967, 1][j],
        a = theta + 0.026 * sin(theta) * j;
      const rad = lobe * scale * edge;
      const curl =
        (0.078 + 0.039 * sin(4 * theta) + 0.042 * cos(7 * theta)) * scale ** 4;
      const v =
        j === 2 ? 0.45 : 0.92 - 0.084 * cos(3 * theta) - 0.042 * cos(9 * theta);
      const k = g.point(
        cos(a) * rad,
        curl,
        sin(a) * rad * 1.04,
        v + (j === 2 ? 0.37 : 0),
        v,
        0.84 * v,
      );
      if (i > 0) {
        if (!j) g.face(0, k, k - 3);
        else {
          g.face(k - 1, k, k - 3);
          g.face(k - 1, k - 3, k - 4);
        }
      }
    }
  }
  return g.finish();
}
export function waterFlower() {
  const g = surface();
  // Concentric whorls of pointed petals, cup to star. Each vertex has a
  // bud position too. The sepal sheath stays green when the corolla shuts.
  for (let l = 0; l < 4; l++) {
    const n = [5, 9, 8, 7][l];
    for (let j = 0; j < n; j++) {
      const a = (whole * j) / n + l * 2.39,
        tip = 0.92 + 0.13 * sin(8 * a);
      const width = [0.31, 0.275, 0.242, 0.196][l];
      const length = [0.84, 1, 0.79, 0.58][l] * tip;
      const color =
        l === 0
          ? [0.095, 0.21, 0.038]
          : l === 3
            ? [1, 0.93, 0.687]
            : [1, 0.983, 0.95];
      for (let i = 0; i <= 4; i++) {
        const t = i / 4,
          p = t * PI;
        for (let side = -1; side <= 1; side++) {
          const w =
            width * (0.026 + 0.975 * Math.pow(Math.sin(p), 0.79)) * side;
          const r = 0.075 + length * t;
          const loft =
            0.043 + t * (0.21 + l * 0.194) + t * t * 0.075 + 0.31 * abs(w);
          const q = 0.112 + 0.18 * sin(p) + t * (0.089 - 0.054 * l);
          const k = g.point(
            cos(a) * r - sin(a) * w,
            loft,
            sin(a) * r + cos(a) * w,
            color[0] * (0.89 + 0.15 * t),
            color[1] * (0.77 + 0.22 * t),
            color[2] * (0.36 + 0.65 * t),
            [
              cos(a) * q - sin(a) * w * 0.67,
              0.03 + t * (1.12 - 0.06 * l),
              sin(a) * q + cos(a) * w * 0.67,
            ],
          );
          if (i && side > -1) {
            g.face(k, k - 3, k - 1);
            g.face(k - 1, k - 3, k - 4);
          }
        }
      }
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996,
      r = 0.24 * sqrt((i + 0.5) / 26);
    const x = r * cos(a),
      z = r * sin(a),
      h = 0.44 + 0.16 * sin(a * 4);
    const k = g.point(x * 0.58, 0.078, z * 0.58, 0.96, 0.28, 0.009);
    const u = g.point(x - 0.031, h, z - 0.021, 1.2, 0.71, 0.043);
    const v = g.point(x + 0.031, h, z + 0.021, 1.42, 0.84, 0.034);
    const w = g.point(x + 0.014, h + 0.038, z - 0.034, 1.32, 0.93, 0.046);
    g.face(k, u, v);
    g.face(k, v, w);
    g.face(u, v, w);
  }
  return g.finish();
}
