const { cos, sin, PI, pow, abs, max, exp } = Math;
export const ribs = 15;
export function section(fan, u, t) {
  const s = 2 * u - 1;
  let x, y, z;
  if (fan) {
    const a = 1.174 * s + 0.021 * sin(PI * s);
    const wave = -cos(2 * PI * u * ribs);
    const hinge = pow(abs(s), 12) * max(0, 1 - t / 0.32) ** 1.37;
    const d = 0.304 * cos(a) + Math.sqrt(0.483 ** 2 - (0.304 * sin(a)) ** 2);
    const rim =
      0.032 * (1 - t) + (d + 0.009 * wave + 0.006 * sin(13 * s + 2)) * t;
    x = sin(a) * rim + 0.143 * s * hinge;
    z = cos(a) * rim - 0.395 - 0.006 * hinge;
    const dome = pow(2.84 * (t + 0.18) * (1 - t), 0.7) * (1 - pow(abs(s), 2.6));
    y =
      0.012 +
      0.191 * dome * (1 - 0.59 * exp(-15 * t)) +
      (0.002 + 0.019 * pow(t, 0.68)) * (0.5 + 0.5 * wave) +
      0.013 * s * t +
      0.051 * s * s * exp(-8 * t);

    y += 0.005 * sin(4 * s + 3 * t) + 0.002 * wave;
  } else {
    const a = 2 * PI * u;
    x = 0.492 * t * sin(a) - 0.128 * (1 - t);
    z =
      0.331 * t * cos(a) * (1 - 0.16 * sin(a)) -
      0.151 * (1 - t) -
      0.034 * t * sin(a);
    y = 0.014 + 0.163 * pow(1 - t * t, 0.66) + t * 0.008 * sin(3 * a + 0.7);
  }

  return [x, y, z];
}

// An open valve rests on the crests, unlike a face-down shell that rests
// on its lip. Sample the contact zone of the outer surface in world space.
// This keeps the terrain from poking through a paper-thin upturned valve.
const samples = [false, true].map((fan) => {
  const points = [];
  if (fan) {
    for (let i = 2; i < ribs - 2; i++) {
      for (let t of [0.266, 0.432, 0.59])
        for (let d of [0.4, 0.6]) points.push(section(true, (i + d) / ribs, t));
    }
  } else {
    for (let i = 0; i < 32; i += 2)
      for (let t of [0.009, 0.12, 0.32]) points.push(section(false, i / 32, t));
  }
  return points;
});
export function highPoint(at, fan, x, z, w, turn, dx, dz) {
  const bias = x * 0.839 + z * 2.073 - Math.floor(x * 0.839 + z * 2.073);
  const aspect = 0.9 + 0.19 * ((bias * 3.1) % 1);
  const inflation = 0.91 + 0.19 * bias;
  const c = cos(turn),
    s = sin(turn);
  let h = -Infinity;
  for (const [a, b, d] of samples[+fan]) {
    const X = w * (-c * a - s * d * aspect);
    const Z = w * (-s * a + c * d * aspect);
    h = max(h, at(x + X, z + Z) - dx * X - dz * Z + w * b * inflation);
  }
  return h - w * ((fan ? 0.217 : 0.178) * inflation + 0.006);
}
