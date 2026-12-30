// Short, inharmonic resonances. All buffers are generated on the device.
// A size variation changes the pitch of all modes of the same object.
export function noise(seed) {
  let x = seed || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

const { sin, exp, PI, log, max, abs, min } = Math;
const tau = 2 * PI;
export function gesture(context, kind, variant) {
  const rand = noise(
    Math.imul(variant + 2, 608219) ^ Math.imul(kind.charCodeAt(1), 286781),
  );
  for (let i = 0; i < 5; i++) rand();
  const hz = context.sampleRate;
  const length = {
    drop: 0.107,
    awning: 0.16,
    ripple: 0.37,
    shingle: 0.29,
    wood: 0.44,
    bowl: 0.51,
    finch: 0.67,
    gull: 0.92,
    cricket: 0.75,
  }[kind];
  const buffer = context.createBuffer(1, Math.ceil(hz * length), hz);
  const channel = buffer.getChannelData(0);
  // A damped resonator with a fast leading edge. Bubbles chirp up as
  // they detach. Raindrops that strike fabric produce a duller tap.
  function mode(t0, f, decay, level, sweep = 0, grain = 0, attack = 0.0006) {
    let phase = 0;
    for (let i = Math.round(hz * t0); i < channel.length; i++) {
      const t = i / hz - t0;
      if (t > decay * 9 + 0.01) break;
      phase += (tau * f * (1 + sweep * (1 - exp(-t / decay)))) / hz;
      const p = sin(phase) + grain * (rand() - 0.5);
      channel[i] += p * level * exp(-t / decay) * min(1, max(0, t / attack));
    }
  }
  const pitch = 0.82 + 0.4 * rand();
  if (kind === "drop") {
    const f = (750 + rand() ** 2 * 3270) * pitch;
    mode(0, f, 0.007 + rand() * 0.009, 1, 0.46, 0.21);
    mode(0.002, 1.86 * f, 0.004, 0.32, -0.15);
  } else if (kind === "awning") {
    const f = pitch * (340 + rand() * 380);
    mode(0, f, 0.011, 0.64, -0.25, 1.36);
    mode(0.001, 2.52 * f, 0.008, 0.34, 0.1, 0.76);
    mode(0.004, f * 0.63, 0.019, 0.52, -0.17);
  } else if (kind === "ripple" || kind === "shingle") {
    const stones = kind === "shingle";
    for (let j = 0; j < (stones ? 35 : 13); j++) {
      const t = rand() ** 1.7 * 0.197;
      const f = stones ? 640 + rand() * 2490 : 190 + rand() ** 2 * 1270;
      mode(
        t,
        f * pitch,
        (stones ? 0.0026 : 0.006) + 0.006 * rand(),
        (0.15 + rand()) * exp(-6 * t),
        stones ? -0.03 : 0.43,
        stones ? 1.24 : 0.21,
      );
    }
    if (!stones) mode(0.012, 152 * pitch, 0.033, 0.42, 0.26, 0.23, 0.012);
  } else if (kind === "wood" || kind === "bowl") {
    const wood = kind === "wood";
    const f = (wood ? 163 : 1260) * pitch;
    for (let j = 0; j < 2; j++) {
      const start = j * (0.035 + rand() * 0.11),
        g = j ? 0.18 + 0.4 * rand() : 1;
      mode(start, f, 0.039, g, 0.002, 0.04);
      mode(start + 0.001, f * 2.39, 0.025, g * 0.51, 0, 0.056);
      mode(start, f * 3.86, 0.008, g * 0.27, 0, 0.39);
      if (wood) mode(start + 0.005, f * 0.67, 0.049, g * 0.55, -0.16, 0.19);
    }
  } else {
    // Natural calls. Noise in the pitch and amplitude, no note grid.
    const bird = kind === "finch",
      sea = kind === "gull";
    const n = bird ? 2 + (variant % 3) : sea ? 1 : 6 + (variant % 5);
    const base = (bird ? 3180 : sea ? 882 : 5160) * pitch;
    let start = 0.005;
    for (let j = 0; j < n; j++) {
      const duration = bird
        ? 0.048 + 0.048 * rand()
        : sea
          ? 0.38 + 0.31 * rand()
          : 0.026 + 0.01 * rand();
      const f = base * (1 + rand() * (bird ? 0.28 : 0.03));
      let phase = 0,
        jitter = 0;
      for (let i = 0; i < hz * duration; i++) {
        const t = i / hz,
          u = t / duration;
        const k = Math.round(start * hz) + i;
        if (k >= channel.length) break;
        jitter = 0.93 * jitter + 0.07 * (rand() - 0.5);
        const slide = sea
          ? 0.32 * sin(u * 4.4) - 0.08 * u
          : bird
            ? 0.17 * sin(u * 5.2) + 0.066 * sin(105 * t)
            : 0.013 * sin(t * 155);
        phase += (tau * f * (1 + slide + 0.13 * jitter)) / hz;
        const v =
          sin(phase) +
          (sea ? 0.37 : 0.062) * sin(phase * 2.019) +
          0.13 * (rand() - 0.5);
        channel[k] += v * sin(PI * u) ** 1.62 * exp(-0.51 * u);
      }
      start += duration + (bird ? 0.024 + 0.06 * rand() : 0.019);
    }
  }
  let peak = 0;
  for (let i = 0; i < channel.length; i++) {
    channel[i] *= min(1, (channel.length - 1 - i) / (0.012 * hz));
    peak = max(peak, abs(channel[i]));
  }
  for (let i = 0; i < channel.length; i++) channel[i] /= peak || 1;
  return buffer;
}

// The wait until a particular event is measured in units of its rate.
// A gust changes the wait. Changing the camera does not restart the pattern.
export function grains(ctx, seed) {
  const buffers = new Map(),
    clock = new Map();
  return function emit(kind, start, dt, rate, level, side, scatter, play) {
    if (rate <= 0 || level <= 0.00005) return;
    if (!clock.has(kind)) {
      const rand = noise(
        (seed | 0) ^
          Math.imul(kind.charCodeAt(1) + kind.charCodeAt(0) * 256, 61099),
      );
      clock.set(kind, { rand, left: -log(1 - rand()), last: -1 });
    }
    const timer = clock.get(kind),
      { rand } = timer;
    const total = dt * rate;
    while (timer.left < total) {
      const offset = timer.left / rate;
      const pick = (timer.last + 1 + Math.floor(rand() * 6)) % 7;
      timer.last = pick;
      const key = kind + pick;
      if (!buffers.has(key)) buffers.set(key, gesture(ctx, kind, pick));
      play(
        buffers.get(key),
        start + offset,
        (0.5 + 0.5 * rand()) * level,
        min(0.97, max(-0.97, side + (rand() - 0.5) * scatter)),
        0.9 + rand() * 0.2,
      );
      timer.left += 0.07 - log(1 - rand());
    }
    timer.left -= total;
  };
}
