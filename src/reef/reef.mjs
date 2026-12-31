import { stag, shelves, maze, fan } from "./reef-colonies.mjs";
import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
const { sin, cos } = Math;
export function pebble(seed, detail = 1, abrasion = 0) {
  const g = new T.IcosahedronGeometry(0.5, detail),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    let f =
      1 +
      0.09 * sin(x * 9 + seed) * cos(y * 7 + z * 6) +
      0.06 * sin(z * 13 + seed * 3);
    if (abrasion) f = 1 + (f - 1) * (1 - abrasion);
    p.setXYZ(
      i,
      x * f * (1 + (0.18 - 0.1 * abrasion) * y),
      y * f,
      z * f * (0.78 + 0.12 * cos(seed)),
    );
  }
  // continuous normals across the non-indexed triangles
  const a = g.attributes.normal;
  for (let i = 0; i < a.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i);
    v.z *= abrasion ? (0.78 + 0.12 * cos(seed)) ** -2 : 1.35;
    v.normalize();
    a.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

// A stone the river has worked on: the broad flats of the block it broke from,
// their edges worn round, no two axes alike. It fills the same space as
// `pebble`, so whatever rests on one rests on the other.
export function riverStone(seed, detail = 3) {
  let state = seed * 7919 + 17;
  const random = () =>
    (state = (1664525 * state + 1013904223) >>> 0) / 4294967296;
  const flats = Array.from({ length: 9 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 9 + 0.18 * (random() - 0.5),
      a = 2.4 * i + 0.9 * random(),
      r = Math.sqrt(Math.max(0, 1 - y * y));
    return [r * cos(a), y, r * sin(a), 0.74 + 0.22 * random()];
  });
  const solid = new T.IcosahedronGeometry(1, detail);
  solid.deleteAttribute("uv");
  solid.deleteAttribute("normal");
  const g = mergeVertices(solid, 1e-5);
  solid.dispose();
  const p = g.attributes.position,
    minor = 0.78 + 0.12 * cos(seed);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    // A soft maximum of the planes: the exponent is how much edge is left.
    let sum = 1;
    for (const [a, b, c, far] of flats)
      sum += Math.max(0, (a * x + b * y + c * z) / far) ** 14;
    const f =
      (0.5 / sum ** (1 / 14)) *
      1.09 *
      (1 + 0.018 * sin(5 * x + seed) * cos(6 * z - 4 * y));
    p.setXYZ(i, x * f * (1 + 0.12 * y), y * f, z * f * minor);
  }
  g.computeVertexNormals();
  return g;
}

