import { plate } from "../land/plate.mjs";
import { eave, frame } from "../streets/lot.mjs";
const { abs, sin, cos, min, max } = Math;

// Store only the convex outline in tree-local space. Include the wood as
// well as the actual growing tips, so a leaning trunk is not lost.
export function treeOutline(g) {
  const pos = g.attributes.position;
  const points = g.userData.buds.map(([x, , z]) => [x, z]);
  for (let i = 0; i < pos.count; i++) points.push([pos.getX(i), pos.getZ(i)]);
  points.sort(([x, z], [a, b]) => x - a || z - b);
  function chain() {
    const hull = [];
    for (const p of points) {
      while (hull.length > 1) {
        const [x, z] = hull.at(-2),
          [u, v] = hull.at(-1);
        if ((u - x) * (p[1] - z) > (v - z) * (p[0] - x)) break;
        hull.pop();
      }
      hull.push(p);
    }
    hull.pop();
    return hull;
  }
  const lower = chain();
  points.reverse();
  return lower.concat(chain());
}

// Apply the actual instance matrices to the measured crown. These small
// boxes are for the lens only and stay outside the saved project.
export function crownBoxes(packets, extents, first) {
  const boxes = [];
  for (let i = first; i < packets.length; ++i) {
    const matrices = packets[i]?.matrices,
      bounds = extents[i];
    if (!matrices || !bounds?.[6]) continue;
    for (let k = 0; k < matrices.length; k += 16) {
      const x = matrices[k + 12],
        y = matrices[k + 13],
        z = matrices[k + 14],
        h = matrices[k + 5];
      const pad = 0.135 + 0.074 * h;
      let a = x,
        b = z,
        c = x,
        d = z;
      for (const [u, v] of bounds[6]) {
        const X = x + matrices[k] * u + matrices[k + 8] * v,
          Z = z + matrices[k + 2] * u + matrices[k + 10] * v;
        a = min(a, X);
        b = min(b, Z);
        c = max(c, X);
        d = max(d, Z);
      }
      boxes.push([
        a - pad,
        y + h * 0.175,
        b - pad,
        c + pad,
        y + h * bounds[4] + pad,
        d + pad,
      ]);
      boxes.push([x - pad, y - 0.035, z - pad, x + pad, y + h * 0.47, z + pad]);
    }
  }
  return boxes;
}

export function treeClearance(houses, extents, p = plate()) {
  const lots = houses.map((h) => frame(h, eave(h)));
  return (t) => {
    // Apply the same nonuniform scale and bearing as growTrees. Pad for
    // foliage beyond the last shoot and a little wind.
    const pad = 0.054 * max(t.h, t.wide, t.depth),
      c = cos(t.angle),
      s = sin(t.angle);
    const pts = extents?.[t.form]?.[6]?.map(([x, z]) => [
      c * x * t.wide + s * z * t.depth,
      c * z * t.depth - s * x * t.wide,
    ]);
    const r = t.size * 1.48;
    const hull =
      pts?.length >= 3
        ? pts
        : [
            [-r, -r],
            [r, -r],
            [r, r],
            [-r, r],
          ];
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity;
    for (const [x, z] of hull) {
      left = min(left, x - pad);
      top = min(top, z - pad);
      right = max(right, x + pad);
      bottom = max(bottom, z + pad);
    }
    // Separating axes for the crown. For the rectangle we also need
    // the two edge directions of the actual building.
    const planes = hull.map(([x, z], i) => {
      const [u, v] = hull[(i + 1) % hull.length];
      const nx = v - z,
        nz = x - u;
      return [nx, nz, nx * x + nz * z + pad * Math.hypot(nx, nz)];
    });
    function touches(f, x, z) {
      const dx = f.x - x,
        dz = f.z - z;
      if (
        dx + f.dx < left ||
        dx - f.dx > right ||
        dz + f.dz < top ||
        dz - f.dz > bottom
      )
        return false;
      for (const [u, v, d] of planes) {
        const radius =
          f.a * abs(f.c * u - f.s * v) + f.b * abs(f.s * u + f.c * v);
        if (dx * u + dz * v > d + radius) return false;
      }
      let east = true,
        west = true,
        north = true,
        south = true;
      for (const [u, v] of hull) {
        const a = f.c * (u - dx) - f.s * (v - dz),
          b = f.s * (u - dx) + f.c * (v - dz);
        east &&= a > f.a + pad;
        west &&= a < -f.a - pad;
        north &&= b > f.b + pad;
        south &&= b < -f.b - pad;
        if (!(east || west || north || south)) return true;
      }
      return false;
    }
    return (x, z) => {
      if (
        x + left < 0.015 - p.hx ||
        z + top < 0.015 - p.hz ||
        x + right > p.hx - 0.015 ||
        z + bottom > p.hz - 0.015
      )
        return false;
      return !lots.some((f) => touches(f, x, z));
    };
  };
}
