// Five waterline samples in vessel coordinates. Damped response per axis.
export function hullMotion() {
  const pos = [0, 0, 0],
    vel = [0, 0, 0],
    freq = [8.2, 6.3, 4.1],
    damping = [0.6, 0.52, 0.42];
  let prev = null,
    origin = null;
  return (stream, mooring, dt, x, z, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    const at = (f, r) =>
      stream ? stream.height(x + c * f - s * r, z + s * f + c * r) : 0;
    const b = at(2.35, 0),
      t = at(-2.35, 0),
      l = at(0, -0.96),
      r = at(0, 0.96);
    const target = [
      (2 * at(0, 0) + b + t + l + r) / 6,
      (b - t) / 4.7,
      (r - l) / 1.92,
    ];
    if (stream !== prev || mooring !== origin) {
      prev = stream;
      origin = mooring;
      vel.fill(0);
      for (let i = 0; i < 3; i++) pos[i] = target[i];
    }
    const steps = Math.max(1, Math.ceil(dt * 100)),
      step = dt / steps;
    for (let n = 0; n < steps; n++)
      for (let i = 0; i < 3; i++) {
        const w = freq[i];
        vel[i] +=
          step * w * (w * (target[i] - pos[i]) - 2 * damping[i] * vel[i]);
        pos[i] += step * vel[i];
      }
    return pos;
  };
}
