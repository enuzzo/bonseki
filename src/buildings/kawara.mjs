import { MAT } from "./joinery.mjs";
// The rolled lip occupies the first part of the module. At its spring
// the normal turns abruptly into the smooth broad rain channel.
const arc = [0, 0.026, 0.076, 0.14, 0.204, 0.254, 0.28];
const gutter = [0.28, 0.375, 0.55, 0.73, 0.904, 1];
export function profile(u, rolled) {
  const v = rolled ? (u - 0.14) / 0.14 : (u - 0.28) / 0.72;
  const h = Math.sqrt(Math.max(0, 1 - v * v));
  if (rolled)
    return [0.029 + 0.057 * h, (-0.057 * v) / (0.14 * Math.max(0.195, h))];
  return [0.029 - 0.121 * v * (1 - v), (0.121 * (2 * v - 1)) / 0.72];
}
export function tileSheet(g, width, front, back, low, high, tint) {
  const run = front - back,
    step = (high - low) / run,
    depth = Math.hypot(run, high - low);
  const columns = Math.max(2, Math.round(width / 0.273)),
    pitch = width / columns;
  const courses = Math.max(2, Math.round(depth / 0.274));
  const normal = (t) => {
    const s = 1 / Math.hypot(t, 1, step);
    return [-t * s, s, step * s];
  };
  const key = g.random();
  // Each column keeps its cross-section all the way up the slope. The
  // shader draws the overlaps; geometry cost is independent of roof depth.
  for (let i = 0; i < columns; i++) {
    const x0 = -width * 0.5 + pitch * i;
    const shade = 0.96 + g.random() * 0.082;
    const over = 0.024 + g.random() * 0.019;
    const lip = front + over;
    for (const chain of [arc, gutter]) {
      let A, D, last;
      for (let j = 0; j < chain.length; j++) {
        const x = x0 + pitch * chain[j];
        const [rise, tangent] = profile(chain[j], chain === arc);
        const n = normal(tangent / pitch);
        const B = [x, low + rise, lip],
          C = [x, high + rise, back];
        if (j) {
          const u = i + chain[j - 1];
          g.face(A, B, C, D, MAT.slate, tint, {
            shade,
            id: key,
            u,
            width: chain[j] - chain[j - 1],
            height: courses,
            slope: [last, n],
          });
          // Ceramic end: the concavity stays visible against the dark soffit.
          const an = [A[0], A[1] - 0.041, lip - 0.005],
            bn = [B[0], B[1] - 0.041, lip - 0.005];
          g.face(an, bn, B, A, MAT.ridge, tint, { id: key, shade: 0.79 });
          g.face(
            bn,
            an,
            [A[0], low - 0.042, front - 0.082],
            [B[0], low - 0.042, front - 0.082],
            MAT.ridge,
            tint,
            { id: key, shade: 0.47 },
          );
        }
        A = B;
        D = C;
        last = n;
      }
    }
    // The underside carries a small circular end at the crest. It is
    // modelled in relief and still casts a shadow looking up from below.
    const x = x0 + 0.14 * pitch,
      r = Math.min(0.044, pitch * 0.165);
    const p = (t) => [
      x + r * Math.cos(t),
      low + 0.037 + r * Math.sin(t),
      lip + 0.002,
    ];
    let a = p(0);
    for (let j = 1; j <= 9; j++) {
      const b = p((j * 2 * Math.PI) / 9);
      g.face(a, b, [x, low + 0.037, lip + 0.013], null, MAT.ridge, tint, {
        id: key,
        shade: 1.04,
      });
      a = b;
    }
  }
  return columns;
}
