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

const { sin, exp, PI, max, abs, min, floor } = Math;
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
    creak: 1.15,
    bowl: 0.51,
    gull: 0.92,
    tree: 0.42,
    field: 0.24,
    crackle: 0.34,
    canvas: 1.3,
    coo: 1.95,
    buzz: 0.86,
    duet: 1.25,
    rasp: 0.42,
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
  // One whistled note: `glide` gives its pitch in hertz, `breath` the air in it,
  // `lean` above 1 puts its weight late, below 1 early.
  function note(t0, long, glide, level, second, breath, lean) {
    const from = Math.round(hz * t0);
    let phase = 0;
    for (let i = 0; i < hz * long && from + i < channel.length; i++) {
      const u = i / hz / long;
      phase += (tau * glide(u, i / hz)) / hz;
      channel[from + i] +=
        level *
        (sin(phase) + second * sin(2 * phase) + breath * 2 * (rand() - 0.5)) *
        sin(PI * u ** lean) ** 1.5;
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
  } else if (kind === "bowl") {
    const f = 1260 * pitch;
    for (let j = 0; j < 2; j++) {
      const start = j * (0.035 + rand() * 0.11),
        g = j ? 0.18 + 0.4 * rand() : 1;
      mode(start, f, 0.039, g, 0.002, 0.04);
      mode(start + 0.001, f * 2.39, 0.025, g * 0.51, 0, 0.056);
      mode(start, f * 3.86, 0.008, g * 0.27, 0, 0.39);
    }
  } else if (kind === "creak") {
    // Two planks that hold and give. Each release is a tiny blow on the same
    // wood; how fast they follow each other is the voice of the creak.
    const long = length * (0.6 + 0.35 * rand()),
      slow = 34 + 38 * rand(),
      fast = slow * (1.35 + 0.9 * rand()),
      f = 310 * pitch,
      bend = 0.35 + 0.3 * rand();
    for (let t = 0.01; t < long;) {
      const u = t / long,
        hold = sin(PI * u ** bend) ** 1.4 * (0.7 + 0.3 * rand());
      mode(t, f, 0.011, 0.6 * hold, 0, 0.16);
      mode(t, f * 2.17, 0.007, 0.5 * hold, 0, 0.2);
      mode(t, f * 4.6, 0.003, 0.24 * hold, 0, 0.5);
      t += (0.94 + 0.12 * rand()) / (slow + (fast - slow) * sin(PI * u) ** 2);
    }
  } else if (kind === "tree" || kind === "field") {
    // Crickets of the Californian coast on a mild night. In the shrubs a tree
    // cricket: soft pure notes in a two and then threes. In the grass a field
    // cricket: higher, drier, all in a row. A pulse is one closing of the wings
    // and drops a little in pitch as they slow down.
    const tree = kind === "tree",
      n = tree ? [8, 8, 11, 8, 5, 11, 8][variant % 7] : 5 + (variant % 3),
      f = tree ? 2420 : 4480,
      step = tree ? 0.0275 : 0.026,
      long = tree ? 0.018 : 0.0135;
    let at = 0.004;
    for (let j = 0; j < n; j++) {
      const swell = min(1, 0.5 + 0.17 * j) * (0.93 + 0.07 * rand()),
        from = Math.round(at * hz);
      let phase = 0;
      for (let i = 0; i < long * hz; i++) {
        const u = i / hz / long;
        phase += (tau * f * (1.012 - 0.03 * u)) / hz;
        const v =
          sin(phase) +
          (tree ? 0.045 : 0.11) * sin(2 * phase + 0.7) +
          (tree ? 0.012 : 0.05) * sin(3 * phase);
        channel[from + i] +=
          swell * v * min(1, u / 0.28) ** 1.5 * min(1, (1 - u) / 0.42) ** 1.4;
      }
      at += step * (0.97 + 0.06 * rand());
      if (tree && j % 3 === 1 && j < n - 1) at += 0.013;
    }
  } else if (kind === "crackle") {
    // Resin and steam burst out of burning wood: dry ticks in a cluster, each on a
    // splinter of its own size, and under them the small thud of the log.
    const n = 2 + floor(7 * rand() ** 1.6);
    for (let j = 0; j < n; j++) {
      const t = 0.002 + 0.26 * rand() ** 1.8,
        big = rand() ** 2.5;
      mode(
        t,
        (1500 + 4600 * rand()) * (1 - 0.5 * big),
        0.0007 + 0.0032 * big,
        0.25 + big,
        -0.1,
        1.7,
        0.0002,
      );
    }
    mode(0.002, 260 * pitch, 0.008, 0.3, -0.2, 0.5);
  } else if (kind === "canvas") {
    // Sailcloth that fills, trembles and goes slack again: soft noise opened and
    // closed by the folds, with the slap of the hem when one lets go.
    const long = length * (0.6 + 0.36 * rand()),
      pace = 5 + 3.5 * rand();
    let a = 0,
      b = 0,
      deep = 0;
    for (let i = 0; i < hz * long && i < channel.length; i++) {
      const u = i / hz / long,
        beat = abs(sin(PI * pace * (i / hz) * (1 + 0.5 * u))) ** 1.7,
        k = (tau * (260 + 620 * beat)) / hz;
      a += k * (2 * rand() - 1 - a);
      b += k * (a - b);
      deep += 0.012 * (b - deep);
      channel[i] +=
        5 * (b - deep) * sin(PI * u ** 0.7) ** 1.6 * (0.25 + 0.75 * beat);
    }
    mode(
      long * (0.35 + 0.3 * rand()),
      170 * pitch,
      0.028,
      0.35,
      -0.25,
      1.1,
      0.004,
    );
  } else if (kind === "coo") {
    // The cuckoo of Isla del Coco, written down as a soft, sweet "kohh kohh kohh".
    const n = 3 + (variant % 3),
      f = 585 * (0.95 + 0.1 * rand());
    for (let j = 0; j < n; j++)
      note(
        0.01 + 0.335 * j,
        0.19,
        (u) => f * (1.03 - 0.07 * u - 0.006 * j),
        0.75 + 0.25 * sin((PI * j) / n),
        0.16,
        0.05,
        1.3,
      );
  } else if (kind === "buzz") {
    // Its finch: a rough "djirr", then a thin "tiew" that falls.
    const long = 0.3 + 0.12 * rand(),
      f = 4700 * (0.93 + 0.14 * rand()),
      rough = 82 + 26 * rand();
    note(
      0.005,
      long,
      (u, t) => f * (1 + 0.16 * sin(tau * rough * t) - 0.06 * u),
      0.6,
      0.1,
      0.22,
      0.8,
    );
    note(
      0.045 + long,
      0.17,
      (u) => f * (1.42 - 0.62 * u ** 0.7),
      0.85,
      0.06,
      0.02,
      1,
    );
  } else if (kind === "duet") {
    // Its flycatcher: she begins, he answers over her last note.
    const f = 3350 * (0.94 + 0.12 * rand());
    for (let j = 0; j < 3; j++)
      note(
        0.01 + 0.17 * j,
        0.12,
        (u) => f * (1 + 0.17 * sin(PI * u)),
        0.55,
        0.05,
        0.02,
        1,
      );
    for (let j = 0; j < 4 + (variant % 2); j++)
      note(
        0.44 + 0.14 * j,
        0.1,
        (u) => f * (1.3 - 0.05 * j - 0.19 * u),
        0.8,
        0.07,
        0.03,
        1,
      );
  } else if (kind === "rasp") {
    // A katydid in the leaves: a dry comb, drawn once or twice.
    const n = 9 + (variant % 3) * 2;
    for (let j = 0; j < n; j++)
      mode(
        0.006 + 0.0235 * j + (j > 5 ? 0.05 : 0),
        6900 * (0.98 + 0.04 * rand()),
        0.0022,
        0.5 + 0.06 * j,
        0,
        0.9,
        0.0012,
      );
  } else {
    // A gull. Noise in the pitch and amplitude, no note grid.
    const duration = 0.38 + 0.31 * rand(),
      f = 882 * pitch * (1 + rand() * 0.03),
      from = Math.round(0.005 * hz);
    let phase = 0,
      jitter = 0;
    for (let i = 0; i < hz * duration && from + i < channel.length; i++) {
      const u = i / hz / duration;
      jitter = 0.93 * jitter + 0.07 * (rand() - 0.5);
      phase +=
        (tau * f * (1 + 0.32 * sin(u * 4.4) - 0.08 * u + 0.13 * jitter)) / hz;
      const v = sin(phase) + 0.37 * sin(phase * 2.019) + 0.13 * (rand() - 0.5);
      channel[from + i] += v * sin(PI * u) ** 1.62 * exp(-0.51 * u);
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
