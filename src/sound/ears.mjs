// The ears are the camera. Every sound of a place reaches them from the point
// where it is made: near or far, left or right, in front or behind a house.
// Pure numbers, so that all of it is tested without a browser.
const { cos, sin, sqrt, hypot, max, min, exp, PI } = Math;

export function ears({ eye, target }) {
  let fx = target[0] - eye[0],
    fy = target[1] - eye[1],
    fz = target[2] - eye[2];
  const l = hypot(fx, fy, fz) || 1;
  fx /= l;
  fy /= l;
  fz /= l;
  // Right is forward x up. Looking straight down there is none: keep east.
  const r = hypot(fx, fz);
  return {
    x: eye[0],
    y: eye[1],
    z: eye[2],
    fx,
    fy,
    fz,
    rx: r > 1e-4 ? -fz / r : 1,
    rz: r > 1e-4 ? fx / r : 0,
  };
}

// How a source loses strength. `near` is the distance at which it is as loud as
// written; `roll` the exponent beyond it: 1 for a point (6 dB every doubling),
// 0.75 for a stretch of water or a row of trees, 0.5 for an endless line.
export const fade = (d, near, roll) => (near / max(near, d)) ** roll;

// `clear` is 1 in the open and 0 behind a building: less of everything, and
// first of all less treble. `wide` is the radius of the source; inside it a
// sound has no side.
export function heard(ear, p, clear = 1) {
  const dx = p.x - ear.x,
    dy = p.y - ear.y,
    dz = p.z - ear.z,
    d = hypot(dx, dy, dz);
  const open = d / (d + (p.wide ?? 0.5)) / (d || 1);
  const side = (dx * ear.rx + dz * ear.rz) * open,
    front = (dx * ear.fx + dy * ear.fy + dz * ear.fz) * open;
  const gain = fade(d, p.near, p.roll ?? 1) * (0.4 + 0.6 * clear);
  const angle = (0.92 * side + 1) * PI * 0.25;
  const air = 1500 + 16500 * exp(-d / 95);
  return {
    distance: d,
    gain,
    left: cos(angle),
    right: sin(angle),
    // The far ear hears it up to 0.6 ms later.
    late: 0.0006 * side,
    tone:
      min(p.bright ?? 18000, air) *
      (front < 0 ? 1 + 0.45 * front : 1) *
      (0.12 + 0.88 * clear),
    // Distance takes less from what the walls send back than from the voice.
    echo: sqrt(gain),
  };
}

// The straight line from a source to the ears against every building, in the
// building's own axes, roofs included: from above nothing is hidden.
export function clearTo(ear, p, houses) {
  for (const { box, top } of houses) {
    if (box === p.box || box.covers(ear.x, ear.z) || box.covers(p.x, p.z))
      continue;
    const [u, v] = box.local(ear.x, ear.z),
      [x, z] = box.local(p.x, p.z);
    let lo = 0,
      hi = 1;
    for (const [a, b, r] of [
      [u, x, box.a],
      [v, z, box.b],
    ]) {
      if (Math.abs(b - a) < 1e-6) {
        if (Math.abs(a) > r) hi = -1;
      } else {
        const l = (-r - a) / (b - a),
          h = (r - a) / (b - a);
        lo = max(lo, min(l, h));
        hi = min(hi, max(l, h));
      }
    }
    if (lo < hi && ear.y + (p.y - ear.y) * ((lo + hi) / 2) < top) return 0;
  }
  return 1;
}

// A bank, a wood or a row of roofs is long. It is heard from at most four
// points, the strongest of each quarter of the horizon, that share the level
// of the strongest: being surrounded does not make water louder.
export function around(ear, points, how, reach = 260) {
  const best = [];
  let most = 0,
    sum = 0;
  for (const p of points) {
    const dx = p.x - ear.x,
      dz = p.z - ear.z,
      d = hypot(dx, p.y - ear.y, dz);
    if (d > reach) continue;
    const g = fade(d, how.near, how.roll) * (p.strength ?? 1);
    const q = (dx + dz > 0 ? 1 : 0) + (dx - dz > 0 ? 2 : 0);
    if (!best[q] || best[q].g < g) best[q] = { q, g, p };
  }
  for (const b of best)
    if (b) {
      most = max(most, b.g);
      sum += b.g * b.g;
    }
  return best
    .filter(Boolean)
    .map(({ q, p }) => ({ ...p, q, share: most / sqrt(sum) }));
}
