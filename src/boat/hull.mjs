import * as T from "three";
// Local +X is the bow. Two batches, opaque fittings and glazing.
// Triangles with a colour and a kind, shared by every boat of the harbour.
const steel = 0x99a6a4,
  white = 0xa2aeac;
export function shipwright() {
  const xyz = [],
    rgb = [],
    kinds = [];
  function push(p, col, kind = 0) {
    if (kind === 0 && (col === steel || col === white)) kind = 4;
    xyz.push(...p);
    rgb.push(...new T.Color(col).toArray());
    kinds.push(kind);
  }
  function part(g, col, x, y, z, kind = 0) {
    const pos = g.attributes.position;
    for (let i = 0; i < (g.index?.count ?? pos.count); i++) {
      const j = g.index ? g.index.getX(i) : i;
      push([pos.getX(j) + x, pos.getY(j) + y, pos.getZ(j) + z], col, kind);
    }
    g.dispose();
  }
  function box(col, x, y, z, w, h, d, kind = 0) {
    part(new T.BoxGeometry(w, h, d), col, x, y, z, kind);
  }
  function pole(col, x, y, z, r, h, kind = 0) {
    part(new T.CylinderGeometry(r * 0.88, r, h, 8), col, x, y, z, kind);
  }
  function beam(col, a, b, r, capped = false) {
    const v = new T.Vector3(...a),
      w = new T.Vector3(...b),
      dir = w.clone().sub(v);
    const g = new T.CylinderGeometry(r, r, dir.length(), 9, 1, !capped);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.normalize(),
      ),
    );
    part(g, col, ...v.lerp(w, 0.5).toArray());
  }
  function line(col, points, r, n) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    part(new T.TubeGeometry(path, n, r, 6, false), col, 0, 0, 0);
  }
  function patch(c, a, b, d, e, k = 0) {
    for (let p of [a, b, d, d, e, a]) push(p, c, k);
  }
  function geometry(glass) {
    const g = new T.BufferGeometry();
    for (const [name, arr, size] of [
      ["position", xyz, 3],
      ["pigment", rgb, 3],
      ["kind", kinds, 1],
    ])
      g.setAttribute(
        name,
        new T.Float32BufferAttribute(
          arr.filter((_, i) => (kinds[Math.floor(i / size)] === 2) === glass),
          size,
        ),
      );
    g.computeVertexNormals();
    // Average only matching gelcoat and steel vertices. Keep other seams sharp.
    if (!glass) {
      const { normal, position, kind } = g.attributes;
      const smooth = new Map(),
        lookup = [];
      for (let i = 0; i < kind.count; i++) {
        if (kind.getX(i) !== 1 && kind.getX(i) !== 4) continue;
        const key =
          kind.getX(i) +
          ":" +
          new T.Vector3().fromBufferAttribute(position, i).toArray().join(",");
        let v = smooth.get(key);
        if (!v) {
          v = new T.Vector3();
          smooth.set(key, v);
        }
        const face = new T.Vector3().fromBufferAttribute(normal, i);
        v.addScaledVector(face, face.dot(v) < 0 ? -1 : 1);
        lookup.push([i, v]);
      }
      for (const [i, v] of lookup) {
        v.normalize();
        normal.setXYZ(i, v.x, v.y, v.z);
      }
    }
    return g;
  }
  return { push, part, box, pole, beam, line, patch, geometry };
}
export function hull() {
  const { push, part, box, pole, beam, line, patch, geometry } = shipwright();
  const ivory = 0xfff1cc,
    blue = 0x143948,
    teak = 0x945f40,
    red = 0x843423;
  function cleat(x, y, z) {
    box(steel, x, y + 0.007, z, 0.157, 0.014, 0.074);
    for (const dir of [-1, 1]) {
      beam(
        steel,
        [x + dir * 0.036, y, z],
        [x + dir * 0.049, y + 0.057, z],
        0.016,
      );
      beam(steel, [x, y + 0.047, z], [x + dir * 0.113, y + 0.064, z], 0.014);
    }
  }
  function width(t) {
    return (
      1.23 *
      Math.pow(Math.max(0, 1 - t * t), t < 0 ? 0.35 : 0.72) *
      (1 - 0.09 * t)
    );
  }
  const lift = (t) => 0.166 * t * t + 0.122 * t;
  const edge = (t, s) => [3.45 * t, 0.83 + lift(t), width(t) * s];
  const rows = [
    [-0.88, 0, blue],
    [-0.56, 0.64, blue],
    [-0.13, 0.91, blue],
    [0.014, 0.957, red],
    [0.061, 0.968, ivory],
    [0.124, 0.98, ivory],
    [0.257, 0.994, ivory],
    [0.422, 1, ivory],
    [0.605, 1, blue],
    [0.628, 1.011, blue],
    [0.659, 1.011, steel],
    [0.676, 1.006, ivory],
    [0.769, 1.006, teak],
    [0.84, 1.01, teak],
    [0.84, 0.93, ivory],
    [0.54, 0.93, teak],
  ];
  for (const side of [-1, 1]) {
    const ring = (t, j) => {
      const [y, w] = rows[j];
      return [
        (3.12 + Math.min(1, (y + 1) * 0.62) * 0.33) * t,
        y + lift(t) * Math.max(0, y / 0.84),
        w * width(t) * side,
      ];
    };
    for (let i = 0; i < 32; i++) {
      const a = -Math.cos((i * Math.PI) / 32),
        b = -Math.cos(((i + 1) * Math.PI) / 32);
      for (let j = 0; j < rows.length - 1; j++) {
        patch(
          rows[j][2],
          ring(a, j),
          ring(b, j),
          ring(b, j + 1),
          ring(a, j + 1),
          j >= 4 && j < 8 ? 1 : 0,
        );
      }
      for (let j = 0; j < 6; j++) {
        const deck = (t, f) => [
          t * 3.43,
          0.55 + lift(t) * 0.67,
          side * f * width(t) * 0.156,
        ];
        patch(
          j % 2 ? 0xb18663 : 0xa57a57,
          deck(a, j),
          deck(b, j),
          deck(b, j + 1),
          deck(a, j + 1),
        );
      }
      if (i % 2 === 0 && i >= 18) {
        const l = edge(a, side),
          h = edge(-Math.cos(((i + 2) * Math.PI) / 32), side);
        beam(steel, l, [l[0], l[1] + 0.37, l[2]], 0.016);
        pole(steel, ...l, 0.036, 0.052);
        l[1] += 0.37;
        h[1] += 0.37;
        beam(white, l, h, 0.016);
      }
    }
    // Fairleads, soft cylindrical fenders and a stainless pulpit.
    for (const x of [-1.52, 1.08]) {
      const z = side * (width(x / 3.45) + 0.094);
      const offset = x > 0 ? 0.011 : -0.027;
      const y = x > 0 ? 0.394 : 0.435;
      const fast = side * (width(x / 3.45) * 0.959);
      cleat(x, 0.84 + lift(x / 3.45), fast);
      line(
        blue,
        [
          [x + 0.042, 0.879 + lift(x / 3.45), fast],
          [x, 0.863 + lift(x / 3.45), fast + side * 0.078],
          [x - 0.015, y + 0.353, z],
          [x, y + 0.227, z],
        ],
        0.009,
        10,
      );
      part(
        new T.LatheGeometry(
          [
            [0, -0.264],
            [0.033, -0.259],
            [0.046, -0.216],
            [0.079, -0.181],
            [0.084, -0.139],
            [0.084, 0.144],
            [0.078, 0.181],
            [0.043, 0.219],
            [0.033, 0.257],
            [0, 0.261],
          ].map((v) => new T.Vector2(...v)),
          14,
        ).rotateZ(offset),
        0xd6d9cd,
        x,
        y,
        z,
      );
      for (const s of [1, -1]) {
        pole(blue, x - offset * s * 0.229, y + s * 0.23, z, 0.047, 0.061);
        const tie = new T.TorusGeometry(0.025, 0.01, 5, 12).rotateY(0.33);
        part(tie, blue, x - offset * s * 0.267, y + s * 0.267, z);
      }
    }
  }
  // Loft the cabin sole, coaming and coachroof between rounded rectangles.
  const cream = 0xe6e1d0,
    rubber = 0x142127,
    trim = 0x596568;
  function loft(rows) {
    function loop([y, a, b, z, r, , crown = 0]) {
      const points = [];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= 5; j++) {
          const t = ((i + j / 5) * Math.PI) / 2;
          const x = (i === 0 || i === 3 ? b - r : a + r) + r * Math.cos(t);
          const side = (i < 2 ? z - r : r - z) + r * Math.sin(t);
          points.push([x, y + crown * (1 - (side / z) ** 2), side]);
        }
      return points;
    }
    const rings = rows.map(loop);
    for (let j = 0; j < rings.length; j++) {
      const ring = rings[j],
        row = rows[j];
      for (let i = 0; i < ring.length; i++) {
        const l = (i + 1) % ring.length;
        if (j)
          patch(row[5], rings[j - 1][i], rings[j - 1][l], ring[l], ring[i]);
        if (j === 0 || j === rings.length - 1)
          for (const p of [
            ring[i],
            ring[l],
            [(row[1] + row[2]) / 2, row[0] + (row[6] || 0), 0],
          ])
            push(p, row[5]);
      }
    }
  }
  loft([
    [0.54, -1, 1.98, 0.899, 0.24, teak],
    [0.86, -0.96, 1.94, 0.887, 0.26, teak],
    [1.04, -0.94, 1.81, 0.85, 0.25, cream],
    [1.11, -0.93, 1.7, 0.846, 0.22, cream],
    [1.145, -0.93, 1.68, 0.846, 0.22, teak],
  ]);
  loft([
    [1.985, -1.29, 1.41, 0.927, 0.23, rubber],
    [2.015, -1.32, 1.44, 0.95, 0.25, trim],
    [2.08, -1.31, 1.435, 0.95, 0.25, cream],
    [2.12, -1.23, 1.355, 0.884, 0.21, cream, 0.048],
  ]);
  // One outward-facing pane per facet. The glass pass follows the interior.
  function windowPanel(a, b, c, d) {
    const lerp = (p, q, t) => p.map((x, i) => x + t * (q[i] - x));
    const point = (u, v) => lerp(lerp(a, b, u), lerp(d, c, u), v);
    // Both sides use consistent outward normals, so we can traverse the
    // two sheets back-to-front even with oblique views of a corner.
    const dir = new T.Vector3(...point(0.5, 0.5)).sub(
      new T.Vector3(0.2, 1.56, 0),
    );
    const norm = new T.Triangle(
      new T.Vector3(...a),
      new T.Vector3(...b),
      new T.Vector3(...c),
    ).getNormal(new T.Vector3());
    if (norm.dot(dir) > 0) patch(0x1d343a, a, b, c, d, 2);
    else patch(0x1d343a, d, c, b, a, 2);
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ])
      beam(rubber, p, q, 0.032);
    for (let k = 0; k < 4; k++) {
      const p = [
        point(0.034, 0.034),
        point(0.966, 0.034),
        point(0.966, 0.966),
        point(0.034, 0.966),
      ];
      beam(trim, p[k], p[(k + 1) % 4], 0.009);
    }
  }
  for (const z of [-1, 1]) {
    const P = (x) => [x, 1.148, 0.814 * z],
      Q = (x) => [x, 1.991, 0.738 * z];
    windowPanel(P(-0.922), P(0.025), Q(-0.045), Q(-0.965));
    windowPanel(P(0.025), P(1.43), Q(1.03), Q(-0.045));
    windowPanel(
      P(1.43),
      [1.637, 1.148, 0.59 * z],
      [1.213, 1.991, 0.52 * z],
      Q(1.03),
    );
    windowPanel(
      [1.637, 1.148, 0.59 * z],
      [1.637, 1.148, 0],
      [1.213, 1.991, 0],
      [1.213, 1.991, 0.52 * z],
    );
    windowPanel(
      P(-0.922),
      [-0.922, 1.148, 0.38 * z],
      [-0.965, 1.991, 0.38 * z],
      Q(-0.965),
    );
    // Follow the raked front pane. The rubber touches the glass, the
    // carrier sits above it and the pivot passes through the header.
    const screen = (y, lateral, gap) => [
      1.637 - ((y - 1.148) * 0.424) / 0.843 + gap,
      y,
      lateral * z,
    ];
    const pivot = screen(1.953, 0.346, 0.059);
    const joint = screen(1.38, 0.265, 0.044);
    beam(trim, screen(1.953, 0.346, -0.01), pivot, 0.03, true);
    part(new T.SphereGeometry(0.016, 8, 5), steel, ...pivot);
    beam(trim, pivot, joint, 0.013);
    beam(
      rubber,
      screen(1.33, 0.059, 0.008),
      screen(1.43, 0.471, 0.008),
      0.009,
      true,
    );
    beam(
      trim,
      screen(1.33, 0.059, 0.024),
      screen(1.43, 0.471, 0.024),
      0.011,
      true,
    );
    beam(trim, screen(1.38, 0.265, 0.019), joint, 0.022);
    part(new T.SphereGeometry(0.012, 8, 5), steel, ...joint);
    for (const x of [-0.965, 0.74])
      beam(steel, [x, 2.1, z * 0.73], [x, 2.219, z * 0.73], 0.017);
    beam(steel, [-0.965, 2.219, z * 0.73], [0.74, 2.219, z * 0.73], 0.018);
    pole(rubber, 0.83, 2.177, z * 0.77, 0.061, 0.071);
    pole(z > 0 ? 0x10a96d : 0xc9331a, 0.83, 2.232, z * 0.77, 0.053, 0.057, 3);
    // Horizontal rubbing strake, cabin trim and small portlights.
    beam(teak, [-0.84, 1.102, 0.85 * z], [1.48, 1.102, 0.85 * z], 0.024);
    for (const x of [-0.41, 1.01]) {
      part(
        new T.TorusGeometry(0.089, 0.013, 6, 26).scale(2.42, 0.746, 1),
        steel,
        x,
        0.966,
        z * 0.876,
      );
      part(
        new T.SphereGeometry(0.1, 18, 8).scale(2.18, 0.63, 0.19),
        0x273c43,
        x,
        0.966,
        z * 0.872,
      );
    }
    box(teak, -2.15, 0.715, 0.757 * z, 0.98, 0.285, 0.18);
    const cushion = new T.SphereGeometry(0.5, 16, 10).scale(0.574, 0.11, 0.265);
    part(cushion, cream, -1.906, 0.857, 0.727 * z);
    beam(steel, [-2.63, 0.795, 0.67 * z], [-2.613, 1.127, 0.67 * z], 0.018);
    beam(steel, [-2.613, 1.127, 0.67 * z], [-2.613, 1.127, 0], 0.017);
    // Tapered cabin pillars
    beam(cream, P(-0.92), Q(-0.965), 0.052);
    beam(rubber, P(1.43), Q(1.03), 0.044);
  }
  windowPanel(
    [-0.922, 1.148, -0.38],
    [-0.922, 1.148, 0.38],
    [-0.965, 1.991, 0.38],
    [-0.965, 1.991, -0.38],
  );
  beam(steel, [-0.962, 1.35, 0.306], [-0.968, 1.63, 0.306], 0.013);
  // Helm and seating visible through the glazing.
  box(0x29302f, 0.02, 1.151, 0, 1.81, 0.022, 1.48);
  box(0x323d40, 1.075, 1.24, 0, 0.51, 0.22, 1.27);
  box(0x1b2c2f, 1.032, 1.39, 0.31, 0.17, 0.17, 0.34);
  box(0x82bdaf, 0.94, 1.393, 0.31, 0.015, 0.118, 0.24, 3);
  part(
    new T.TorusGeometry(0.154, 0.014, 5, 20).rotateY(Math.PI * 0.5),
    trim,
    0.78,
    1.358,
    0.308,
  );
  beam(trim, [0.78, 1.358, 0.308], [0.97, 1.358, 0.308], 0.038);
  for (const angle of [-1.57, 0.32, Math.PI - 0.32])
    beam(
      steel,
      [0.79, 1.358, 0.308],
      [0.78, 1.358 + 0.154 * Math.sin(angle), 0.308 + 0.154 * Math.cos(angle)],
      0.009,
    );
  for (const z of [-0.39, 0.34]) {
    pole(trim, 0.074, 1.247, z, 0.052, 0.23);
    part(
      new T.SphereGeometry(0.5, 16, 10).scale(0.491, 0.132, 0.468),
      0xc5ac86,
      0.054,
      1.334,
      z,
    );
    part(
      new T.SphereGeometry(0.5, 16, 10)
        .scale(0.128, 0.483, 0.435)
        .rotateZ(0.132),
      0xe2d6c1,
      -0.156,
      1.532,
      z,
    );
    part(
      new T.SphereGeometry(0.5, 16, 10)
        .scale(0.122, 0.169, 0.341)
        .rotateZ(0.122),
      0xa79279,
      -0.172,
      1.729,
      z,
    );
  }
  pole(0xffcd85, 0.12, 1.969, 0, 0.14, 0.041, 3);
  // Cockpit seating, locker steps, forward hatch, skylight and aerial.
  loft([
    [0.546, -2.67, -2.18, 0.76, 0.097, teak],
    [0.796, -2.67, -2.18, 0.76, 0.097, teak],
    [0.811, -2.67, -2.18, 0.75, 0.103, rubber],
    [0.845, -2.667, -2.121, 0.792, 0.133, cream],
    [0.893, -2.656, -2.129, 0.773, 0.15, 0xd7d1ba, 0.013],
    [0.913, -2.626, -2.156, 0.748, 0.153, cream, 0.023],
  ]);
  loft([
    [0.901, -2.588, -2.474, 0.705, 0.054, 0x897761],
    [1.029, -2.605, -2.474, 0.739, 0.064, cream],
    [1.122, -2.599, -2.484, 0.729, 0.056, 0xd7d1ba],
    [1.149, -2.575, -2.501, 0.709, 0.035, cream, 0.013],
  ]);
  for (const z of [-0.39, 0, 0.39]) {
    beam(0xbdb7a5, [-2.473, 0.927, z], [-2.48, 1.107, z], 0.006);
    beam(
      0xbdb7a5,
      [-2.474, 0.938 - 0.022 * (z / 0.748) ** 2, z],
      [-2.16, 0.938 - 0.022 * (z / 0.748) ** 2, z],
      0.006,
    );
  }
  box(teak, -1.146, 0.664, 0, 0.28, 0.19, 0.78);
  loft([
    [0.63, 2.12, 2.72, 0.414, 0.105, cream],
    [0.921, 2.12, 2.72, 0.414, 0.105, cream],
    [0.953, 2.13, 2.71, 0.401, 0.1, trim],
    [0.974, 2.17, 2.67, 0.369, 0.09, 0x263e46],
  ]);
  loft([
    [2.133, -0.73, 0.125, 0.51, 0.1, trim],
    [2.19, -0.73, 0.125, 0.51, 0.1, trim],
    [2.21, -0.68, 0.075, 0.46, 0.085, 0x33474b],
  ]);
  // Line on the afterdeck. It lies on the same rising deck as the planks.
  const bight = [];
  for (let i = 0; i < 57; i++) {
    const a = (i * Math.PI) / 6;
    const r = 0.038 + 0.00271 * i,
      x = -2.936 + r * Math.cos(a);
    bight.push([
      x,
      0.562 + lift(x / 3.43) * 0.67,
      0.205 + 1.14 * r * Math.sin(a),
    ]);
  }
  line(
    0xcbb991,
    [
      ...bight,
      [-2.953, 0.59, -0.137],
      [-2.856, 0.634, -0.355],
      [-2.769, 0.827, -0.653],
      [-2.792, 0.911, -0.758],
    ],
    0.015,
    93,
  );
  cleat(-2.794, 0.853, -0.78);
  // Stem plate, roller and shank of the stowed anchor.
  loft([
    [0.695, 2.77, 3.239, 0.168, 0.045, teak],
    [1.013, 2.77, 3.203, 0.163, 0.044, cream],
    [1.028, 2.79, 3.207, 0.163, 0.046, steel],
  ]);
  cleat(2.921, 1.031, 0);
  beam(steel, [3.094, 1.095, 0], [3.624, 1.086, 0], 0.032);
  for (const side of [-1, 1]) {
    box(steel, 3.38, 1.1, 0.066 * side, 0.333, 0.077, 0.014);
    beam(steel, [3.635, 0.875, 0], [3.556, 0.98, 0.14 * side], 0.022);
    patch(
      steel,
      [3.513, 0.975, 0.14 * side],
      [3.601, 0.995, 0.188 * side],
      [3.662, 0.897, 0.049 * side],
      [3.62, 0.88, 0],
    );
  }
  beam(steel, [3.624, 1.086, 0], [3.64, 0.872, 0], 0.024);
  pole(trim, 0.46, 2.21, 0, 0.085, 0.16);
  beam(steel, [0.46, 2.22, 0], [0.28, 2.81, 0], 0.028);
  pole(rubber, 0.28, 2.823, 0, 0.069, 0.056);
  pole(0xffedcc, 0.28, 2.884, 0, 0.05, 0.077, 3);
  beam(trim, [-0.84, 2.177, 0.51], [-1.11, 3.124, 0.51], 0.009);
  // Lifebuoy clipped to the aft rail instead of sitting on the roof.
  for (let i = 0; i < 20; i++) {
    const a = (2 * Math.PI * i) / 20;
    part(
      new T.TorusGeometry(0.205, 0.046, 6, 3, Math.PI / 10)
        .rotateZ(a)
        .rotateY(Math.PI / 2),
      i % 5 === 0 ? cream : 0xc75322,
      -1.032,
      1.378,
      -0.548,
    );
  }
  return [geometry(false), geometry(true)];
}
