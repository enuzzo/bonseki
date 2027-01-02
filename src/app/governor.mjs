// A preference belongs to the viewer, never to the place or its undo stack.
// Level 0 keeps the reference image. Level 1 reuses more shadow maps and
// drops automatic MSAA before level 2 ever changes the sampling grid.
export const profiles = ["Adattiva", "Integrale", "Leggera"];
// Replacing an identical text node still invalidates layout. Keep the
// previous node while the measured rate is stable, including in orbit.
export function publishCadence(canvas, meter, limit, frames, elapsed) {
  const cadence = String(limit);
  if (canvas.dataset.cadence !== cadence) canvas.dataset.cadence = cadence;
  const value = Math.round((1000 * frames) / elapsed) + " fps";
  if (meter.textContent !== value) meter.textContent = value;
}
// Count intervals between complete renders. Loading and hidden time
// are measured separately. Never discard an actual slow frame, even
// the very first one after the start of a sampling window.
export function cadenceWindow(report) {
  let first,
    frames = 0;
  return {
    reset() {
      first = undefined;
      frames = 0;
    },
    drawn(now) {
      if (first === undefined) {
        first = now;
        return;
      }
      frames++;
      const elapsed = now - first;
      if (elapsed < 1000) return;
      report(frames, elapsed);
      first = now;
      frames = 0;
    },
  };
}

export function preference() {
  try {
    const n = Number(localStorage.getItem("isola.render"));
    return profiles[n] ? n : 0;
  } catch {
    return 0;
  }
}
export function quality(tier, width, height, dpr) {
  const scale = Math.min(dpr, 1.5);
  const ceiling = [Infinity, Infinity, 2e6, 1.28e6, 8e5][tier];
  const ratio = Math.min(
    scale,
    [1.5, 1.5, 1.25, 1, 0.84][tier],
    Math.sqrt(ceiling / (width * height)),
  );
  return {
    ratio,
    mirror: [0.7, 0.6, 0.46, 0.36, 0.34][tier],
    shadowMs: [0, 30, 45, 62, 92][tier],
    autoSamples: tier === 0,
  };
}

export function previewClock(mode = 0, t = 0) {
  let activity = t,
    last = -Infinity,
    next = -Infinity,
    limit = 0;
  let elapsed,
    slow,
    count,
    stable,
    warm,
    retry = 9500,
    lastRecovery = -Infinity;
  let level = mode === 2 ? 3 : 0;
  let gpuEstimate = 0,
    sampled = -Infinity;
  const recent = [];
  function reset(ms) {
    elapsed = slow = count = stable = 0;
    recent.length = 0;
    gpuEstimate = 0;
    warm = ms;
  }
  function wake(ms) {
    activity = ms;
    next = last = -Infinity;
    reset(ms + 600);
  }
  wake(t);
  function adjust(d, ms) {
    // A single rebuild, shader compilation, GC, or window switch is
    // insufficient evidence. Count *repeated* late presentation intervals.
    if (ms < warm || d <= 0 || !Number.isFinite(d)) return;
    if (d >= 900) {
      reset(ms);
      return;
    }
    elapsed += Math.min(d, 175);
    if (d > 22) slow++;
    count++;
    if (elapsed < 850 && !(elapsed >= 490 && count >= 4 && slow === count))
      return;
    const mean = elapsed / count;
    if (slow >= 3 && mean > 19 && slow / count > 0.12) {
      const was = level;
      if (mean >= 58) level = 4;
      else if (mean >= 35) level = Math.min(4, Math.max(level + 1, 3));
      else level = Math.min(4, level + 1);
      if (was !== level && ms - lastRecovery < 4200)
        retry = Math.min(90000, retry * 2);
      reset(ms + (was === level ? 0 : 510));
    } else {
      const spare =
        ms - sampled > 2500 ||
        !gpuEstimate ||
        gpuEstimate < (level > 2 ? 8.6 : 5.8);
      stable =
        mean <= 17.25 && slow / count < 0.04 && spare ? stable + elapsed : 0;
      if (level && stable >= retry) {
        level--;
        lastRecovery = ms;
        reset(ms + 510);
      }
    }
    elapsed = count = slow = 0;
  }
  return {
    // At 60 Hz the GPU may already have little headroom even though no
    // refresh was missed. A median ignores infrequent spikes and exports.
    sample(cost, ms) {
      if (mode || limit || ms < warm || !(cost > 0) || !Number.isFinite(cost))
        return;
      if (ms - sampled > 2500) recent.length = 0;
      sampled = ms;
      recent.push(cost);
      if (recent.length < 7) return;
      recent.sort((a, b) => a - b);
      gpuEstimate = recent[3];
      recent.length = 0;
      // The last two tiers remain reserved for actual late presentation.
      if (level < 2 && gpuEstimate > (level === 0 ? 8.1 : 9.0)) {
        level++;
        if (ms - lastRecovery < 4200) retry = Math.min(90000, retry * 2);
        reset(ms + 650);
      }
    },
    get gpu() {
      return gpuEstimate;
    },
    get tier() {
      return level;
    },
    get limit() {
      return limit;
    },
    get mode() {
      return mode;
    },
    set(value, ms) {
      mode = profiles[value] ? value : 0;
      level = mode === 2 ? 3 : 0;
      retry = 9500;
      lastRecovery = -Infinity;
      wake(ms);
    },
    wake,
    // Something is being loaded: the hitch it causes says nothing about how
    // fast the device draws. The level stays, the evidence starts afresh.
    settle(ms) {
      reset(ms + 600);
    },
    input(ms) {
      activity = ms;
    },
    // `falling`: snow or rain comes down. Watching it without touching anything is
    // the point of such a place, and at 15 images a second it would stutter.
    due(ms, force = false, focused = true, falling = false) {
      const quiet = ms - activity;
      const hz =
        mode !== 1 && !focused && quiet > 1400
          ? 15
          : mode === 2
            ? quiet > 14000
              ? 15
              : 30
            : mode === 1
              ? 0
              : quiet > (falling && level < 3 ? 180000 : 12000)
                ? level >= 3 || (quiet > 45000 && !falling)
                  ? 15
                  : 30
                : 0;
      // Do not mistake the chosen presentation cadence for a slow device.
      if (hz !== limit || force) {
        limit = hz;
        next = -Infinity;
        last = -Infinity;
        reset(ms + 350);
      }
      if (limit && ms < next - 1 && ms > last) return false;
      if (limit) {
        const interval = 1000 / limit;
        next = (Math.abs(ms - next) < interval * 0.65 ? next : ms) + interval;
      } else if (mode === 0) adjust(ms - last, ms);
      last = ms;
      return true;
    },
  };
}
