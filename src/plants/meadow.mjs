import { BufferGeometry, Float32BufferAttribute } from "three";
import { hashCell } from "../land/landform.mjs";
const { cos, sin, PI } = Math;

// Three small pieces of understory. Dimensions are local to the root, in
// metres before the per-site scale is applied. All bend from y = 0.
export function meadow(shape, coarse = false) {
  const pos = [],
    col = [],
    idx = [];
  const random = (n, k) => hashCell(n, k, 1104) / 4294967296;
  function put(x, y, z, c, t = 1) {
    pos.push(x, y, z);
    col.push(c[0] * t, c[1] * t, c[2] * t);
    return pos.length / 3 - 1;
  }
  function strip(a, b, c, d) {
    idx.push(a, b, c, c, b, d);
  }
  const base = [0.32, 0.42, 0.18],
    mist = [0.91, 1, 0.62],
    straw = [1.26, 0.76, 0.35];
  function blade(a, r, x, h, c, t) {
    return put(cos(a) * r - sin(a) * x, h, sin(a) * r + cos(a) * x, c, t);
  }
  if (shape === "fern") {
    // Leaf pinnae attach to either side of one curved rachis. The side
    // leans differently on each stem and pinnae shorten towards both ends.
    for (let i = 0; i < 8; i++) {
      const a = i * 2.399963 + random(i, 3) * 0.51,
        age = (i + 0.5) / 8;
      const span = 0.19 + 0.42 * age + 0.09 * random(i, 6);
      const rise = 0.72 - 0.56 * age + 0.21 * random(i, 7);
      const twist = random(i, 8) * 0.21 - 0.11;
      const light = 0.64 + 0.49 * random(i, 9);
      let left, right;
      for (let j = 0; j <= 10; j++) {
        const t = j / 10;
        const r = 0.041 * age + span * t * (0.23 + 0.77 * t);
        const h =
          -0.087 + (rise + 0.087) * t + t * (1 - t) * (0.53 + 0.84 * age);
        const mid = Math.sin(3 * t) * twist;
        const w = 0.005 + 0.005 * (1 - t);
        const tone = (0.25 + 1.05 * t) * light;
        const l = blade(a, r, mid - w, h, mist, tone);
        const q = blade(a, r, mid + w, h, mist, tone * 1.14);
        if (j) strip(left, right, l, q);
        if (j > 2) {
          const s = 0.104 * sin((PI * (t - 0.21)) / 0.85) ** 0.72;
          for (const d of [-1, 1]) {
            const tip = blade(
              a,
              r + 0.039,
              mid + d * s,
              h + 0.022 + d * twist * 0.42 - 0.059 * t * t,
              mist,
              tone * (1.17 + 0.12 * d),
            );
            const joint = blade(
              a,
              r - 0.001,
              mid + d * (s * 0.63),
              h + 0.011 + d * twist * 0.24 - 0.057 * t * t,
              mist,
              tone,
            );
            if (d < 0) strip(left, l, joint, tip);
            else strip(q, right, tip, joint);
          }
        }
        left = l;
        right = q;
      }
    }
  } else if (shape === "sedge") {
    // New blades emerge folded. Older outer leaves flatten out at the
    // shoulder and turn down towards the detritus around the rhizome.
    const count = 30;
    for (let i = 0; i < count; i++) {
      if (coarse && i % 4 === 2) continue;
      const a = 2.39996 * i + random(i, 1) * 0.84;
      const age = (i + 0.45) / count;
      const vigor = 0.68 + 0.48 * random(i, 2);
      const high = vigor * (0.73 - 0.71 * age ** 1.65);
      const spread = (0.044 + (0.28 + 0.26 * random(i, 3)) * age) * vigor;
      const arch = age * (0.52 + 0.54 * random(i, 9)) * (1.15 - age * 0.53);
      const light = 0.63 + random(i, 4) * 0.79;
      const half = 0.0053 + 0.0059 * random(i, 12);
      const tint =
        age > 0.84 || (age > 0.6 && random(i, 25) > 0.72) ? straw : mist;
      const side = 0.065 * age * (random(i, 7) - 0.45);
      const edge = random(i, 15) * 0.71 + 0.28;
      // Spend the existing vertex budget on the bend of the old leaves.
      const steps = coarse ? 3 : age < 0.32 ? 4 : age > 0.64 ? 7 : 6;
      let l, m, r;
      for (let j = 0; j <= steps; j++) {
        const f = j / steps;
        const t = f + age * 0.076 * sin(2 * PI * f);
        const y = -0.052 * (1 - t) + high * t + arch * 1.94 * t * (1 - t);
        const u = 0.026 + age * 0.092 + spread * (0.1 * t + 0.9 * t * t);
        const w = half * (1 - 0.82 * t ** 3) * (coarse ? 1.31 : 1);
        const swirl = 0.038 * sin(a + 3.1 * t) * t + side;
        const intensity = light * (0.057 + 1.07 * t + 0.33 * sin(2.83 * t));
        if (j === steps) {
          const tip = blade(a, u, swirl, y, tint, intensity * 1.37);
          if (m === undefined) idx.push(l, r, tip);
          else idx.push(l, m, tip, m, r, tip);
          continue;
        }
        // A central crease catches a narrow strip of light even edge-on.
        const tilt = sin(a + t * 3.2) * 0.7;
        const L = blade(
          a,
          u - w * tilt,
          swirl - w,
          y - w * tilt,
          tint,
          intensity * 0.46,
        );
        const R = blade(
          a,
          u + w * tilt,
          swirl + w,
          y + w * tilt,
          tint,
          intensity * 1.65,
        );
        if (!coarse && i % 2 === 0 && age < 0.87) {
          const M = blade(
            a,
            u - w * edge,
            swirl,
            y + w * 0.24,
            tint,
            intensity * 1.17,
          );
          if (j) {
            strip(l, m, L, M);
            strip(m, r, M, R);
          }
          m = M;
        } else if (j) strip(l, r, L, R);
        l = L;
        r = R;
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.42 + random(i, 6);
      const h = 0.68 + 0.33 * random(i, 7),
        r = 0.056 + 0.087 * random(i, 8);
      let l, q;
      for (const [t, w, c, k] of [
        [-0.06, 0.004, base, 0.4],
        [0.44, 0.0035, mist, 0.68],
        [0.79, 0.0032, mist, 0.97],
        [0.814, 0.012, straw, 0.46],
        [0.855, 0.0138, straw, 0.81],
        [0.91, 0.0131, straw, 0.55],
        [0.968, 0.011, straw, 0.74],
        [1, 0.002, straw, 1.31],
      ]) {
        const off = r * (0.37 + 0.12 * t + t * t);
        const left = blade(a, off, -w, h * t, c, k * 0.88);
        const right = blade(a, off, w, h * t + 0.001, c, k * 1.24);
        if (l !== undefined) strip(l, q, left, right);
        l = left;
        q = right;
      }
    }
  } else if (shape === "aster") {
    // One small disc per stem. Face slightly away from the stem so
    // individual flowers don't all aim their ray florets at the camera.
    for (let i = 0; i < 6; i++) {
      const a = i * 2.399 + random(i, 3) * 0.52;
      const h = 0.25 + 0.22 * random(i, 7),
        r = 0.068 + 0.21 * random(i, 8);
      const x = r * cos(a),
        z = r * sin(a),
        lean = random(i, 1) - 0.5;
      const green = [0.12, 0.24, 0.055];
      let p, q;
      for (const t of [-0.14, 0.42, 1]) {
        const u = r * (0.41 + 0.59 * t),
          w = 0.006 - 0.002 * t;
        const l = blade(a, u, -w, h * t, green, 0.72 + 0.5 * t),
          b = blade(a, u, w, h * t, green, 0.73 + 0.42 * t);
        if (t > 0) strip(p, q, l, b);
        if (t === 0.42) {
          for (const side of [-1, 1]) {
            const k = blade(
              a,
              u + 0.028,
              0.098 * side,
              h * (0.78 + side * 0.12),
              green,
              1.3,
            );
            const n = blade(a, u + 0.01, 0.055 * side, h * 0.51, green, 1.1);
            idx.push(l, b, n, n, b, k);
          }
        }
        p = l;
        q = b;
      }
      const pollen = [1.21, 0.48, 0.032],
        petal = [1.16, 1.18, 1.33];
      const size = 0.032 + 0.022 * random(i, 5);
      const heart = put(x, h + 0.01, z, pollen, 1.16);
      const rays = 9 + (i % 3),
        disc = [];
      function end(t, f, e, c, k = 1) {
        const d = (t / rays) * 2 * PI + a;
        const u = cos(d) * size * f,
          v = sin(d) * size * f;
        return put(
          x + u,
          h + u * lean + v * 0.32 * cos(a) + size * e,
          z + v,
          c,
          k,
        );
      }
      for (let j = 0; j < rays; j++) {
        disc.push(end(j, 0.33, 0.083, pollen, 0.71 + 0.36 * random(i, j)));
        const edge = 0.86 + 0.21 * random(i, j + 1);
        const nod = -0.23 + 0.32 * random(i, j + 2);
        const root = end(j, 0.22, 0.06, petal, 0.53);
        const L = end(j - 0.47, edge * 0.76, 0.25 * nod, petal, 1.18);
        const R = end(j + 0.48, edge * 0.76, 0.28 * nod, petal, 0.97);
        const l = end(j - 0.28, edge, nod, petal, 1.26);
        const r = end(j + 0.27, edge, nod - 0.032, petal, 1.32);
        idx.push(root, R, L, L, R, l, l, R, r);
      }
      for (let j = 0; j < rays; j++)
        idx.push(heart, disc[(j + 1) % rays], disc[j]);
    }
  } else throw Error("Specie di sottobosco assente");
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
