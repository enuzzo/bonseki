import { noise, grains } from "./acoustic-gestures.mjs";

const { sin, cos, PI, exp, max, min, sqrt } = Math;
const step = 0.105;

// Only one short stereo buffer. Each layer has its own speed, phase,
// bandwidth and slowly drifting centre. The water and air envelopes are
// independent of the display refresh rate.
function air(ctx, random) {
  const b = ctx.createBuffer(
    2,
    Math.round(4.137 * ctx.sampleRate),
    ctx.sampleRate,
  );
  for (let c = 0; c < 2; c++) {
    const a = b.getChannelData(c);
    for (let i = 0; i < a.length; i++) a[i] = 2 * random() - 1;
  }
  return b;
}

function filter(ctx, type, hz, q) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  f.Q.value = q;
  return f;
}
function gain(ctx, value) {
  const g = ctx.createGain();
  g.gain.value = value;
  return g;
}

export function soundscape(ctx, seed) {
  const random = noise(Math.imul(seed + 637, 73183)),
    start = ctx.currentTime;
  const bed = air(ctx, random),
    emit = grains(ctx, seed);
  const layers = new Map(),
    playing = new Set();
  const sum = gain(ctx, 1),
    stage = filter(ctx, "highpass", 52, -3);
  const colour = filter(ctx, "lowpass", 13800, -3);
  const master = gain(ctx, 0);
  sum.connect(stage);
  // Two short, non-recursive reflections from opposite sides, with the
  // direct signal always present. Dense streets get a stronger return.
  const wet = gain(ctx, 0);
  sum.connect(wet);
  for (const [side, delay] of [
    [-0.83, 0.033],
    [0.79, 0.059],
  ]) {
    const send = ctx.createDelay(0.1),
      pan = ctx.createStereoPanner();
    send.delayTime.value = delay;
    pan.pan.value = side;
    wet
      .connect(send)
      .connect(filter(ctx, "lowpass", 2060, -4))
      .connect(pan)
      .connect(stage);
  }
  stage.connect(colour).connect(master).connect(ctx.destination);
  let next = start,
    ended = false;
  const phase = 2 * PI * random();
  const animate = (param, value, time, speed = 0.095) =>
    param.setTargetAtTime(value, time, speed);
  function band(id, t, rms, hz, q, pan, ceiling = 10100) {
    if (rms < 0.00004 && !layers.has(id)) return;
    if (!layers.has(id)) {
      const buffer = ctx.createBufferSource(),
        tone = filter(ctx, "bandpass", hz, q);
      const volume = gain(ctx, 0),
        stereo = ctx.createStereoPanner();
      const cut = filter(ctx, "lowpass", ceiling, -2);
      buffer.buffer = bed;
      buffer.loop = true;
      buffer.playbackRate.value = 0.79 + random() * 0.43;
      buffer
        .connect(tone)
        .connect(cut)
        .connect(volume)
        .connect(stereo)
        .connect(sum);
      buffer.start(t, random() * bed.duration);
      layers.set(id, { buffer, tone, cut, volume, stereo });
    }
    const a = layers.get(id);
    // White-noise power is proportional to the bandwidth of the filter.
    const attenuation = sqrt(3 * (1 + (ctx.sampleRate * q) / (PI * hz)));
    animate(a.volume.gain, max(0, rms) * attenuation, t);
    animate(a.tone.frequency, hz, t);
    animate(a.cut.frequency, ceiling, t);
    animate(a.stereo.pan, pan, t);
  }
  function tap(buffer, t, volume, pan, speed) {
    const src = ctx.createBufferSource(),
      stereo = ctx.createStereoPanner();
    const env = gain(ctx, volume);
    stereo.pan.value = pan;
    src.playbackRate.value = speed;
    src.buffer = buffer;
    src.connect(env).connect(stereo).connect(sum);
    playing.add(src);
    src.onended = () => {
      playing.delete(src);
      src.disconnect();
      env.disconnect();
      stereo.disconnect();
    };
    src.start(t);
  }
  function patch(m, t) {
    const clock = t - start;
    const wind =
      0.76 +
      0.13 * sin(0.68 * clock + phase) +
      0.17 * sin(1.46 * clock) +
      0.09 * sin(2.93 * clock - phase);
    const sway = 0.29 * sin(m.angle) + 0.17 * cos(0.53 * clock);
    // Each wave has a sharp crest and a slower wash. The two trains
    // have unequal periods. Wind, wave height and exposure control both.
    const swell =
      (0.5 +
        0.5 *
          cos(
            (0.83 + 0.39 * m.wave) * clock + phase + 0.38 * sin(0.69 * clock),
          )) **
      3;
    const wash =
      (0.5 +
        0.5 *
          cos(
            (0.83 + 0.39 * m.wave) * clock +
              phase -
              0.97 +
              0.44 * sin(0.79 * clock),
          )) **
      1.65;
    const back = 0.5 + 0.5 * cos(1.79 * clock - 0.76 * phase);
    const swash = m.surf * (0.3 + 0.89 * swell + 0.24 * back);
    const air = m.wind * wind,
      bank = m.bank,
      rocks = m.rock;
    const tone = 1250 + 9100 * bank.colour;
    animate(wet.gain, 0.19 * m.echo, t);
    animate(colour.frequency, m.under ? 660 : 13800, t);
    band("wind", t, 0.022 * air, 128 + 120 * wind, 0.71, sway);
    band(
      "treetops",
      t,
      0.019 * m.leaf * wind ** 1.8,
      1510 + 820 * wind,
      0.63,
      m.branch.pan - 0.14 * sway,
    );
    band("breaker", t, 0.032 * swash, 128 + 85 * swell, 0.49, bank.pan * 0.3);
    band(
      "wash",
      t,
      0.017 * m.surf * (0.19 + wash + 0.18 * back),
      772 + 510 * wash + 350 * rocks,
      0.61,
      bank.pan,
      tone,
    );
    band(
      "stream",
      t,
      0.022 * m.river * (0.89 + 0.14 * back),
      451 + 421 * m.river,
      0.47,
      bank.pan,
      tone,
    );
    band(
      "bank",
      t,
      0.024 * m.lap * (0.74 + 0.55 * back + 0.32 * wash),
      1750 + 370 * wind,
      0.58,
      bank.pan,
      tone,
    );
    band(
      "impact",
      t,
      0.034 * m.fall * (0.8 + 0.18 * wind + 0.15 * cos(clock * 0.92)),
      224 + 28 * back,
      0.54,
      m.falls.pan,
    );
    band(
      "spray",
      t,
      0.022 * m.fall * (0.69 + 0.38 * back + 0.14 * sin(clock * 1.72)),
      1810 + 170 * back,
      0.48,
      m.falls.pan,
      2150 + 7800 * m.falls.colour,
    );
    band(
      "town",
      t,
      0.009 * m.city * (0.75 + 0.16 * sin(0.36 * clock) + 0.13 * wind),
      129 + 38 * wind,
      1.24,
      -0.26 * sway,
    );
    band("extractor", t, 0.011 * m.fan, 116 + 1.6 * wind, 8.8, m.building.pan);
    band(
      "stove",
      t,
      0.019 * m.diner * (0.86 + 0.28 * sin(0.85 * clock + phase)),
      3100,
      0.7,
      m.kitchen.pan,
      1100 + 8500 * m.kitchen.colour,
    );
    band(
      "rain",
      t,
      0.024 * m.rain * (0.77 + 0.22 * wind),
      1020 + 190 * wind,
      0.42,
      0.23 * sway,
    );
    band("canvas", t, 0.017 * m.roof, 3390, 0.66, m.building.pan, 7800);
    const events = (kind, rate, level, pos, spread) =>
      emit(kind, t, step, rate, level, pos, spread, tap);
    events(
      "ripple",
      6.4 * m.lap + 4 * m.river + 11 * m.fall,
      0.058 * sqrt(m.lap + 0.63 * m.river + 0.71 * m.fall),
      m.fall > m.lap ? m.falls.pan : bank.pan,
      0.79,
    );
    events(
      "shingle",
      13 * m.surf * (0.07 + wash) * (0.7 + rocks),
      0.05 * m.surf,
      bank.pan,
      1.33,
    );
    events("wood", m.wake * 0.32, 0.068 * m.wake, bank.pan, 0.5);
    events(
      "drop",
      17 * m.rain + 0.82 * m.lap,
      0.051 * sqrt(m.rain + 0.12 * m.lap),
      0.2 * sway,
      1.85,
    );
    events("awning", 24 * m.roof, 0.074 * sqrt(m.roof), m.building.pan, 1.35);
    events(
      "bowl",
      0.91 * m.diner,
      0.061 * m.diner * m.kitchen.colour,
      m.kitchen.pan,
      0.31,
    );
    events(
      "finch",
      0.35 * m.birds,
      0.032 * sqrt(m.birds),
      m.branch.pan * 0.56,
      1.29,
    );
    events("gull", 0.14 * m.gulls, 0.021 * m.gulls, -sway, 1.43);
    events("cricket", 1.3 * m.insects, 0.012 * m.insects, m.branch.pan, 1.37);
  }
  return {
    advance(model, until) {
      if (ended) return;
      // If the tab was throttled, do not replay a backlog of droplets.
      next = max(next, ctx.currentTime);
      while (next < until) {
        patch(model, next);
        next += step;
      }
    },
    volume(active) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      animate(master.gain, active ? 1.32 : 0, t, active ? 0.052 : 0.008);
    },
    stop() {
      if (ended) return;
      ended = true;
      for (const { buffer } of layers.values()) buffer.stop();
      for (const src of playing) src.stop();
      playing.clear();
      layers.clear();
      master.disconnect();
    },
  };
}
