import * as T from "three";
import { hashCell } from "./landform.mjs";
const { sin, cos, PI } = Math;
// Far below tree scale a few centimetres suffice to break a silhouette.
// One shared shape per material, with bent instead of upright blades.
export function bankShape(kind, washed = false) {
  const pos = [],
    col = [],
    idx = [];
  function put(x, y, z, c, t = 1) {
    pos.push(x, y, z);
    col.push(t * c[0], t * c[1], t * c[2]);
    return pos.length / 3 - 1;
  }
  const tone = [1, 1, 1];
  if (kind === "shoots") {
    const rand = (n, j) => hashCell(n, j, 849) / 4294967296;
    // Two prostrate rosettes sit between the narrow shoots. Their veins
    // and curled tips use the space of six of the original ribbons.
    for (let i = 0; i < 6; i++) {
      const az = 2.41 * i + rand(i, 21);
      const a = i % 2 ? 0.18 : -0.19,
        b = i % 2 ? -0.15 : 0.14;
      const length = 0.158 + rand(i, 25) * 0.21;
      const w = 0.026 + 0.039 * rand(i, 24);
      const dx = cos(az),
        dz = sin(az);
      const lift = 0.12 + 0.44 * rand(i, 28);
      const stain = [0.79, 0.93, 0.91];
      const base = put(a, -0.087, b, stain, 0.26);
      const joint = put(
        a + dx * length * 0.46,
        lift * 0.75,
        b + dz * length * 0.46,
        stain,
        0.89,
      );
      const l = put(
        a + dx * length * 0.56 - dz * w,
        lift * 0.74,
        b + dz * length * 0.56 + dx * w,
        stain,
        1.29,
      );
      const r = put(
        a + dx * length * 0.55 + dz * w,
        lift * 0.63,
        b + dz * length * 0.55 - dx * w,
        stain,
        0.53,
      );
      const tip = put(a + dx * length, lift, b + dz * length, stain, 1.11);
      idx.push(base, joint, l, base, r, joint, l, joint, tip, joint, r, tip);
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39 + rand(i, 1) * 1.84;
      const size = 0.39 + 0.65 * rand(i, 2);
      const h = rand(i, 3);
      const u = 0.74 * (rand(i, 4) - 0.5),
        v = 0.74 * (rand(i, 5) - 0.5);
      const age = rand(i, 6);
      const light = 0.57 + 0.67 * rand(i, 7);
      const tint =
        age > 0.79
          ? [1.32, 1.05, 0.69]
          : age > 0.51
            ? [1.18, 1.08, 0.72]
            : [0.91, 0.99, 1.04];
      let l, r;
      // Reserve the extra segment for recurved tips, borrowing
      // it from the straight inner blades of the same stand.
      const segments = age > 0.74 ? 4 : age < 0.48 ? 2 : 3;
      for (let j = 0; j <= segments; j++) {
        const t = j / segments,
          lean = size * t * (0.076 + (0.084 + age * 0.267) * t);
        const mid = a + 0.66 * t * (h - 0.52);
        const x = u + lean * cos(mid),
          z = v + lean * sin(mid);
        const y =
          -0.13 + size * t * (1.12 - 0.69 * age * t + 0.51 * age * (1 - t));
        const w = (0.012 + 0.011 * rand(i, 9)) * (1 - 0.79 * t * t);
        const offset = mid + 1.57 + (rand(i, 11) - 0.5) * 2.8 + 0.41 * t;
        const dx = cos(offset) * w,
          dz = sin(offset) * w;
        const brightness = (0.18 + 0.91 * t) * light;
        if (j === segments)
          idx.push(l, r, put(x, y, z, tint, brightness * 1.27));
        else {
          const L = put(x - dx, y, z - dz, tint, brightness * 0.76);
          const R = put(x + dx, y + 0.031, z + dz, tint, brightness * 1.34);
          if (j) idx.push(l, r, L, L, r, R);
          l = L;
          r = R;
        }
      }
    }
  } else if (kind === "gravel" && washed) {
    // Smooth shoulders but a small flat facet on top. Only the beach uses
    // this finer ring. The inland alluvial bed keeps its lower budget.
    const n = 12,
      base = put(0, -0.469, 0, tone, 0.23);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * PI) / n + j * 0.187;
        const r =
          [0.445, 0.488, 0.321][j] *
          (1 + 0.045 * sin(3 * a + 0.63) + 0.031 * cos(a));
        const y = [-0.199, 0.113, 0.355][j] + 0.039 * cos(3 * a + 1.1);
        put(
          r * cos(a),
          y,
          r * sin(a),
          tone,
          [0.51, 0.91, 1.076][j] + 0.065 * cos(a + 2.56),
        );
      }
    const top = put(0.04, 0.454, -0.053, tone, 1.13);
    for (let i = 0; i < n; i++) {
      const a = i + 1,
        b = ((i + 1) % n) + 1;
      idx.push(base, a, b, top, b + 2 * n, a + 2 * n);
      for (let j = 0; j < 2 * n; j += n)
        idx.push(a + j, a + j + n, b + j, b + j, a + j + n, b + j + n);
    }
  } else if (kind === "gravel") {
    // Two irregular 7-sided cross-sections, low underside and a slightly
    // displaced apex. Vertex colour holds small crevices at the foot.
    const n = 7,
      low = put(0, -0.478, 0, tone, 0.27);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * PI) / n + j * 0.29;
        const r =
          (j ? 0.401 : 0.49) * (1 + 0.098 * sin(3 * a + 0.66) + 0.037 * cos(a));
        const y = (j ? 0.285 : -0.095) + 0.067 * cos(a * 3 + 1.1);
        put(
          r * cos(a),
          y,
          r * sin(a),
          tone,
          (j ? 1.09 : 0.66) + 0.095 * cos(a + 2.56),
        );
      }
    const top = put(0.043, 0.442, -0.072, tone, 1.14);
    for (let i = 0; i < n; i++) {
      const a = i + 1,
        b = ((i + 1) % n) + 1;
      idx.push(low, a, b, a, a + n, b, b, a + n, b + n, top, b + n, a + n);
    }
  } else if (kind === "wood") {
    const n = 6;
    for (let k = 0; k < 4; k++) {
      const t = k / 3,
        r = 1.04 - 0.36 * t;
      for (let i = 0; i <= n; i++) {
        const a = (i * 1.21 * PI) / n - 0.33;
        const y =
          (0.73 + 0.16 * sin(a * 4 + 0.27)) * sin(a) * r + 0.09 * sin(PI * t);
        const z = r * cos(a) * 0.67 + 0.12 * sin(PI * t);
        const p = put(
          1.32 * t - 0.16,
          y,
          z,
          tone,
          0.67 + 0.46 * sin(a) + 0.21 * cos(a * 3 + 1.5),
        );
        if (i && k) idx.push(p - n - 2, p - 1, p - n - 1, p - 1, p, p - n - 1);
      }
    }
  } else throw new Error(kind);
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
