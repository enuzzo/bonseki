import { BufferGeometry, Float32BufferAttribute } from "three";

// Instanced coastal plants. The stem, leaf crease and tips share vertices.
// Root colours include the occlusion from neighbouring leaves.
export function dunePlants(grass) {
  const xyz = [],
    rgb = [],
    tri = [];
  const { sin, cos, PI } = Math;
  function vertex(a, r, w, y, t, g = 1, b = 0.71) {
    xyz.push(r * cos(a) - w * sin(a), y, r * sin(a) + w * cos(a));
    rgb.push(t, t * g, t * b);
    return xyz.length / 3 - 1;
  }
  function strip(l, r, u, v) {
    tri.push(l, u, r, r, u, v);
  }
  if (grass) {
    // Older outer blades turn warm and arch to the sand. The newer centre
    // leaves are shorter laterally with a more upright, slightly twisted tip.
    for (let j = 0; j < 25; j++) {
      const a = j * 2.399963 + 0.64 * sin(j * 87.13),
        age = (j + 0.5) / 25;
      const radius = 0.07 + age ** 0.83 * (0.33 + 0.13 * sin(j * 23.4));
      const rise = 0.57 + 0.13 * cos(j * 61.48) - 0.32 * age;
      const w = 0.009 + 0.009 * (0.5 + 0.5 * sin(j * 43.432));
      const dry = age > 0.82 || j === 4;
      const tint = (0.77 + 0.28 * sin(67.13 * j)) * (dry ? 1.31 : 1);
      let L, R;
      for (let k = 0; k < 3; k++) {
        const t = k * 0.335;
        const r = 0.038 * age + radius * t * t;
        const height =
          -0.17 +
          (rise + 0.17) * t * (1 + 0.64 * (1 - t)) -
          0.37 * age * age * t * t * t;
        const mid = 0.047 * sin(4 * t + 9.41 * j) * t;
        const tone = tint * (0.16 + 0.94 * t);
        const width = w * (1 - 0.38 * t);
        const l = vertex(
          a,
          r,
          mid - width,
          height,
          tone,
          dry ? 0.72 : 1.04,
          dry ? 0.46 : 0.68,
        );
        const rgt = vertex(
          a,
          r + 0.008 * t,
          mid + width,
          height - 0.014 * sin(3 * t + a),
          tone * 1.25,
          dry ? 0.72 : 1.04,
          dry ? 0.46 : 0.68,
        );
        if (k) strip(L, R, l, rgt);
        L = l;
        R = rgt;
      }
      const tip = vertex(
        a,
        radius,
        0.06 * sin(4 + 9.41 * j),
        rise - 0.37 * age * age,
        tint * 1.27,
        dry ? 0.79 : 1.03,
        dry ? 0.52 : 0.74,
      );
      tri.push(L, tip, R);
    }
  } else {
    // Low creeping ground cover. A stalk opens into two rounded lobes with
    // a notch and a raised central vein, inspired by Ipomoea pes-caprae.
    for (let j = 0; j < 15; j++) {
      const a = j * 2.399963 + 0.36 * cos(2.27 * j),
        t = (j + 0.5) / 15;
      const r = 0.042 + t * 0.21;
      const lift = 0.29 - 0.22 * t + 0.058 * cos(51.5 * j);
      const w = 0.064 + 0.028 * sin(3.64 * j);
      const tone = 0.79 + 0.26 * sin(5.77 * j);
      const offset = 0.08 * cos(4.2 * j);
      const slope = 0.049 * sin(24.18 * j);
      const p = vertex(a, 0.08 * t, -0.006, -0.18, 0.21),
        q = vertex(a, 0.08 * t, 0.006, -0.18, 0.16);
      const base = vertex(a, r - 0.072, offset, lift - 0.106, tone * 0.61);
      const root = vertex(a, r, offset, lift - 0.028, tone * 0.55);
      tri.push(p, base, q, base, root, q);
      const mid = vertex(a, r + w, offset, lift + 0.033, tone * 1.18, 1, 0.86);
      for (const side of [-1, 1]) {
        const twist = side * slope;
        const s = vertex(
          a,
          r + w * 0.38,
          offset + side * w * 0.79,
          lift - 0.009 + twist,
          tone * 0.72,
        );
        const edge = vertex(
          a,
          r + 1.24 * w,
          offset + side * w,
          lift + 0.013 + twist,
          tone * 0.91,
        );
        const tip = vertex(
          a,
          r + 1.96 * w,
          offset + side * w * 0.54,
          lift + 0.026 + twist * 0.7,
          tone * 1.1,
        );
        const cut = vertex(a, r + 1.71 * w, offset, lift + 0.038, tone * 0.95);
        if (side === -1)
          tri.push(s, root, mid, edge, s, mid, tip, edge, mid, cut, tip, mid);
        else
          tri.push(root, s, mid, s, edge, mid, edge, tip, mid, tip, cut, mid);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new Float32BufferAttribute(rgb, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  return geo;
}
