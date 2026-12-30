import * as T from "three";
import { section, ribs } from "./valve-profile.mjs";

// A shell grows outward from the hinge. Rows follow its growth fronts,
// columns follow its radial ribs. The two faces share a narrow solid lip.
// Local +Z points away from the hinge, width is one metre before instancing.
export function valveShape(kind, coarse = false) {
  const fan = kind === "fans";
  const cols = fan ? (coarse ? 2 : 5) * ribs : coarse ? 12 : 32;
  const rings =
    coarse && fan
      ? [0, 0.115, 0.25, 0.6, 0.898, 1]
      : coarse
        ? [0.009, 0.28, 0.59, 0.878, 1]
        : fan
          ? [0, 0.054, 0.142, 0.266, 0.432, 0.59, 0.731, 0.848, 0.919, 0.966, 1]
          : [0.009, 0.12, 0.32, 0.54, 0.73, 0.86, 0.954, 1];
  const xyz = [],
    coords = [],
    idx = [];
  const vertex = (x, y, z, u, t, d) => {
    xyz.push(x, y, z);
    coords.push(u, t, d);
    return xyz.length / 3 - 1;
  };
  const stride = cols + 1,
    rows = rings.length,
    layer = rows * stride;
  for (const side of [1, -1]) {
    for (let j = 0; j < rows; j++) {
      const t = rings[j];
      for (let i = 0; i <= cols; i++) {
        const u = i / cols;
        let [x, y, z] = section(fan, u, t);
        if (side === -1) {
          y -= 0.013 + 0.013 * (1 - t) ** 3;
          if (!fan) {
            const lip = 1 - 0.037 * t ** 10;
            x *= lip;
            z *= lip;
          }
        }
        vertex(x, y, z, u, t, side);
      }
    }
  }
  function strip(a, b, c, d, flip) {
    if (flip) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols; i++) {
      const q = j * stride + i;
      // +Z cross +X points up.
      strip(q, q + stride, q + 1, q + stride + 1, false);
      const r = q + layer;
      strip(r, r + stride, r + 1, r + stride + 1, true);
    }
  }
  function rim(a, b) {
    const add = (q) =>
      vertex(
        xyz[q * 3],
        xyz[q * 3 + 1],
        xyz[q * 3 + 2],
        coords[q * 3],
        coords[q * 3 + 1],
        0,
      );
    strip(add(a), add(a + layer), add(b), add(b + layer), false);
  }
  for (let i = 0; i < cols; i++) {
    rim(layer - stride + i, layer - stride + i + 1);
    if (fan) rim(i + 1, i);
  }
  if (fan) {
    for (let i = 0; i < layer - stride; i += stride) {
      rim(i, i + stride);
      rim(i + stride + cols, i + cols);
    }
  } else {
    // Close the centre of both whorls. Use the same normal at the two
    // ends of the otherwise discontinuous polar coordinate.
    const outer = vertex(-0.128, 0.177, -0.151, 0, 0, 1);
    const inner = vertex(-0.128, 0.151, -0.151, 0, 0, -1);
    for (let i = 0; i < cols; i++)
      idx.push(outer, i, i + 1, inner, i + layer + 1, i + layer);
    if (!coarse) {
      const grain = new T.IcosahedronGeometry(1, 0);
      const p = grain.attributes.position;
      const grains = [
        [0.769, 0.298, 0.019],
        [0.767, 0.385, 0.017],
        [0.734, 0.462, 0.022],
        [0.79, 0.46, 0.014],
        [0.715, 0.35, 0.017],
        [0.696, 0.264, 0.009],
        [0.81, 0.573, 0.011],
      ];
      for (let n = 0; n < grains.length; n++) {
        const [a, t, r] = grains[n];
        const [x, y, z] = section(false, a, t);
        for (let i = 0; i < p.count; i++) {
          idx.push(
            vertex(
              x + r * p.getX(i),
              y - 0.013 - 0.013 * (1 - t) ** 3 - r * (0.31 + 0.8 * p.getY(i)),
              z - r * 0.94 * p.getZ(i),
              n / grains.length,
              0.69 + 0.26 * Math.cos(n * 4),
              -2,
            ),
          );
        }
      }
      grain.dispose();
    }
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("growth", new T.Float32BufferAttribute(coords, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (!fan) {
    const normal = g.attributes.normal;
    const n = new T.Vector3(),
      m = new T.Vector3();
    for (let i = 0; i < layer * 2; i += stride) {
      n.fromBufferAttribute(normal, i)
        .add(m.fromBufferAttribute(normal, i + cols))
        .normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
      normal.setXYZ(i + cols, n.x, n.y, n.z);
    }
  }
  return g;
}