// An indexed surface for the crown. Each vertex stores a point on the skin,
// the type of tissue and a local cue (age of the shoot, rim, or occlusion).
export function reef(kind, seed) {
  const pos = [],
    skin = [],
    index = [];
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  function vertex(p, u, v, id, t) {
    const n = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    skin.push(u, v, id, t);
    return n;
  }
  function ring(previous, current) {
    for (let i = 0; i < current.length; i++) {
      const j = (i + 1) % current.length;
      const a = previous[i] ?? previous[0];
      if (previous.length > 1) index.push(a, previous[j], current[j]);
      index.push(a, current[j], current[i]);
    }
  }
  // Polygon sweep with tapered terminal cup. Keep the profile aligned
  // with the parent through each bend instead of stacking open cylinders.
  const shootNormals = [];
  // A small radial corallite grows from inside the host to a pale lip.
  // Its root is buried. Smooth the cone to read as a blunt cup even
  // when its diameter is just a few pixels in the refracted view.
  function bud(base, tip, radius, sides, id, key, from, to) {
    const axis = tip.clone().sub(base).normalize();
    const edge = Math.abs(axis.x) < 0.78 ? vec(1, 0, 0) : vec(0, 0, 1);
    edge.addScaledVector(axis, -edge.dot(axis)).normalize();
    const up = axis.clone().cross(edge);
    const end = vertex(tip, tip.x, tip.z, id, to);
    shootNormals[end] = axis;
    for (let i = 0; i < sides; i++) {
      const a = key + (2 * Math.PI * i) / sides;
      const normal = edge
        .clone()
        .multiplyScalar(cos(a))
        .addScaledVector(up, sin(a));
      const p = base.clone().addScaledVector(normal, radius);
      const n = vertex(p, p.x, p.z, id, from);
      shootNormals[n] = normal.addScaledVector(axis, 0.34).normalize();
      index.push(n, end + 1 + ((i + 1) % sides), end);
    }
  }
  function limb(
    path,
    radii,
    id,
    sides = 5,
    cap = true,
    from = 0,
    to = 1,
    key = 0,
  ) {
    let edge, prev;
    for (let i = 0; i < path.length; i++) {
      const axis = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(0, i - 1)])
        .normalize();
      edge ??= vec(
        Math.abs(axis.x) < 0.72 ? 1 : 0,
        0,
        Math.abs(axis.x) < 0.72 ? 0 : 1,
      );
      edge.addScaledVector(axis, -axis.dot(edge)).normalize();
      const perpendicular = axis.clone().cross(edge);
      const current = [];
      const u =
        id === 0 && path.length === 4
          ? [0, 0.5, 0.85, 1][i]
          : i / (path.length - 1);
      const t = from + (to - from) * u;
      for (let j = 0; j < sides; j++) {
        const a = (Math.PI * 2 * j) / sides + key * 0.79;
        const r =
          id === 0
            ? radii[i] * (1 + 0.075 * sin(3 * a + 2.1 * i + key))
            : radii[i];
        const p = path[i]
          .clone()
          .addScaledVector(edge, r * cos(a))
          .addScaledVector(perpendicular, r * sin(a));
        current.push(
          vertex(p, p.x + 0.51 * p.z, p.y + 0.13 * p.z, id, cap ? t : 0.6 * t),
        );
        // Smooth a bent tube around its own axis. Averaging the very long
        // faces with the tiny cap triangles creates longitudinal stripes.
        if (id === 0) {
          const shoulder = i === path.length - 1 ? 0.88 : 0.11;
          const normal = p
            .clone()
            .sub(path[i])
            .normalize()
            .addScaledVector(axis, shoulder)
            .normalize();
          shootNormals[current[j]] = normal;
        }
      }
      if (prev) ring(prev, current);
      if (cap && i === path.length - 1) {
        const p = path[i].clone().addScaledVector(axis, 0.61 * radii[i]);
        const end = vertex(p, p.x + 0.51 * p.z, p.y + 0.13 * p.z, id, to);
        if (id === 0) shootNormals[end] = axis;
        for (let j = 0; j < sides; j++)
          index.push(current[j], current[(j + 1) % sides], end);
      }
      prev = current;
    }
  }
  function limestone(base, w, height, d, sides, levels, offset) {
    const c = rand() * 6.28,
      cc = rand() * 6.28;
    let prev = [
      vertex(base.clone().add(vec(0, height, 0)), offset, offset, 4, 1),
    ];
    for (let l = 1; l <= levels; l++) {
      const t = l / levels,
        theta = t * 2.16;
      const next = [];
      for (let k = 0; k < sides; k++) {
        const a = (2 * Math.PI * k) / sides;
        const q = sin(theta);
        const radial =
          sin(a * 3 + cc + theta * 1.72) +
          0.56 * cos(a * 5 + c) +
          0.54 * sin(6 * theta + 4 * a + c);
        const profile = 0.132 * q * radial;
        const x = w * cos(a) * q * (1 + profile);
        const z = d * sin(a) * q * (1 + profile);
        const y =
          height *
          (cos(theta) * (1 + profile * 0.45) +
            q * 0.21 * cos(3 * a + c + 2.6 * theta));
        // An equidistant disk per cap avoids a pole singularity at the summit.
        next.push(
          vertex(
            base.clone().add(vec(x, y, z)),
            offset + theta * w * cos(a),
            offset + theta * d * sin(a),
            4,
            Math.max(0.02, Math.min(1, 0.36 + 0.64 * cos(theta))),
          ),
        );
      }
      ring(prev, next);
      prev = next;
    }
  }
  function close(last, bottom) {
    for (let k = 0; k < last.length; k++)
      index.push(last[k], last[(k + 1) % last.length], bottom);
  }
  if (kind === 0) {
    stag(seed, limb, bud);
  } else if (kind === 1) {
    shelves(seed, vertex, ring, close, limb, bud);
  } else if (kind === 2) {
    // Cast outward from a point inside all three lobes. The longest
    // radius gives one continuous crown, including a continuous skin
    // chart across the shallow saddles where the lobes have coalesced.
    const lobes = [
      [vec(-0.101, 0.075, 0.026), 0.341],
      [vec(0.196, 0.006, -0.12), 0.27],
      [vec(0.085, -0.04, 0.186), 0.218],
    ];
    const phase = rand() * Math.PI * 2;
    let prev;
    for (let l = 0; l <= 13; l++) {
      const next = [],
        theta = (2.54 * l) / 13;
      for (let k = 0; k < (l ? 32 : 1); k++) {
        const a = (Math.PI * k) / 16;
        const dir = vec(sin(theta) * cos(a), cos(theta), sin(theta) * sin(a));
        let reach = 0;
        for (const [c, r] of lobes) {
          const b = dir.dot(c);
          const edge = b + Math.sqrt(b * b + r * r - c.lengthSq());
          const seam = Math.max(0, 1 - Math.abs(edge - reach) / 0.057);
          reach = Math.max(reach, edge) + 0.01425 * seam * seam;
        }
        const offset =
          sin(theta) *
          (0.032 * sin(4 * a + phase) + 0.023 * cos(7 * a + 3 * theta));
        const crest = maze(dir, seed);
        const p = dir.multiplyScalar(
          reach * (1 + offset) + 0.015 * (crest - 0.42),
        );
        p.y += 0.177;
        const uv = theta * 0.371;
        next.push(
          vertex(
            p,
            uv * cos(a),
            uv * sin(a),
            2,
            Math.max(
              0.02,
              Math.min(1, p.y * 1.65 + 0.043) * (0.88 + 0.12 * crest),
            ),
          ),
        );
      }
      if (prev) ring(prev, next);
      prev = next;
    }
    close(prev, vertex(vec(0, -0.092, 0), 0, 0, 2, 0.02));
  } else if (kind === 3) {
    fan(seed, vertex, limb, index);
  } else if (kind === 4) {
    limestone(vec(0, 0, 0), 0.461, 0.463, 0.418, 14, 5, 0);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.399,
        r = 0.071 + 0.08 * rand();
      limestone(
        vec(
          (0.38 + 0.04 * rand()) * cos(a),
          0.044 + 0.098 * rand(),
          0.359 * sin(a),
        ),
        r,
        0.104 + rand() * 0.145,
        r,
        5,
        3,
        i * 0.3,
      );
    }
  } else throw new RangeError("Famiglia di barriera sconosciuta");
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("corallite", new T.Float32BufferAttribute(skin, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  shootNormals.forEach((v, i) => g.attributes.normal.setXYZ(i, v.x, v.y, v.z));
  return g;
}
