import { Vector3 as V } from "three";
const { cos, sin, PI } = Math;
const zero = new V();
const angleStep = PI * (3 - Math.sqrt(5));

// At the two distant levels project the area of several needles onto
// small fans attached to the bough, at different attitudes in space.
// In the upper levels resolve a pair coming from a single basal sheath.
export function pineNeedles({
  level,
  random,
  rank,
  blade,
  vertex,
  indices,
  color,
  stem,
}) {
  const count = [5, 11, 21, 54][level];
  const countStep = 1 / count;
  for (let j = 0; j < count; j++) {
    const height = (j + 0.26 + random() * 0.43) * countStep;
    const tier = j % 3;
    const t = 0.142 + tier * 0.267 + 0.122 * height + 0.049 * random();
    const a = j * angleStep + random() * 0.22;
    rank((0.216 + j * 0.61803399) % 1);
    const tilt = 0.128 + 1.128 * height + 0.228 * random();
    const length = (0.388 + 0.285 * random()) * (1 - 0.122 * height);
    const light = (0.83 + 0.41 * random()) * (1 + 0.44 * height);
    if (level < 2) {
      blade(
        t,
        a,
        length * (level === 0 ? 1.32 : 1.26),
        level === 0 ? 0.479 : 0.31,
        tilt,
        j % 3,
        light * 1.1,
        false,
      );
      continue;
    }
    const along = new V(cos(a) * cos(tilt), sin(a) * cos(tilt), sin(tilt));
    const widthAxis = new V(-sin(a), cos(a), 0).applyAxisAngle(
      along,
      (random() - 0.5) * 1.46,
    );
    const axisN = new V().crossVectors(along, widthAxis);
    const inner = along.clone().multiplyScalar(0.026);
    const pairAngle = 0.068 + 0.131 * random();
    if (level === 3 && j % 4 === 0) {
      const first = color.length;
      stem(zero, inner, t, t, 0.016, 0.013, 3);
      for (let i = first; i < color.length; i++) color[i] *= 4.8;
    }
    for (const side of [-1, 1]) {
      const wing = widthAxis.clone().applyAxisAngle(along, side * 0.44);
      const axis = along
        .clone()
        .addScaledVector(widthAxis, pairAngle * side)
        .normalize();
      const normal = new V().crossVectors(axis, wing);
      const span = length * (0.92 + 0.19 * random());
      const halfWidth = level === 3 ? 0.0112 : 0.041;
      // A thin curved triangular blade with the two edges twisted
      // slightly towards the point. Keep opaque UVs inside the wood swatch.
      function point(f, s, lum) {
        const p = axis
          .clone()
          .multiplyScalar(f * span)
          .addScaledVector(wing, s * halfWidth)
          .addScaledVector(axisN, 0.12 * span * f * (1 - f));
        const n = normal
          .clone()
          .addScaledVector(wing, s * 0.66)
          .addScaledVector(axis, 0.23 * f - 0.085)
          .normalize();
        const i = vertex(
          p,
          n,
          t,
          15,
          0.19 + 0.07 * s,
          0.24 + 0.35 * f,
          lum * light,
        );
        color[3 * i] *= 0.81 + 0.44 * f;
        color[3 * i + 2] *= 1.15 - 0.36 * f;
        return i;
      }
      const b = point(0, 0, 0.47);
      const r = point(0.38, 1, 1.38);
      const d = point(0.38, -1, 0.86);
      const tip = point(1, 0, 1.79);
      indices.push(b, d, r, r, d, tip);
    }
  }
  if (level >= 2) {
    // Pale scales encasing the terminal bud, about two centimetres
    // long on a mature tree. Use the same axis as the last woody ring.
    rank(0.5);
    const p = new V(0, 0, 0.041);
    const start = color.length;
    stem(zero, p, 1, 1, 0.021, 0.032, 5);
    stem(p, new V(0.002, 0, 0.117), 1, 1, 0.032, 0, 5);
    for (let i = start; i < color.length; i += 3) {
      const light = (i - start < 15 ? 4.8 : 11.2) * (1 + 0.26 * sin(1.43 * i));
      color[i] *= light;
      color[i + 1] *= light * 1.39;
      color[i + 2] *= light * 1.87;
    }
  }
}
