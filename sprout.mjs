import * as T from "three";
import { pineNeedles } from "./pine-needles.mjs";
import { formsPerSpecies } from "./arboretum.mjs";
const { sin, cos, PI, floor } = Math;
const tau = 2 * PI,
  golden = PI * (3 - Math.sqrt(5));
const axial = new T.Vector3(0, 0, 1);
const radial = (a, r = 1, h = 0) => new T.Vector3(r * cos(a), r * sin(a), h);
const zero = new T.Vector3();

// A terminal template is about a half metre long at a 5 m tree scale.
// Each point has a fractional position along the curved woody axis and
// a 3D offset in the local transported frame. No camera-facing geometry.
export function twigShape(kind, level, summer = false) {
  if (level > 3 && (kind !== 4 || summer)) level = 3;
  const pos = [],
    normal = [],
    color = [],
    bud = [],
    uv = [],
    order = [],
    indices = [];
  const cherry = kind === 4 && !summer,
    fir = kind === 1;
  let seed = kind * 62341 + 3,
    rank = -1;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  function vertex(point, direction, t, cell, u, v, lum, wood = false) {
    const id = pos.length / 3,
      edge = 0.032;
    pos.push(point.x, point.y, point.z);
    normal.push(direction.x, direction.y, direction.z);
    color.push(lum, lum, lum);
    bud.push(wood ? -1 - t : t);
    order.push(rank);
    uv.push(
      ((cell % 4) + edge + (1 - 2 * edge) * u) / 4,
      1 - (floor(cell / 4) + edge + (1 - 2 * edge) * v) / 4,
    );
    return id;
  }
  // Real tapered support. Link the pedicels to the local axis, even at
  // maximum tilt. Negative bend denotes wood, not winter foliage.
  function stem(from, to, ta, tb, r1, r2, sides = 3) {
    const d = to.clone().sub(from);
    d.z += tb - ta;
    d.normalize();
    const x = Math.abs(d.z) > 0.94 ? radial(0.3) : axial.clone();
    x.addScaledVector(d, -d.dot(x)).normalize();
    const y = new T.Vector3().crossVectors(d, x),
      start = pos.length / 3;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < (i && !r2 ? 1 : sides); j++) {
        const a = (tau * j) / sides,
          n = x.clone().multiplyScalar(cos(a)).addScaledVector(y, sin(a));
        const p = (i ? to : from).clone().addScaledVector(n, i ? r2 : r1);
        vertex(
          p,
          n,
          i ? tb : ta,
          15,
          0.08 + (0.34 * j) / sides,
          0.11 + 0.75 * i,
          0.87 + 0.19 * i,
          true,
        );
        if (cherry && rank >= 0) {
          const off = color.length - 3;
          color[off] *= 1.13;
          color[off + 1] *= 2.04 + 0.6 * i;
          color[off + 2] *= 0.82;
        }
        if (i && !r2) {
          for (let k = 0; k < sides; k++)
            indices.push(start + k, start + ((k + 1) % sides), start + sides);
        } else if (i) {
          const u = start + j,
            v = start + ((j + 1) % sides);
          indices.push(u, v, u + sides, v, v + sides, u + sides);
        }
      }
    }
  }
  if (level > 0) {
    const segments = level >= 3 ? 4 : level === 2 ? 2 : 1;
    for (let i = 0; i < segments; i++)
      stem(
        zero,
        zero,
        i / segments,
        (i + 1) / segments,
        0.0161 - (0.0125 * i) / segments,
        level === 1 ? 0 : 0.0161 - (0.0125 * (i + 1)) / segments,
        level >= 3 ? 4 : 3,
      );
  }
  const woodEnd = indices.length;
  // A leaf starts on its petiole. The side edges are lifted and the tip
  // droops independently, creating a readable midrib in grazing light.
  function blade(t, a, length, width, angle, cell, value, bent) {
    const tangent = radial(a, cos(angle), sin(angle));
    const side = radial(a + PI / 2).applyAxisAngle(
      tangent,
      0.76 * (rand() - 0.5),
    );
    const n = new T.Vector3().crossVectors(tangent, side).normalize();
    const root = vertex(zero, n, t, cell, 0.5, 0.995, value * 0.64);
    const pt = (f, s, lift, u, v, k) => {
      const p = tangent
        .clone()
        .multiplyScalar(f * length)
        .addScaledVector(side, s * width)
        .addScaledVector(n, lift * length);
      const norm = n
        .clone()
        .addScaledVector(side, -s * 0.45)
        .addScaledVector(tangent, 0.42 * f - 0.13)
        .normalize();
      return vertex(p, norm, t, cell, u, v, k * value);
    };
    const left = pt(0.54, -1, 0.11, 0.015, 0.47, 0.86),
      right = pt(0.54, 1, 0.14, 0.985, 0.47, 0.98);
    const end = pt(1, 0, -0.145, 0.5, 0.003, 1.14);
    if (bent) {
      const ridge = pt(0.52, 0, -0.021, 0.5, 0.48, 0.87);
      indices.push(
        root,
        left,
        ridge,
        ridge,
        left,
        end,
        root,
        ridge,
        right,
        ridge,
        end,
        right,
      );
    } else indices.push(root, left, end, root, end, right);
  }

  // At distance the light footprint of one raceme is integrated into
  // a small concave corolla. Up close these split into 4-6 independent cups.
  function cup(t, center, n, spin, r, lum, cell, sides, lift) {
    const x = radial(spin);
    if (Math.abs(x.dot(n)) > 0.945) x.copy(axial);
    x.addScaledVector(n, -x.dot(n)).normalize();
    const y = new T.Vector3().crossVectors(n, x);
    const m = vertex(center, n, t, cell, 0.5, 0.5, 0.72 * lum);
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides + (sides === 10 ? -PI / 2 : 0);
      const outer = sides !== 10 || i % 2 === 0;
      const arm = x.clone().multiplyScalar(cos(a)).addScaledVector(y, sin(a));
      const p = center
        .clone()
        .addScaledVector(arm, r * (outer ? 0.975 + 0.08 * rand() : 0.76))
        .addScaledVector(n, r * lift * (outer ? 0.68 + 0.57 * rand() : 0.46));
      const nn = n
        .clone()
        .addScaledVector(arm, -lift * (outer ? 1.14 : 0.59))
        .normalize();
      vertex(
        p,
        nn,
        t,
        cell,
        0.5 + 0.49 * cos(a),
        0.5 + 0.49 * sin(a),
        lum * (outer ? 0.95 + 0.17 * rand() : 0.86),
      );
      indices.push(m, m + 1 + i, m + 1 + ((i + 1) % sides));
    }
  }

  // The closest sky-facing flower spans tens of pixels. Give each petal
  // its own fold, tilted shoulders and translucent veining. A handful of
  // anthers rises above the central disk, retaining parallax in profile.
  function petals(t, c, n, spin, r, lum, lift) {
    const x = radial(spin);
    if (Math.abs(x.dot(n)) > 0.945) x.copy(axial);
    x.addScaledVector(n, -x.dot(n)).normalize();
    const y = new T.Vector3().crossVectors(n, x);
    const around = (a) =>
      x.clone().multiplyScalar(cos(a)).addScaledVector(y, sin(a));
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 - PI / 2 + (rand() - 0.5) * 0.11;
      const out = around(a),
        side = around(a + PI / 2);
      const up = lift * (0.5 + 0.76 * rand()),
        skew = rand() * 0.16 - 0.08,
        reach = 0.86 + 0.19 * rand();
      const shine = lum * (0.8 + 0.24 * rand());
      const petal = (along, w, fold, u, v, light) => {
        const p = c
          .clone()
          .addScaledVector(out, along * r * reach)
          .addScaledVector(side, (w + skew * along) * r)
          .addScaledVector(n, (fold + along * up) * r);
        const dir = n
          .clone()
          .addScaledVector(out, -up + 0.38 * (along - 0.48))
          .addScaledVector(side, -w * 0.94)
          .normalize();
        return vertex(p, dir, t, 13, u, v, shine * light);
      };
      const root = petal(0, 0, 0, 0.5, 0.975, 0.58);
      const left = petal(0.55, -0.435, 0.058, 0.015, 0.42, 0.98);
      const ridge = petal(0.55, 0, -0.045, 0.5, 0.42, 0.91);
      const right = petal(0.55, 0.435, 0.115, 0.985, 0.42, 1.08);
      const a0 = petal(1, -0.38, 0.093, 0.055, 0.01, 1.02);
      const a1 = petal(1, 0.38, 0.04, 0.945, 0.01, 0.95);
      indices.push(
        root,
        left,
        ridge,
        root,
        ridge,
        right,
        left,
        a0,
        ridge,
        ridge,
        a0,
        a1,
        ridge,
        a1,
        right,
      );
    }
    // Thin irregular filaments in a loose ring. They meet at the socket.
    const base = vertex(c, n, t, 14, 0.5, 0.98, 0.85 * lum);
    for (let i = 0; i < 9; i++) {
      const a = golden * i + spin,
        edge = around(a + PI / 2);
      const tip = c
        .clone()
        .addScaledVector(n, r * (0.27 + 0.17 * rand()))
        .addScaledVector(around(a), r * (0.09 + 0.26 * rand()));
      const q = vertex(
        tip.clone().addScaledVector(edge, -0.053 * r),
        n,
        t,
        14,
        0.17,
        0.055,
        lum * 1.1,
      );
      const j = vertex(
        tip.addScaledVector(edge, 0.053 * r),
        n,
        t,
        14,
        0.83,
        0.055,
        lum * 1.1,
      );
      indices.push(base, q, j);
    }
  }
  if (cherry) {
    // Same sockets across resolutions. The coarse pass preserves the
    // two outer lobes. The near passes keep the 3D pedicels.
    for (let j = 0; j < 5; j++) {
      if (level === 0 && j !== 1 && j !== 4) continue;
      seed = 120023 + j * 27117;
      const t = [0.19, 0.41, 0.565, 0.796, 1][j];
      const a = (j + 0.22) * golden;
      const outward = radial(a, 1, 0.34 + 0.53 * t).normalize();
      const binormal = radial(a + PI / 2);
      const lateral = new T.Vector3().crossVectors(outward, binormal);
      rank = (0.213 + j * 0.618) % 1;
      const socket = outward.clone().multiplyScalar(0.035 + 0.029 * t);
      if (level <= 1) {
        const c = outward.clone().multiplyScalar(0.038 + 0.029 * t);
        cup(
          t,
          c,
          outward,
          a + 0.22,
          level ? 0.114 : 0.173,
          0.92 + t * 0.19,
          9 + (j % 3),
          5,
          0.46,
        );
        continue;
      }
      stem(zero, socket, t, t, 0.0066, level >= 3 ? 0.003 : 0);
      const number = [5, 5, 4, 5, 6][j];
      for (let k = 0; k < number; k++) {
        if (level === 2 && k % 2 === 1) continue;
        seed = 590119 + j * 19078 + k * 187938;
        // The middle, oldest flower often opens before the laterals.
        // Break the uniform wreath without changing the branch sockets.
        const first = k === 0 && j !== 2;
        const q = (tau * (k + 0.31 * (rand() - 0.5))) / number + 0.5 * j;
        const axis = outward
          .clone()
          .multiplyScalar((first ? 6.7 : 0.34) + 1.01 * rand())
          .addScaledVector(binormal, cos(q))
          .addScaledVector(lateral, sin(q))
          .normalize();
        const c = socket
          .clone()
          .addScaledVector(axis, (first ? 0.073 : 0.037) + 0.04 * rand());
        const closed = level >= 3 && k === 1 && (j === 0 || j === 3);
        const r =
          (0.795 + 0.32 * rand()) *
          (level >= 3 ? (closed ? 0.028 : 0.047) : 0.067);
        stem(socket, c, t, t, 0.0047, 0);
        if (level === 4 && !closed) {
          petals(
            t,
            c,
            axis,
            q + 0.38,
            r,
            0.85 + 0.17 * t + 0.15 * rand(),
            0.27 + rand() * 0.31,
          );
          continue;
        }
        cup(
          t,
          c,
          axis,
          q + 0.38,
          r,
          0.85 + 0.17 * t + 0.15 * rand(),
          closed ? 12 : 9 + ((k + j) % 3),
          level >= 3 ? 10 : 6,
          closed ? 1.57 : 0.27 + rand() * 0.31,
        );
      }
    }
  } else if (kind === 5) {
    pineNeedles({
      level,
      random: rand,
      rank: (v) => {
        rank = v;
      },
      blade,
      vertex,
      indices,
      color,
      stem,
    });
  } else if (fir) {
    // Spiral laterals that hang under each bough. Needle tips always
    // have a direction in space, including on the lowest ring of shoots.
    const count = [4, 8, 15, 29][level];
    for (let j = 0; j < count; j++) {
      const t = 0.1 + (0.9 * (j + 1)) / count,
        a = j * golden;
      const length =
        (0.44 + 0.48 * (1 - t)) * (1 + 0.2 * rand()) * (level === 0 ? 1.26 : 1);
      rank = (0.213 + j * 0.618) % 1;
      blade(
        t,
        a,
        length,
        [0.625, 0.42, 0.29, 0.21][level] * (1 - 0.29 * t),
        0.31 + 0.72 * t + rand() * 0.21,
        j % 3,
        0.8 + 0.39 * rand(),
        level >= 2,
      );
    }
  } else {
    const maple = kind === 3,
      count = [3, 6, 12, 20][level];
    for (let j = 0; j < count; j++) {
      rank = (0.213 + j * 0.618) % 1;
      const at = maple ? Math.floor(j / 2) * 2 : j;
      const t = 0.08 + 0.92 * ((at + 1) / count);
      const a = maple ? (j % 2) * PI + at * 0.84 : j * golden;
      const mag = [0.54, 0.401, 0.309, 0.24][level] * (0.82 + rand() * 0.31);
      blade(
        t,
        a,
        mag,
        mag * (maple ? 0.82 : 0.61),
        -0.28 + 0.82 * t + 0.6 * rand(),
        (maple ? 6 : 3) + (j % 3),
        0.82 + 0.32 * rand(),
        level >= 2,
      );
    }
  }

  const geo = new T.BufferGeometry();
  for (const [name, arr, size] of [
    ["position", pos, 3],
    ["normal", normal, 3],
    ["color", color, 3],
    ["uv", uv, 2],
    ["bud", bud, 1],
    ["order", order, 1],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, size));
  geo.setIndex(indices);
  geo.userData.woodEnd = woodEnd;
  return geo;
}

