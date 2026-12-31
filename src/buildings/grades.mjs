// Most of a building is finer than a pixel once the whole plate is in view: a
// Kyoto front spends half of its triangles on slats under a centimetre. The
// triangles are put in order of thickness, the thick ones first, so that a far
// view can draw the beginning of the list and stop.
const { ceil, hypot, log2, max, min } = Math;

// Grades are half octaves of thickness, from 4 mm to about 2 m.
const finest = 0.004,
  steps = 18;
export const gradeOf = (metres) =>
  min(steps, max(0, ceil(2 * log2(metres / finest))));

// Thickness of a triangle: its height over the longest side.
function thickness(v, a, b, c) {
  const ux = v[b] - v[a],
    uy = v[b + 1] - v[a + 1],
    uz = v[b + 2] - v[a + 2],
    wx = v[c] - v[a],
    wy = v[c + 1] - v[a + 1],
    wz = v[c + 2] - v[a + 2];
  const longest = max(
    hypot(ux, uy, uz),
    hypot(wx, wy, wz),
    hypot(ux - wx, uy - wy, uz - wz),
  );
  return longest
    ? hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / longest
    : 0;
}

// Orders `indices` and says how many of them to draw when everything thinner
// than a grade is left out: `reach[0]` is the whole mesh. The two halves of a
// quad, which share their first index, stay together.
export function grade(mesh, stride = 13) {
  const { vertices: v, indices } = mesh,
    n = indices.length / 3;
  const rank = new Uint8Array(n),
    room = new Uint32Array(steps + 2);
  const thick = (i) =>
    thickness(
      v,
      indices[3 * i] * stride,
      indices[3 * i + 1] * stride,
      indices[3 * i + 2] * stride,
    );
  for (let i = 0; i < n; i++) {
    const paired = i + 1 < n && indices[3 * i] === indices[3 * i + 3];
    const g = gradeOf(paired ? max(thick(i), thick(i + 1)) : thick(i));
    rank[i] = g;
    room[g]++;
    if (paired) {
      rank[++i] = g;
      room[g]++;
    }
  }
  const reach = new Uint32Array(steps + 1),
    next = new Uint32Array(steps + 1);
  let sum = 0;
  for (let g = steps; g >= 0; g--) {
    next[g] = sum;
    sum += room[g];
    reach[g] = 3 * sum;
  }
  const sorted = new indices.constructor(indices.length);
  for (let i = 0; i < n; i++) {
    const at = 3 * next[rank[i]]++;
    sorted[at] = indices[3 * i];
    sorted[at + 1] = indices[3 * i + 1];
    sorted[at + 2] = indices[3 * i + 2];
  }
  return { ...mesh, indices: sorted, reach };
}
