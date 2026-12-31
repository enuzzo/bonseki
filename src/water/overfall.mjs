import { plate } from "../land/plate.mjs";
import { meshHeight } from "../render/ground-ray.mjs";

const { sin, min, max, sqrt, hypot, ceil } = Math;

export function fallSeed({ x, z }) {
  return (Math.round(x * 100) * 389 + Math.round(z * 100) * 12691) >>> 0;
}
export function sequence(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function falling(f) {
  const height = f.y - f.footY;
  return (
    height >= 0.79 &&
    height >= 1.17 * hypot(f.footX - f.x, f.footZ - f.z) &&
    f.width >= 0.075
  );
}

export function reachOf(q) {
  return min(0.42, 0.09 + 0.093 * sqrt(q));
}

// The thin falling sheet starts on a nearly level apron. Its leading
// edge can lie a cell farther downstream on one bank than on the other.
// Use the actual diagonal of the displaced plane for this survey.
function sill(f, stage, lateral, length) {
  const { x, z, y, dx, dz } = f;
  const limit = min(0.65, 0.72 * length);
  let before = y;
  for (let d = 0.065; d <= limit; d += 0.065) {
    const current = stage(x + dx * d - dz * lateral, z + dz * d + dx * lateral);
    if (current <= y - 0.13) {
      const t = max(0, (before - y + 0.13) / (before - current));
      return min(limit, 0.245 + (d - 0.065 * (1 - t)) * 0.63);
    }
    before = current;
  }
  return limit;
}

// One span is divided according to the notches along its lip. Contiguous
// on the apron, neighbouring jets separate in free flight. Only the falling
// part accelerates vertically. Stream phase upstream uses distance / speed.
export function appendCurtain(
  { vertices, uv, stream, sheet, indices },
  f,
  heights,
  p = plate(),
) {
  const stage = meshHeight((k) => heights[4 * k], p);
  const { x, z, y, dx, dz, footX, footY, footZ, q, width } = f;
  const height = y - footY,
    length = hypot(footX - x, footZ - z);
  const duration = sqrt((2 * (height + 0.16)) / 9.81);
  const reach = reachOf(q),
    span = width * 0.86;
  const speed = max(0.55, Math.cbrt((9.81 * q) / width));
  const rows = min(36, ceil(10 + height * 4));
  const apron = 7;
  const random = sequence(fallSeed(f));
  const count = max(1, ceil(2.6 * span));
  const weights = Array.from({ length: count }, () => 0.48 + random());
  const total = weights.reduce((a, b) => a + b, 0);
  const phase = random() * 80;
  const jets = [];
  let left = -0.5 * span;
  for (let n = 0; n < count * 2; n++) {
    const thread = n >= count;
    const w = thread
      ? min(span * 0.16, 0.033 + random() * 0.063)
      : (weights[n] * span) / total;
    const center = thread ? span * (random() - 0.5) * 0.88 : left + w * 0.5;
    if (!thread) left += w;
    const start = vertices.length / 3,
      cols = thread ? 3 : max(7, ceil(w * 49));
    const offset = reach * (random() - 0.1);
    const drift = (random() - 0.5) * min(span * 0.19, 0.28);
    const vigor = 0.65 + random() * 0.72;

    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const across = center + (u - 0.5) * w;
      const fold =
        0.061 * sin(across * 13 + phase) + 0.019 * sin(across * 31 + phase * 2);
      // Adjacent streams share both banks all the way to take-off.
      const a = 0.95 * across;
      const lip =
        0.5 * sill(f, stage, a, length) +
        0.25 *
          (sill(f, stage, a + 0.14, length) + sill(f, stage, a - 0.14, length));
      const arc =
        0.016 * sin(8 * across + phase) + 0.008 * sin(19 * across + phase * 2);
      for (let j = -apron; j <= rows; j++) {
        const t = max(j / rows, 0);
        const run = 1 + min(j / apron, 0);
        const pull = min(1, t * 1.72);
        const split = pull * pull * (3 - 2 * pull);
        const contraction = 1 - split * (0.36 + 0.14 * sin(phase + n * 4.5));
        const lateral =
          (center + (u - 0.5) * w * contraction) * (0.95 + 0.18 * t * t) +
          drift * split;
        const d =
          lip * run -
          0.29 * (1 - run) +
          (length + reach - lip + offset) * t +
          fold * (0.54 * run + 0.46 * t);
        const flight = t * duration - ((1 - run) * (lip + 0.29)) / speed;
        vertices.push(
          x + dx * d - dz * lateral,
          y - 0.023 + (0.083 + arc) * run - (height + 0.16) * t * t,
          z + dz * d + dx * lateral,
        );
        if (!thread && j === rows && i === Math.round(cols * 0.5)) {
          jets.push({
            x: vertices[vertices.length - 3],
            z: vertices[vertices.length - 1],
            width: w * contraction * 1.13,
            force: vigor,
          });
        }
        uv.push(u, t);
        stream.push(phase + across, flight, dx, dz);
        sheet.push(thread ? 2 : run, vigor);
        if (i && j > -apron) {
          const k = start + i * (rows + apron + 1) + j + apron;
          const prev = k - rows - apron - 1;
          indices.push(prev - 1, k - 1, k, prev - 1, k, prev);
        }
      }
    }
  }
  return jets;
}