export function shootsOf(g) {
  return g.userData.shoots.length / 16;
}
export function speciesOf(form) {
  return 1 + Math.floor(form / formsPerSpecies);
}

// Shoots are stored in botanical order. A socket and its neighbours form
// one small spatial unit, completely independent of camera or project.
// The sphere also encloses the arch, the broadest leaves and the gust.
export function branchBounds(wood, form) {
  const species = speciesOf(form);
  const n = shootsOf(wood);
  const width = species === 4 ? 13 : species === 1 ? n : 9;
  if (n % width) throw Error("Struttura dei getti incompleta");
  const bounds = [],
    a = wood.userData.shoots,
    p = new T.Vector3();
  for (let offset = 0; offset < n; offset += width) {
    const box = new T.Box3();
    let extra = 0;
    for (let i = offset; i < offset + width; i++) {
      const b = 16 * i;
      box.expandByPoint(p.fromArray(a, b));
      p.x += a[b + 4];
      p.y += a[b + 5];
      p.z += a[b + 6];
      box.expandByPoint(p);
      extra = Math.max(
        extra,
        Math.abs(a[b + 7]) + (species === 4 ? 0.25 : 1.55) * a[b + 11],
      );
    }
    const bound = box.getBoundingSphere(new T.Sphere());
    bound.radius += extra + 0.111;
    bounds.push(bound);
  }
  return { bounds, width };
}

