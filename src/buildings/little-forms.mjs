// Smooth cords, handles and lozenges. All dimensions in metres.
// Transport the same radial direction so a bent handle never twists
// through the axis when a segment happens to be vertical.
const { hypot, sin, cos, PI } = Math;
const TAU = 2 * PI;
const unit = ([a, b, c]) => {
  const s = 1 / Math.max(1e-8, hypot(a, b, c));
  return [a * s, b * s, c * s];
};
const between = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
const cross = ([a, b, c], [d, e, f]) => [
  b * f - c * e,
  c * d - a * f,
  a * e - b * d,
];
function bridge(g, A, B, m, col, id) {
  const N = A.length;
  for (let i = 0; i < N; i++) {
    let j = (i + 1) % N;
    g.face(A[i][0], A[j][0], B[j][0], B[i][0], m, col, {
      id,
      normals: [A[i][1], A[j][1], B[j][1], B[i][1]],
    });
  }
}
function cap(g, a, m, col, id, down) {
  const p = a[0][0];
  for (let j = 2; j < a.length; j++) {
    const q = a[j - 1][0],
      r = a[j][0];
    g.face(p, down ? r : q, down ? q : r, null, m, col, { id });
  }
}
export function cord(g, path, r, m, col, count = 5, seal = false) {
  let u, last;
  const id = g.random();
  for (let i = 0; i < path.length; i++) {
    const start = path[Math.max(0, i - 1)],
      end = path[Math.min(path.length - 1, i + 1)];
    const delta = between(start, end);
    const w = unit(delta);
    const v = unit(
      cross(w, u ?? (Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])),
    );
    u = cross(v, w);
    let [x, y, z, rad = r] = path[i];
    const slope =
      ((start[3] ?? r) - (end[3] ?? r)) / Math.max(0.00001, hypot(...delta));
    let next = [];
    for (let k = 0; k < count; k++) {
      const a = cos((k * TAU) / count),
        b = sin((k * TAU) / count);
      const dx = a * u[0] + b * v[0],
        dy = a * u[1] + b * v[1],
        dz = a * u[2] + b * v[2];
      next.push([
        [x + dx * rad, y + dy * rad, z + dz * rad],
        unit([dx + w[0] * slope, dy + w[1] * slope, dz + w[2] * slope]),
      ]);
    }
    if (!last && seal) cap(g, next, m, col, id, true);
    if (last) bridge(g, last, next, m, col, id);
    last = next;
  }
  if (seal) cap(g, last, m, col, id, false);
}

export function oval(
  g,
  x,
  y,
  z,
  rx,
  ry,
  rz,
  m,
  col,
  N = 7,
  rings = 4,
  turn = 0,
  lift = 0,
) {
  const c = cos(turn),
    s = sin(turn),
    id = g.random();
  let last;
  for (let j = 0; j < rings; j++) {
    const h = ((j + 0.37) / (rings - 0.26)) * PI - PI * 0.5;
    let next = [];
    for (let i = 0; i < N; i++) {
      const a = (TAU * i) / N,
        ux = cos(a) * cos(h),
        uy = sin(h),
        uz = -sin(a) * cos(h);
      const vx = rx * ux,
        vz = rz * uz;
      const nx = ux / rx - (lift * uy) / ry,
        nz = uz / rz;
      const pos = [
        x + vx * c + vz * s,
        y + uy * ry + lift * vx,
        z + vz * c - vx * s,
      ];
      next.push([pos, unit([nx * c + nz * s, uy / ry, nz * c - nx * s])]);
    }
    if (last) bridge(g, last, next, m, col, id);
    else cap(g, next, m, col, id, true);
    last = next;
  }
  cap(g, last, m, col, id, false);
}

// Keep planar UVs continuous even when the disk is assembled as a fan.
export function disk(g, x, y, z, r, m, tint, N = 18, key = 0, turn = 0) {
  const point = (i) => {
    const a = turn + (i * TAU) / N;
    return [x + r * cos(a), y, z - r * sin(a)];
  };
  for (let i = 0; i < N; i++) {
    const a = point(i),
      b = point(i + 1),
      c = [x, y, z];
    const uv = [a, b, c].map(([X, , Z]) => [
      0.5 + ((X - x) / r) * 0.5,
      0.5 + ((Z - z) / r) * 0.5,
    ]);
    g.face(a, b, c, null, m, tint, { id: key, mapAt: uv });
  }
}