// Survey the plume only where the actual jet reaches water. A narrow
// thread carries too little discharge to launch a second crown.
export function appendSpray(
  { drops, launch, sizePhase, fans },
  f,
  jets,
  heights,
  bed,
  detail = 1,
  p = plate(),
) {
  const { dx, dz, q, y, footY } = f;
  const stage = meshHeight((k) => heights[4 * k], p);
  const height = y - footY;
  const kick = min(1.13, sqrt((q * height) / 4.5));
  const random = sequence(fallSeed(f) ^ 0x85e2d593);
  const shape = sequence(fallSeed(f) ^ 0x22b401e7);
  for (const jet of jets) {
    const { x, z, width, force } = jet;
    const level = stage(x, z);
    if (Math.abs(level - footY) > 0.3 || level <= bed(x, z) + 0.015) continue;
    appendFans(fans, f, jet, kick, stage, bed, shape, detail);
    const power = kick * force;
    const n = ceil((108 + 690 * width) * power * detail);
    for (let i = 0; i < n; i++) {
      const mist = i % 34 === 0;
      const foam = !mist && i % 5 < 2;
      const across = (random() - 0.5) * width;
      const along = (random() - 0.31) * min(0.18, width * 0.98);
      const ox = x + dx * along - dz * across;
      const oz = z + dz * along + dx * across;
      const oy = stage(ox, oz);
      if (oy <= bed(ox, oz) + 0.006 || Math.abs(oy - level) > 0.15) continue;
      const turn = (random() - 0.5) * 4.57;
      const up = mist
        ? 0.13 + 0.32 * random()
        : sqrt(power) *
          (foam ? 0.65 + 1.15 * random() : 0.87 + 2.42 * random() ** 1.62);
      const speed =
        (0.36 + 1.62 * random()) * sqrt(kick) * (mist ? 0.26 : foam ? 0.74 : 1);
      const vx = (dx * Math.cos(turn) - dz * sin(turn)) * speed;
      const vz = (dz * Math.cos(turn) + dx * sin(turn)) * speed;
      let period = mist ? 0.36 + 0.57 * random() : (2 * up) / 9.81;
      const size = mist
        ? 0.13 + 0.33 * random()
        : foam
          ? 0.009 + 0.013 * random() ** 1.9
          : 0.003 + 0.009 * random() ** 2;
      if (!mist) {
        // The receiving pool can slope. Re-evaluate the endpoint after
        // correcting flight time for the difference in surface height.
        const first = stage(ox + period * vx, oz + period * vz);
        const reserve = up * up + 19.62 * (oy - first);
        if (reserve <= 0) continue;
        period = (up + sqrt(reserve)) / 9.81;
        const tx = ox + period * vx,
          tz = oz + period * vz;
        const water = stage(tx, tz);
        if (
          water <= bed(tx, tz) + 0.004 ||
          Math.abs(water - first) > 0.043 ||
          Math.abs(water - oy) > 0.24
        )
          continue;
      }
      drops.push(ox, oy, oz);
      launch.push(vx, up, vz, period);
      sizePhase.push(size, random());
    }
  }
}

// Short, laterally torn sheets leave the plunge in several directions.
// Lay them out once per survey. Coordinates along an arc are fractions
// of its ballistic flight, not the height of a vertical billboard.
function appendFans(
  { origins, arcs, uv, crest, indices },
  f,
  jet,
  kick,
  water,
  bed,
  random,
  detail,
) {
  const { dx, dz } = f;
  const { x, z, width, force } = jet;
  const power = Math.min(1.3, kick * force);
  const columns = max(7, ceil(24 * detail)),
    rows = max(5, ceil(14 * detail));
  const root = water(x, z);
  const lobes = ceil(2 + 4 * width);
  for (let fan = 0; fan < lobes; fan++) {
    const seed = random() * 61;
    const spread = 0.61 + 0.67 * random();
    const aim = ((fan + random()) / lobes - 0.5) * 4.6;
    const up = (1.45 + 0.92 * random()) * sqrt(power);
    const out = (0.57 + 0.56 * random()) * sqrt(power);
    const side = (random() - 0.5) * width * 0.72;
    const size = 0.41 + 0.28 * random();
    const start = origins.length / 3;
    let active = false;
    for (let i = 0; i <= columns; i++) {
      const u = i / columns;
      const s = u - 0.5;
      const ox = x - dz * (side + s * width * size),
        oz = z + dx * (side + s * width * size);
      const angle = aim + spread * s;
      const speed =
        out *
        (0.91 + 0.086 * sin(9 * u + seed) + 0.042 * sin(17 * u + seed * 3));
      const vx = (dx * Math.cos(angle) - dz * sin(angle)) * speed;
      const vz = (dz * Math.cos(angle) + dx * sin(angle)) * speed;
      const tip = 0.75 + 0.13 * sin(u * 11 + seed) + 0.075 * sin(u * 19 - seed);
      const vy = up * (0.21 + tip * (1 - s * s * 1.12));
      const period = (2 * vy) / 9.81;
      const tx = ox + period * vx,
        tz = oz + period * vz;
      const land = water(tx, tz);
      const wet =
        land > bed(tx, tz) + 0.01 &&
        Math.abs(land - root) < 0.27 &&
        root > bed(ox, oz);
      for (let j = 0; j <= rows; j++) {
        origins.push(ox, root, oz);
        arcs.push(vx, vy, vz, period);
        uv.push(u, j / rows);
        crest.push(seed, land - root);
        if (i && j && wet && active) {
          const k = start + i * (rows + 1) + j,
            prev = k - rows - 1;
          indices.push(prev - 1, k - 1, k, prev - 1, k, prev);
        }
      }
      active = wet;
    }
  }
}
