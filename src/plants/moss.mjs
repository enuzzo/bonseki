import * as T from "three";
import { pebble } from "../reef/reef.mjs";
const { cos, sin, PI } = Math;

// Generate each tuft on the actual triangulated support. The tiny shoots
// are independent of the order in which the surrounding rocks were added.
export function tips(seed) {
  let n = 101 + seed * 179;
  const random = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const body = pebble(seed);
  const source = body.attributes.position;
  const vertices = [],
    normals = [],
    colors = [],
    origin = [];
  const vertex = (p, i) => p.fromBufferAttribute(source, i);
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    axis = a.clone(),
    fur = a.clone(),
    root = a.clone(),
    u = a.clone(),
    v = a.clone(),
    left = a.clone(),
    right = a.clone(),
    point = a.clone();
  function put(p, light, ochre) {
    vertices.push(p.x, p.y, p.z);
    origin.push(root.x, root.y, root.z);
    normals.push(fur.x, fur.y, fur.z);
    colors.push(
      light * (0.98 + ochre),
      light * (1.025 - 0.29 * ochre),
      light * 0.48,
    );
  }
  for (let i = 0; i < source.count; i += 3) {
    vertex(a, i);
    vertex(b, i + 1);
    vertex(c, i + 2);
    if (Math.max(a.y, b.y, c.y) < -0.355) continue;
    for (let k = 0; k < 13; k++) {
      let x = random(),
        y = random();
      if (x + y > 1) {
        x = 1 - x;
        y = 1 - y;
      }
      root
        .copy(a)
        .multiplyScalar(1 - x - y)
        .addScaledVector(b, x)
        .addScaledVector(c, y);
      if (root.y < -0.44) continue;
      axis
        .set(root.x, Math.max(-0.33, 0.16 + 1.44 * root.y), root.z * 1.38)
        .normalize();
      u.set(-axis.z, 0, axis.x).normalize();
      v.crossVectors(axis, u);
      const high =
        (0.044 + 0.07 * random()) *
        (0.72 +
          0.18 * Math.max(0, root.y + 0.3) +
          0.86 * Math.max(0, 0.1 - root.y));
      const angle = random() * 2 * PI;
      const energy =
        (0.59 + 1.05 * random()) * (0.59 + 0.94 * Math.max(0, root.y + 0.43));
      const ochre = 0.67 * (random() - 0.52);
      // Start underneath, including at the join between two facets.
      root.multiplyScalar(0.982);
      for (let j = 0; j < 3; j++) {
        const f = angle + 2.4 * j;
        const w = 0.006 + 0.015 * random();
        const h = high * (0.65 + 0.65 * random());
        const s = h * (j ? 0.86 : 0.5);
        const tip = energy * (1.22 + 2.1 * random());
        fur
          .copy(axis)
          .addScaledVector(u, 0.49 * cos(f))
          .addScaledVector(v, 0.49 * sin(f))
          .normalize();
        left
          .copy(root)
          .addScaledVector(u, -w * sin(f))
          .addScaledVector(v, w * cos(f));
        right
          .copy(root)
          .addScaledVector(u, w * sin(f))
          .addScaledVector(v, -w * cos(f));
        point
          .copy(root)
          .addScaledVector(axis, h)
          .addScaledVector(u, s * cos(f))
          .addScaledVector(v, s * sin(f));
        put(left, energy * 0.33, ochre);
        put(right, energy * 0.41, ochre);
        put(point, tip, ochre);
      }
    }
  }
  body.dispose();
  const result = new T.BufferGeometry();
  for (const [key, data] of Object.entries({
    position: vertices,
    normal: normals,
    color: colors,
    origin,
  }))
    result.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  return result;
}

// Use the exposed face as the scale, not the long axis. At the edge of
// the image only the visible span is worth subdividing. A shoot narrower
// than one pixel merges into the coating before its draw is removed.
export const limit = 16,
  minimum = 60;
export function selectTufts(sites, chosen, view, frustum, focal, screen) {
  chosen.length = 0;
  const e = view.elements;
  for (const site of sites) {
    const { x, y, z } = site.bound.center;
    const depth = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
    const scale = focal / Math.max(1, depth);
    const full = site.width * scale;
    if (full <= minimum || !frustum.intersectsSphere(site.bound)) continue;
    const dx = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) * scale;
    const dy = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) * scale;
    const margin = Math.min(screen.x * 0.5 - dx, screen.y * 0.5 - dy);
    site.score = Math.min(full, 0.5 * full + margin);
    if (site.score > minimum) chosen.push(site);
  }
  let cut = minimum;
  if (chosen.length > limit) {
    chosen.sort((a, b) => b.score - a.score);
    cut = chosen[limit].score;
    chosen.length = limit;
  }
  for (const s of chosen)
    s.growth = T.MathUtils.smoothstep(s.score, cut, Math.max(cut + 28, 94));
  return cut;
}
