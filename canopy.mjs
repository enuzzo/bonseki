import { palmCentre, palmRadius } from "./botany.mjs";
import * as T from "three";
// Instanced folded blades. Darker bases model shading inside the canopy.
export function palmLeaf() {
  const points = [],
    color = [],
    index = [];
  const { cos, sin, PI } = Math;
  function blade(start, end, width, droop, tone) {
    const f = new T.Vector3().subVectors(end, start);
    const side = new T.Vector3(-f.z, 0, f.x).normalize().multiplyScalar(width);
    const mid = start.clone().lerp(end, 0.46);
    mid.y += droop;
    const first = points.length / 3;
    const ridge = mid.clone();
    ridge.y += width * 0.56;
    for (const [p, ambient] of [
      [start, 0.32],
      [mid.clone().add(side), 0.84],
      [ridge, 1.08],
      [mid.clone().sub(side), 0.73],
      [end, 1.24],
    ]) {
      points.push(...p.toArray());
      color.push(ambient * tone, ambient * tone, ambient * tone * 0.81);
    }
    for (const n of [0, 1, 2, 0, 2, 3, 2, 1, 4, 2, 4, 3]) index.push(first + n);
  }

  // One frond per instance. The tapered rachis is continuous and the
  // leaflets grow in staggered pairs. Their tips hang below the rib.
  const spine = (t) =>
    new T.Vector3(
      t,
      0.194 * sin(PI * t) - 0.3 * t * t,
      0.022 * sin(PI * t) * sin(t * 6.4),
    );
  for (let i = 0; i <= 15; i++) {
    const t = i / 15,
      mid = spine(t),
      w = 0.014 * (1 - 0.83 * t);
    const ix = points.length / 3;
    points.push(
      mid.x,
      mid.y - w * 0.3,
      mid.z - w,
      mid.x,
      mid.y + w * 0.55,
      mid.z,
      mid.x,
      mid.y - w * 0.3,
      mid.z + w,
    );
    const glow = 0.46 + 0.64 * t;
    color.push(
      glow,
      glow,
      0.42 * glow,
      1.66 * glow,
      1.23 * glow,
      0.72 * glow,
      glow,
      0.89 * glow,
      0.54 * glow,
    );
    if (i)
      index.push(
        ix - 3,
        ix - 2,
        ix,
        ix - 2,
        ix + 1,
        ix,
        ix - 2,
        ix - 1,
        ix + 1,
        ix - 1,
        ix + 2,
        ix + 1,
      );
  }
  for (let i = 0; i < 24; i++)
    for (const side of [-1, 1]) {
      const t = 0.088 + i * 0.037 + side * 0.007 + 0.005 * sin(4 * i);
      const spread = sin(PI * (0.02 + 0.97 * t)) ** 0.61;
      const len =
        (0.218 - 0.082 * t) *
        spread *
        (1 + 0.14 * sin(i * 7.23 + side) + 0.095 * cos(i * 0.84));
      const root = spine(t);
      const end = spine(Math.min(1, t + 0.053 + 0.07 * (1 - t)));
      end.z += len * side;
      end.y -= len * (0.58 + 0.42 * t + 0.28 * sin(i * 0.69 + side));
      const hue = 0.61 + 0.37 * spread + 0.15 * cos(i * 2.15 + side);
      blade(
        root,
        end,
        (0.016 + 0.011 * spread) * (1 - 0.32 * t),
        0.22 * len,
        hue,
      );
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// A single tapered, curved bole with the scars of fallen leaves. Coordinates
// are in metres laterally and a fraction of tree height vertically. Use the
// very same centre for the crown attachment, even on a leaning instance.
export function palmAxis(t = 1) {
  return new T.Vector3(...palmCentre(t));
}
export function palmStem() {
  const pos = [],
    rgb = [],
    skin = [],
    index = [];
  // 18 x 44 quads instead of 10 x 87. The first 20 cm have a denser
  // profile. The leaf scars are low relief in stem space, not lathed ridges.
  const sides = 18,
    bands = 44;
  for (let i = 0; i <= bands; i++) {
    const u = i / bands,
      t = u * (0.32 + 0.68 * u);
    const centre = palmAxis(t);
    const radius = palmRadius(t);
    for (let j = 0; j < sides; j++) {
      const a = (2 * Math.PI * j) / sides,
        x = Math.cos(a),
        z = Math.sin(a);
      const rib =
        0.023 * Math.cos(4 * a + 2 * t) +
        0.014 * Math.sin(5 * a + 11 * t) +
        0.013 * Math.cos(7 * a - 19 * t);
      const flare = Math.exp(-21 * t);
      const r = radius * (1 + rib + flare * 0.043 * Math.sin(6 * a));
      pos.push(centre.x + r * x, t, centre.z + r * z);
      skin.push(x, z, t);
      const tint = (0.98 + 0.046 * Math.cos(3 * a + 5 * t)) * (1 - 0.5 * flare);
      rgb.push(tint, tint, tint);
      if (i) {
        const k = sides * i + j,
          l = sides * i + ((j + 1) % sides);
        index.push(k - sides, k, l - sides, k, l, l - sides);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute("palmSurface", new T.Float32BufferAttribute(skin, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
