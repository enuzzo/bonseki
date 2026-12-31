import { plate } from "../land/plate.mjs";
// Surface relief carried by local stream velocity. Fields are sampled in metres.
// Two overlapping backtraces bound the distortion in a sheared velocity field.
// Changing source tiles each interval prevents a visible reset and repetition.
const dt = 5 / 64;
export function surfaceWriter(flow, seed = 1, p = plate()) {
  const { nx: side } = p;
  // Noise per metre, stepped from node to node.
  const grain = (0.043 * p.pitch) / 0.4;
  const grid = new Float32Array(256 * 256);
  let rng = seed;
  for (let i = 0; i < grid.length; i++) {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
    grid[i] = rng / 2147483648 - 1;
  }
  function noise(x, z) {
    const u = Math.floor(x),
      v = Math.floor(z);
    let a = x - u,
      b = z - v;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const p = (v & 255) * 256,
      q = ((v + 1) & 255) * 256;
    return (
      (1 - b) *
        ((1 - a) * grid[p + (u & 255)] + a * grid[p + ((u + 1) & 255)]) +
      b * ((1 - a) * grid[q + (u & 255)] + a * grid[q + ((u + 1) & 255)])
    );
  }
  const N = p.size,
    weights = new Float32Array(N),
    area = new Float32Array(N),
    ids = [];
  const jitter = new Float32Array(N);
  let total = 0;
  for (let i = 0; i < N; i++) {
    const j = i * 4,
      depth = flow[j + 3];
    if (depth <= 0) continue;
    const mag = Math.hypot(flow[j], flow[j + 1]);
    if (mag < 0.001) continue;
    ids.push(i);
    weights[i] =
      Math.min(1, depth * 0.44) * Math.min(1.38, 1.05 * Math.pow(mag, 0.72));
    area[i] =
      (i % side === 0 || i % side === side - 1 ? 0.5 : 1) *
      (i < side || i >= N - side ? 0.5 : 1);
    total += area[i] * weights[i];
    jitter[i] = noise((i % side) * grain, Math.floor(i / side) * grain) * 0.32;
  }

  function field(x, z, k) {
    return (
      0.77 * noise(x * 0.33 + 17 * k, z * 0.49 + 51 * k) +
      0.33 * noise(x * 0.88 + 37 * k + 12, z * 1.04 + 9 * k)
    );
  }
  function write(clock, slot, data) {
    let sum = 0;
    for (let ii = 0; ii < ids.length; ii++) {
      const i = ids[ii],
        j = 4 * i,
        x = p.x(i % side),
        z = p.z(Math.floor(i / side));
      const t = clock / 2.34 + jitter[i],
        k = Math.floor(t),
        a = t - k;
      const u = flow[j] * 2.34,
        v = flow[j + 1] * 2.34;
      const A = field(x - a * u, z - a * v, k);
      const B = field(x + (1 - a) * u, z + (1 - a) * v, k + 1);
      const w = a * a * (3 - 2 * a);
      const h = weights[i] * (A * (1 - w) + B * w);
      data[j + slot] = h;
      sum += h * area[i];
    }
    const mean = total ? sum / total : 0;
    for (let ii = 0; ii < ids.length; ii++) {
      const i = ids[ii];
      data[4 * i + slot] -= mean * weights[i];
    }
  }
  // Four spatial samples in RGBA, sharing the endpoint with the next batch.
  return (batch, data = new Float32Array(N * 4)) => {
    for (let i = 0; i < 4; i++) write((3 * batch + i) * dt, i, data);
    return { batch, data };
  };
}

export function riverReader(fetch, p = plate()) {
  const { nx: side, density } = p;
  const edgeX = side - 1.0001,
    edgeZ = p.nz - 1.0001;
  let active,
    next,
    requested = -1;
  const weights = new Float32Array(4);
  function accept(frame) {
    next = frame;
    requested = frame.batch;
  }
  function advance(clock) {
    const wanted = Math.floor(clock / (3 * dt));
    let recycle,
      changed = false;
    if (next && next.batch <= wanted) {
      recycle = active?.data;
      active = next;
      next = null;
      changed = true;
    }
    // One outstanding request. No work is queued for a background tab.
    if (!next && requested === (active?.batch ?? -1)) {
      requested = Math.max(wanted, requested + 1);
      const sync = fetch(requested, recycle);
      if (sync) {
        if (!active || active.batch !== wanted) {
          active = sync;
          changed = true;
        } else next = sync;
      }
    }
    const t = active
      ? Math.min(3, Math.max(0, clock / dt - 3 * active.batch))
      : 0;
    const slot = Math.min(2, Math.floor(t)),
      mix = t - slot;
    weights.fill(0);
    weights[slot] = 1 - mix;
    weights[slot + 1] = mix;
    return { changed, weights, data: active?.data };
  }
  function height(x, z) {
    if (!active) return 0;
    const px = Math.min(edgeX, Math.max(0, (side - 1) / 2 + x * density)),
      pz = Math.min(edgeZ, Math.max(0, (p.nz - 1) / 2 + z * density));
    const a = Math.floor(px),
      b = Math.floor(pz),
      u = px - a,
      v = pz - b;
    const data = active.data;
    const sample = (i) =>
      data[4 * i] * weights[0] +
      data[4 * i + 1] * weights[1] +
      data[4 * i + 2] * weights[2] +
      data[4 * i + 3] * weights[3];
    const i = a + side * b;
    return (
      (1 - v) * ((1 - u) * sample(i) + u * sample(i + 1)) +
      v * ((1 - u) * sample(i + side) + u * sample(i + side + 1))
    );
  }
  return { advance, height, accept };
}
// Synchronous sampler for numeric tests and offline analysis.
export function riverSurface(flow, seed, p = plate()) {
  const writer = surfaceWriter(flow, seed, p);
  let reader = riverReader(writer, p),
    previous = -1;
  return {
    height: (x, z) => reader.height(x, z),
    advance(clock) {
      if (clock < previous || clock - previous > dt * 3)
        reader = riverReader(writer, p);
      previous = clock;
      return reader.advance(clock);
    },
  };
}
