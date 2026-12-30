// Elapsed GPU time around a complete frame. Keep at most one outstanding
// query. Never synchronise, read pixels, or consume an unavailable result.
export function gpuClock(gl) {
  let ext,
    pending = null,
    open = false,
    next = -Infinity,
    step = 0;
  let taggedTier, started;
  function reset() {
    if (pending && !gl.isContextLost()) {
      if (open) gl.endQuery(ext.TIME_ELAPSED_EXT);
      gl.deleteQuery(pending);
    }
    open = false;
    pending = null;
    next = -Infinity;
    ext = undefined;
  }
  function begin(now, tier) {
    if (ext === null) return;
    if (!pending && now < next) return;
    if (gl.isContextLost()) {
      reset();
      return;
    }
    if (!ext) {
      ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      if (
        !ext ||
        !gl.getQuery(ext.TIME_ELAPSED_EXT, ext.QUERY_COUNTER_BITS_EXT)
      ) {
        ext = null;
        return;
      }
    }
    let sample;
    if (pending) {
      if (open || now <= started) return;
      const ready = gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE);
      if (!ready && now - started < 1600) return;
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (ready && !disjoint && taggedTier === tier) {
        const value = gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6;
        if (value > 0 && value < 500) sample = value;
      }
      gl.deleteQuery(pending);
      pending = null;
    }
    if (now < next) return sample;
    // Rotate the sampling phase relative to shadows, reflection and FFT work.
    next = now + [151, 184, 202, 163, 219][step++ % 5];
    if (gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return sample;
    // Clear any disjoint flag left by a previous frame before opening ours.
    gl.getParameter(ext.GPU_DISJOINT_EXT);
    pending = gl.createQuery();
    if (pending) {
      started = now;
      taggedTier = tier;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, pending);
      open = true;
    }
    return sample;
  }
  function end() {
    if (!open) return;
    open = false;
    if (!gl.isContextLost()) gl.endQuery(ext.TIME_ELAPSED_EXT);
    else reset();
  }
  return { begin, end, reset };
}
