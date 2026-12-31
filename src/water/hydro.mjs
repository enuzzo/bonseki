// Priority-Flood. Elevations and depths are in scene units. A basin is
// assumed filled to its lowest spillway. Only edge-connected water is sea.
export function flood(h, n, sea = 0) {
  return fill(h, n, sea);
}

function fill(h, n, sea, downstream, order) {
  const rows = h.length / n;
  if (!Number.isInteger(rows) || n < 2 || rows < 2)
    throw RangeError("Griglia non valida");
  const level = new Float64Array(h.length).fill(Infinity),
    depth = new Float32Array(h.length),
    salt = new Uint8Array(h.length),
    heap = [];
  let visited = 0;
  function push(i, y, parent = -1) {
    if (level[i] !== Infinity) return;
    if (order) {
      order[visited++] = i;
      downstream[i] = parent;
    }
    level[i] = Math.max(h[i], y);
    depth[i] = level[i] - h[i];
    salt[i] = level[i] === sea && depth[i] > 0 ? 1 : 0;
    let j = heap.length;
    while (j > 0) {
      const parent = (j - 1) >> 1;
      if (level[heap[parent]] <= level[i]) break;
      heap[j] = heap[parent];
      j = parent;
    }
    heap[j] = i;
  }
  for (let k = 0; k < Math.max(n, rows); k++) {
    if (k < n) {
      push(k, sea);
      push(h.length - 1 - k, sea);
    }
    if (k < rows) {
      push(k * n, sea);
      push(k * n + n - 1, sea);
    }
  }
  while (heap.length) {
    const i = heap[0],
      end = heap.pop();
    if (heap.length) {
      let j = 0;
      while (j * 2 + 1 < heap.length) {
        let c = j * 2 + 1;
        if (c + 1 < heap.length && level[heap[c + 1]] < level[heap[c]]) c++;
        if (level[end] <= level[heap[c]]) break;
        heap[j] = heap[c];
        j = c;
      }
      heap[j] = end;
    }
    if (i % n) push(i - 1, level[i], i);
    if (i % n < n - 1) push(i + 1, level[i], i);
    if (i >= n) push(i - n, level[i], i);
    if (i < h.length - n) push(i + n, level[i], i);
  }
  return { level, depth, salt };
}

// Laboratory bed relative to the water datum, one height per vertex.
// Each spring supplies a steady m³/s. Drain flats towards an earlier
// spillway cell so confluences cannot recirculate even at equal height.
export function drainage(field, springs, n = 161, spacing = 0.4) {
  if (!(spacing > 0 && Number.isFinite(spacing)))
    throw RangeError("Passo non valido");
  const downstream = new Int32Array(field.length);
  const order = new Uint32Array(field.length);
  const surface = fill(field, n, 0, downstream, order);
  const discharge = new Float64Array(field.length);
  const drop = new Float32Array(field.length);
  const slope = new Float32Array(field.length);
  for (const [i, q] of springs) {
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= field.length ||
      !Number.isFinite(q) ||
      q < 0
    )
      throw RangeError("Sorgente non valida");
    discharge[i] += q;
  }
  let outflow = 0;
  for (let j = order.length - 1; j >= 0; j--) {
    const i = order[j];
    if (surface.salt[i]) downstream[i] = -1;
    const next = downstream[i];
    if (next < 0) {
      outflow += discharge[i];
      continue;
    }
    discharge[next] += discharge[i];
    drop[i] = surface.level[i] - surface.level[next];
    slope[i] = drop[i] / spacing;
  }
  return { ...surface, downstream, drop, slope, discharge, outflow };
}
