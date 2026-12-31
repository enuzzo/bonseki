// Two red footbridges for a canal, made of the pieces of src/props/bridges.
// The lacquered one is laid in bays along whatever arch the path describes: a
// bay leans like a parallelogram, so that its uprights stay upright and its
// ends meet the next one. The steel one is a single piece, and level.
const { abs, atan2, max, round } = Math;

const BAY = 1.7, // metres of deck in one piece
  HALF = 1.2, // the deck they were made for
  STEEL = 10.2,
  STRUT = 3;

// Point on the path at height u, w metres to its side.
const beside = (p, w, u = 0) => [p.x - w * p.dz, p.y + u, p.z + w * p.dx];

export const fits = (q, a, b, r) => {
  const span = q[b].at - q[a].at,
    turned = q[a].dx * q[b].dx + q[a].dz * q[b].dz;
  return abs(r - HALF) < 0.08 && turned > 0.9995 && span > 4 && span < 15;
};

export function lacquered(g, q, a, b, on) {
  const n = max(2, round((q[b].at - q[a].at) / BAY)),
    stop = Array.from({ length: n + 1 }, (_, i) =>
      on(q, a + ((b - a) * i) / n),
    );
  const out = HALF - 0.1;
  for (let i = 0; i < n; i++) {
    const p = stop[i],
      v = stop[i + 1];
    // Turned about, now and then, so that no plank comes back too soon.
    const [d, e] = i % 2 ? [p, v] : [v, p];
    g.bay("red_deck", beside(d, 0), beside(e, 0), BAY);
    g.bay("red_under", beside(d, 0), beside(e, 0), BAY);
    for (const [s, l, m] of [
      [1, p, v],
      [-1, v, p],
    ]) {
      g.bay("red_rail", beside(l, s * out), beside(m, s * out), BAY);
      g.bay(
        "red_girder",
        beside(l, s * (HALF + 0.02)),
        beside(m, s * (HALF + 0.02)),
        BAY,
      );
    }
  }
  for (const i of [0, n >> 1, n])
    for (const s of [-1, 1])
      g.object(
        "red_post",
        ...beside(stop[i], s * out),
        atan2(-stop[i].dz, stop[i].dx) + 1.7 * i + s,
        1,
        ((i * 5 + s + 1) % 7) / 6,
      );
  // Raking struts, seated in the walls.
  for (const [from, inland] of [
    [0.03, 1],
    [0.97, -1],
  ])
    for (const s of [-1, 1]) {
      const foot = on(q, a + (b - a) * from),
        head = on(q, a + (b - a) * (from + inland * 0.24));
      g.span(
        "red_strut",
        beside(foot, s * 0.8, -1.95),
        beside(head, s * 0.8, -0.36),
        STRUT,
      );
    }
  for (const [p, back] of [
    [stop[0], -1],
    [stop[n], 1],
  ])
    g.object(
      "red_approach",
      p.x + back * 0.22 * p.dx,
      p.y,
      p.z + back * 0.22 * p.dz,
      atan2(-p.dz, p.dx),
    );
}

export function steel(g, q, a, b, on) {
  const p = on(q, (a + b) / 2),
    turn = atan2(-p.dz, p.dx);
  g.object(
    "meguro_bridge",
    p.x,
    p.y,
    p.z,
    turn,
    1,
    0.5,
    (q[b].at - q[a].at) / STEEL,
  );
  for (const t of [0.09, 0.91]) {
    const m = on(q, a + (b - a) * t);
    g.object("meguro_barrier", m.x, m.y, m.z, turn);
  }
}

// The cables of the lanterns along the steel bridge, between its hangers.
export function hangers(q, a, b, on) {
  const out = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [p, v] = [i, i + 1].map((k) =>
        on(q, a + (b - a) * (0.18 + 0.16 * k)),
      );
      out.push([
        beside(p, s * (HALF + 0.24), 2.3),
        beside(v, s * (HALF + 0.24), 2.3),
      ]);
    }
  return out;
}
