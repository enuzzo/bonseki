import { Color, Vector3 as V } from "three";
const { cos, sin, PI, sqrt } = Math;
const branch = (root, a, r, h) =>
  new V(root.x + cos(a) * r, root.y + h, root.z + sin(a) * r);

// Sections of a trunk that was trained young, measured as fractions of
// the adult height. The lowest bends carry the oldest, longest arms.
export function blackPineGeometry(form, { tube, roots, sprig, rand }) {
  const c = new Color([0x47632e, 0x516e3a, 0x5d7731][form]);
  const skew = () => rand() - 0.5;
  const lean = [0.24, 0.054, -0.193][form],
    sweep = [0.064, -0.085, 0.1][form];
  // The third form has been limbed up, with the first strong bough
  // farther from the ground and more space under its canopy.
  const path = (t) =>
    new V(
      t * lean + sweep * sin(t * PI * 1.72) + 0.024 * sin(t * 12),
      form === 2 && t > 0
        ? t + 0.336 * Math.min(t / 0.235, (0.907 - t) / 0.672)
        : t,
      0.037 * sin(t * 11.7) + t * (0.03 * form - 0.03),
    );
  const stem = [
    -0.093, 0, 0.088, 0.186, 0.235, 0.302, 0.388, 0.445, 0.527, 0.576, 0.683,
    0.732, 0.787, 0.829, 0.88, 0.907,
  ].map(path);
  tube(stem, 0.046, 0.0063, 12, 1.24, true);
  roots(0.047, stem[2]);
  const phase = rand() * 6.28;
  // Three-dimensional groups of upward shoots. Each branch ends in
  // small plates, with the brightest tips looking up at the open sky.
  function tuft(p, a, span, layer, tone) {
    const tilt = 0.075 * skew() + 0.07 * layer;
    for (let j = 0; j < 9; j++) {
      const angle = a + j * 2.39996 + 0.17 * skew(),
        rad = 0.894 * span * sqrt((j + 0.25) / 9),
        lift = (0.813 - 0.041 * j + skew() * 0.208) * span;
      const tip = branch(p, angle, rad, lift);
      tip.x += cos(a) * span * 0.36;
      tip.z += sin(a) * span * 0.36;
      tip.y += tilt * rad;
      sprig(
        p,
        tip,
        angle,
        span * 1.066,
        0.17 + rand() * 0.45,
        -0.009 * rand(),
        c,
        tone * (1.198 - 0.026 * j + 0.514 * skew()),
      );
    }
  }
  function cloud(p, a, span, level, tone) {
    for (let i = 0; i < 3; i++) {
      const turn = a + (i - 1) * 1.865 + skew() * 0.55;
      const lever = span * (0.57 + rand() * 0.41);
      const foot = branch(
        p,
        turn,
        lever,
        span * (i === 1 ? 0.46 : 0.28) * (0.45 + rand()),
      );
      tube([p, foot], 0.0041, 0.0024, 4, 0.9);
      tuft(foot, turn, span * (0.71 + 0.28 * rand()), level, tone);
    }
  }
  // Alternate high and low elbows instead of evenly spaced whorls.
  const origin = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  for (let k = 0; k < origin.length; k++) {
    const j = origin[k],
      q = stem[j],
      h = q.y;
    let a = phase + k * 2.39996 + skew() * 0.49;
    const lee = cos(a) * lean;
    const reach =
      (0.545 - 0.45 * (form === 2 ? h * 0.82 : h) + skew() * 0.13) *
      (1 - lee * 0.47);
    const elbow = branch(
      q,
      a - 0.48 * skew(),
      reach * 0.41,
      0.029 + skew() * 0.111,
    );
    const hinge = branch(
      elbow,
      a + 0.39 * skew(),
      reach * 0.33,
      0.018 + skew() * 0.069,
    );
    const tip = branch(
      hinge,
      a + skew() * 0.56,
      reach * 0.24,
      0.039 + reach * 0.073 + skew() * 0.042,
    );
    const r = 0.021 * (1.18 - 0.92 * h),
      w = 0.126 - 0.041 * h;
    tube([q, elbow, hinge, tip], r, 0.0035, 6, 1.2);
    const sign = k % 2 ? -1 : 1;
    const out = a + sign * (0.62 + rand() * 0.83);
    const fork = branch(elbow, out, reach * 0.285, 0.044 + skew() * 0.063);
    const end = branch(
      fork,
      out + skew() * 0.42,
      reach * 0.185,
      0.018 + skew() * 0.03,
    );
    tube([elbow, fork, end], r * 0.62, 0.0034, 5, 1.08);
    cloud(tip, a, w, h, 1.85 + rand() * 0.55);
    cloud(end, out, w * (0.77 + 0.22 * rand()), h, 1.85 + rand() * 0.5);
    if (k < 4) cloud(hinge, a - 1.6 * sign, 0.093, h, 1.94);
  }
  cloud(stem.at(-1), phase, 0.088, 1, 2.38);
}