// The same local frame used by the GPU. Also used by the translucent
// preview under the brush. Bake once on demand, never during an orbit.
export function sampleTwigs(wood, form) {
  const kind = speciesOf(form);
  const a = wood.userData.shoots,
    src = twigShape(kind, 0);
  const g = new T.BufferGeometry(),
    n = shootsOf(wood),
    count = src.attributes.position.count;
  const index = [];
  for (const [k, l] of [
    ["position", 3],
    ["normal", 3],
    ["color", 3],
    ["uv", 2],
  ])
    g.setAttribute(
      k,
      new T.BufferAttribute(new Float32Array(count * n * l), l),
    );
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3(),
    pt = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const b = i * 16,
      base = i * count;
    z.fromArray(a, b + 4).normalize();
    x.fromArray(a, b + 8);
    y.crossVectors(z, x);
    const m = new T.Matrix4().makeBasis(x, y, z);
    for (let v = 0; v < count; v++) {
      const t = src.attributes.bud.getX(v),
        u = base + v;
      pt.fromBufferAttribute(src.attributes.position, v)
        .applyMatrix4(m)
        .multiplyScalar(a[b + 11])
        .addScaledVector(
          x,
          (a[b + 3] - 0.5) * a[b + 11] * 0.18 * (1 - Math.abs(2 * t - 1)),
        );
      g.attributes.position.setXYZ(
        u,
        a[b] + t * a[b + 4] + pt.x,
        a[b + 1] + t * a[b + 5] + a[b + 7] * (1 - Math.abs(2 * t - 1)) + pt.y,
        a[b + 2] + t * a[b + 6] + pt.z,
      );
      pt.fromBufferAttribute(src.attributes.normal, v).transformDirection(m);
      g.attributes.normal.setXYZ(u, pt.x, pt.y, pt.z);
      const light = src.attributes.color.getX(v);
      g.attributes.color.setXYZ(
        u,
        light * a[b + 12],
        light * a[b + 13],
        light * a[b + 14],
      );
      g.attributes.uv.setXY(
        u,
        src.attributes.uv.getX(v),
        src.attributes.uv.getY(v),
      );
    }
    for (const v of src.index.array) index.push(v + base);
  }
  src.dispose();
  g.setIndex(index);
  return g;
}
