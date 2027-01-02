// A cave cut into a hillside by the sea. The height grid keeps the floor: sea bed,
// ledges and the beach at the back. The hill over it becomes a roof of its own
// (`lid`), and the vault in between is a curved surface that scans are laid on.
//
// [x, z, turn, width, depth, height]: the middle of the mouth, the way it runs
// into the hill in degrees from -z towards +x, and its size in metres.
const { abs, cos, hypot, max, min, sin, sqrt, PI } = Math;
const step = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function caveFrame([x0, z0, turn, width, depth, height]) {
  const e = (turn * PI) / 180,
    ux = sin(e),
    uz = -cos(e);
  // Metres inwards from the mouth and metres to the right of the axis.
  const local = (x, z) => [
    (x - x0) * ux + (z - z0) * uz,
    -(x - x0) * uz + (z - z0) * ux,
  ];
  const world = (a, b) => [x0 + a * ux - b * uz, z0 + a * uz + b * ux];
  // Half the width: a little narrower at the mouth, round at the back.
  const half = (a) => {
    const t = max(0, a / depth);
    return t >= 1
      ? 0
      : (width / 2) *
          (0.9 + 0.22 * sin(PI * min(1, 1.5 * t))) *
          sqrt(1 - t ** 5);
  };
  // The middle of the vault leans to one side, as in real sea caves.
  const ridge = (a) => 0.14 * width * (1 - a / depth);
  const crown = (a) => {
    const t = min(1, max(0, a / depth));
    return height * (1 - 0.45 * t * t) * sqrt(1 - t ** 6);
  };
  const vault = (a, b) => {
    const w = half(a);
    if (abs(b) >= w || w === 0) return -Infinity;
    const r = ridge(a),
      q = b > r ? (b - r) / (w - r) : (r - b) / (w + r);
    return crown(a) * (1 - q ** 2.6) ** 0.55;
  };
  // Water in the middle, a ledge to stand on along both sides, sand at the end.
  const floor = (a, b) => {
    const t = a / depth,
      w = half(a) || 1;
    const bed = -2.6 + 1.1 * max(0, t) + 3.6 * step(0.52, 0.86, t);
    const channel = 0.42 * (width / 2) * (1 - 0.15 * t);
    const ledge = 1.05 + 0.25 * sin(a * 0.9 + b);
    const side = step(channel, channel + 1.1, abs(b + 0.06 * width));
    return max(bed, bed + (ledge - bed) * side * step(0.02, 0.16, t));
  };
  return {
    x0,
    z0,
    ux,
    uz,
    width,
    depth,
    height,
    local,
    world,
    half,
    crown,
    vault,
    floor,
    ridge,
  };
}

const known = new WeakMap();
export function cavesOf(s) {
  if (!s.caves?.length) return null;
  let list = known.get(s.caves);
  if (!list) known.set(s.caves, (list = s.caves.map(caveFrame)));
  return list;
}

// The ground with its caves: under a vault only the floor is left.
export function bored(s, x, z, hill) {
  const caves = cavesOf(s);
  if (!caves) return hill;
  for (const c of caves) {
    const [a, b] = c.local(x, z);
    if (a < -6 || a > c.depth || abs(b) > c.width) continue;
    if (a < 0) {
      // Before the mouth the sea has cleared its way.
      const w = c.half(0) * (1 + 0.1 * a);
      if (abs(b) < w)
        hill = min(hill, c.floor(0, b) + step(w - 1.5, w, abs(b)) * 3);
      continue;
    }
    if (abs(b) < c.half(a)) return min(hill, c.floor(a, b));
  }
  return hill;
}
// Metres of rock between the vault and the hill, and how deep inside a point is.
export function inCave(s, x, z) {
  for (const c of cavesOf(s) ?? []) {
    const [a, b] = c.local(x, z);
    if (a > 0 && a < c.depth && abs(b) < c.half(a))
      return { cave: c, a, b, vault: c.vault(a, b) };
  }
  return null;
}

// The roof: nodes of the height grid over the vault, with the height of the hill
// before it was cut, or of the brow where the hill is lower than the cave. Plants
// stand on it, the sea does not see it.
const CRUST = 1.7;
export const roofOver = (s, hillside) => {
  const caves = cavesOf(s) ?? [];
  return (x, z) => {
    let y = hillside(s, x, z);
    for (const c of caves) {
      const [a, b] = c.local(x, z),
        v = a > 0 && a < c.depth ? c.vault(a, b) : -Infinity;
      // Full at the mouth, it runs out where the hill is thick enough.
      if (v > 0) y = max(y, v + CRUST - 0.4 * min(1, max(0, (v - y) / 6)));
    }
    return y;
  };
};
export function lidOf(s, p, hillside) {
  const caves = cavesOf(s);
  if (!caves) return null;
  const over = roofOver(s, hillside),
    top = new Map(),
    cells = new Set();
  const hill = (k) => {
    let y = top.get(k);
    if (y === undefined) {
      y = over(p.x(k % p.nx), p.z(Math.floor(k / p.nx)));
      top.set(k, y);
    }
    return y;
  };
  for (const c of caves) {
    const r = hypot(c.depth, c.width);
    for (let j = 1; j < p.nz - 1; j++) {
      const z = p.z(j);
      if (abs(z - c.z0) > r) continue;
      for (let i = 1; i < p.nx - 1; i++) {
        const [a, b] = c.local(p.x(i), z);
        if (a <= 0 || a >= c.depth || abs(b) >= c.half(a)) continue;
        const k = j * p.nx + i;
        for (const n of [k, k - 1, k - p.nx, k - p.nx - 1])
          // Nothing hangs before the mouth.
          if (
            [n, n + 1, n + p.nx, n + p.nx + 1].every(
              (m) => c.local(p.x(m % p.nx), p.z(Math.floor(m / p.nx)))[0] > 0,
            )
          )
            cells.add(n);
      }
    }
  }
  for (const n of cells)
    for (const k of [n, n + 1, n + p.nx, n + p.nx + 1]) hill(k);
  return { top, cells };
}

// The vault as a grid of `along` by `round` points, from the foot of one wall over
// the crown to the foot of the other. `into` is how far it stands inside the cut.
// Where the hill comes down to it, it stays below the ground.
export function shell(c, hill, along = 40, round = 48, into = -1) {
  const P = [],
    I = [];
  for (let i = 0; i <= along; i++) {
    // Close together at the back, where the wall turns.
    const a =
        0.12 * c.depth + 0.9 * c.depth * sin((PI / 2) * (i / along)) * 0.985,
      w = max(0.05, c.half(a) - into),
      r = c.ridge(a) * (w / (c.half(a) || 1));
    for (let j = 0; j <= round; j++) {
      const t = (j - 1) / (round - 2),
        q = -cos(PI * min(1, max(0, t)));
      const b = q > 0 ? r + q * (w - r) : r + q * (w + r);
      const [x, z] = c.world(a, b);
      const y =
        j === 0 || j === round
          ? -4
          : max(
              -4,
              min(
                hill(x, z) - 0.3,
                c.crown(a) * (1 - abs(q) ** 2.6) ** 0.55 - into,
              ),
            );
      P.push(x, y, z);
    }
  }
  const n = round + 1;
  for (let i = 0; i < along; i++)
    for (let j = 0; j < round; j++) {
      const k = i * n + j;
      I.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
    }
  return { position: new Float32Array(P), index: new Uint32Array(I) };
}
