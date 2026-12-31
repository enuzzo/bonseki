import { meshHeight } from "../render/ground-ray.mjs";
import { drainage } from "./hydro.mjs";
import { plate } from "../land/plate.mjs";

const { min, max, abs, hypot, round, floor, sqrt } = Math;
// Depth of a sill that still counts as the bank of a stream, in metres.
const sill = 0.4;

// Visual section corresponding to a steady discharge in m³/s. The
// critical depth sets the scale of the film over a shallow sill.
const sectionFloor = 0.45,
  sectionScale = 1.55,
  sectionPower = 0.39;
const width = (q) =>
  min(4.4, sectionFloor + sectionScale * Math.pow(q, sectionPower));
const thickness = (q) =>
  max(0.04, min(0.68, Math.cbrt((q / width(q)) ** 2 / 9.81)));

// Relative elevations in metres. Springs are [world X, world Z, L/s].
// RGBA = stage above datum, velocity X/Z (m/s), aeration [0,1].
// The hydraulic budget lives in drainage, the broadened surface is visual.
// A caller that also plants the banks can supply a second scratch
// buffer. Never use the geological profile for water or navigation.
export function cascadeField(field, springs, banks, p = plate()) {
  const { size, hx, hz } = p;
  if (field.length !== size || !field.every(Number.isFinite))
    throw RangeError("Rilievo non valido");
  if (
    banks &&
    (!(banks instanceof Float32Array) ||
      banks.length !== 4 * size ||
      banks.buffer === field.buffer)
  )
    throw RangeError("Rilievo della riva non valido");
  banks?.fill(0);
  const map = new Float32Array(size * 4);
  if (!springs?.length) return { map, falls: [], outflow: 0 };
  const sources = springs.map(([x, z, litres]) => {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(z) ||
      !Number.isFinite(litres) ||
      abs(x) > hx ||
      abs(z) > hz
    )
      throw RangeError("Sorgente fuori dal terreno");
    return [p.node(x, z), litres * 0.001];
  });
  const network = drainage(field, sources, p.nx, p.pitch);
  const { threads, fillChannel, bankProfile } = reaches(p);
  const route = threads(network);
  if (banks)
    fillChannel(route, field, bankProfile(route, network, field), banks, true);
  return fillChannel(route, field, network, map);
}

// The steps of the survey, on the grid of one plate.
function reaches(p) {
  const { nx: N, nz: rows, size, pitch: step, hx, hz } = p;
  const xOf = (i) => ((i % N) - (N - 1) / 2) * step;
  const zOf = (i) => (floor(i / N) - (rows - 1) / 2) * step;
  const directions = [-1, 1, -N, N];

  // Order just the active threads from the sources to the exits. A junction
  // waits for all its tributaries, including when they cross a flat pool.
  function threads({ downstream, discharge }) {
    const count = new Uint8Array(size);
    const route = [];
    for (let i = 0; i < size; i++) {
      if (discharge[i] && downstream[i] >= 0) count[downstream[i]]++;
    }
    for (let i = 0; i < size; i++) {
      if (discharge[i] && !count[i]) route.push(i);
    }
    for (let k = 0; k < route.length; k++) {
      const j = downstream[route[k]];
      if (j >= 0 && !--count[j]) route.push(j);
    }
    return route;
  }

  // A supplied depression shares one stage right across the pool. Leave
  // enclosed hollows that have no water source alone.
  function pools(route, { level, depth, discharge, downstream }, map) {
    const seen = new Uint8Array(size),
      pool = [];
    for (const first of route) {
      if (!depth[first] || !level[first] || seen[first]) continue;
      pool.length = 0;
      pool.push(first);
      seen[first] = 1;
      let stage = level[first];
      for (let k = 0; k < pool.length; k++) {
        const i = pool[k];
        if (discharge[i]) {
          stage = max(stage, map[4 * i]);
          const j = downstream[i];
          if (j >= 0) stage = max(stage, map[4 * j]);
        }
        for (const d of directions) {
          const j = i + d;
          if (depth[j] && !seen[j] && level[j] === level[first]) {
            seen[j] = 1;
            pool.push(j);
          }
        }
      }
      for (const i of pool) map[4 * i] = stage;
    }
    return seen;
  }

  // Broaden the moving thread along its contour. A steep face must carry a
  // thin film from crest to foot, never a horizontal slab across the drop.
  function spread(
    route,
    field,
    { level, discharge, salt, depth },
    supplied,
    map,
  ) {
    const weight = new Float32Array(size);
    for (const i of route) {
      if (salt[i]) continue;
      const c = i % N,
        r = floor(i / N),
        y = map[4 * i];
      const radius = width(discharge[i]) / (2 * step) + 0.4;
      const reach = floor(radius);
      for (let dz = max(-r, -reach); dz <= min(rows - 1 - r, reach); dz++)
        for (let dx = max(-c, -reach); dx <= min(N - 1 - c, reach); dx++) {
          const j = i + dz * N + dx;
          const w = 1 - (dx * dx + dz * dz) / (radius * radius);
          if (w <= weight[j] || discharge[j] || salt[j] || field[j] >= y)
            continue;
          // Don't cross a divide to wet a second valley.
          const span = max(abs(dx), abs(dz));
          let blocked = false;
          for (let l = 1; l < span; l++) {
            const b = i + round((dz * l) / span) * N + round((dx * l) / span);
            if (field[b] >= y || abs(level[b] - level[i]) > 0.38) {
              blocked = true;
              break;
            }
          }
          if (
            blocked ||
            abs(level[j] - level[i]) > 0.38 ||
            (depth[j] && !supplied[j])
          )
            continue;
          if (!supplied[j]) map[4 * j] = y;
          weight[j] = w;
          map[4 * j + 1] = map[4 * i + 1] * w;
          map[4 * j + 2] = map[4 * i + 2] * w;
          map[4 * j + 3] = map[4 * i + 3] * w;
        }
    }
  }

  // A dry vertex bordering a lake still needs the neighbouring water plane
  // below the ground. Otherwise interpolating towards datum bevels its rim.
  function support(field, map) {
    for (let i = 0; i < size; i++) {
      const y = map[4 * i];
      if (y <= 0 || y <= field[i]) continue;
      const c = i % N,
        r = floor(i / N);
      for (let dz = r ? -1 : 0; dz <= (r === rows - 1 ? 0 : 1); dz++)
        for (let dx = c ? -1 : 0; dx <= (c === N - 1 ? 0 : 1); dx++) {
          const j = i + dz * N + dx;
          if (field[j] > 0 && map[4 * j] <= field[j])
            map[4 * j] = max(map[4 * j], min(y, field[j]));
        }
    }
  }

  // Merge consecutive steep steps. Use the actual water heights and the
  // horizontal chord for a single sheet and a single impact per fall.
  function waterfalls(route, { discharge, downstream, level }, field, map) {
    const falls = [],
      taken = new Uint8Array(size);
    for (const head of route) {
      if (taken[head]) continue;
      let foot = head,
        j;
      while (
        (j = downstream[foot]) >= 0 &&
        !taken[foot] &&
        map[4 * foot] - map[4 * j] > 0.235
      ) {
        taken[foot] = 1;
        foot = j;
      }
      const y = map[4 * head],
        footY = map[4 * foot];
      if (y - footY < 0.57 || level[head] - level[foot] < 0.34) continue;
      const x = xOf(head),
        z = zOf(head),
        footX = xOf(foot),
        footZ = zOf(foot);
      const length = hypot(footX - x, footZ - z),
        q = discharge[head];
      const dx = (footX - x) / length,
        dz = (footZ - z) / length;
      // Clip the ribbon symmetrically at the nearest crest bank. A high
      // discharge still has to pass between the two rocks of a narrow notch.
      let half = width(q) / 2;
      for (const sign of [-1, 1]) {
        let previous = field[head];
        for (let t = 1; t <= Math.ceil(half / step); t++) {
          const col = (head % N) - round(sign * dz * t),
            row = floor(head / N) + round(sign * dx * t);
          if (col < 0 || row < 0 || col >= N || row >= rows) {
            half = min(half, (t - 0.5) * step);
            break;
          }
          const bed = field[row * N + col];
          if (bed >= y) {
            half = min(
              half,
              (t - 1 + (y - previous) / (bed - previous)) * step,
            );
            break;
          }
          previous = bed;
        }
      }
      falls.push({ x, z, y, footX, footZ, footY, dx, dz, width: 2 * half, q });
    }
    return falls;
  }

  // Measure across the mean axis of a reach. Individual cell edges are
  // axis-aligned, even if a real stream runs entirely on a diagonal.
  function section(i, a, b, at, level) {
    const x = xOf(i),
      z = zOf(i);
    const ax = xOf(b) - xOf(a),
      az = zOf(b) - zOf(a);
    const len = hypot(ax, az);
    if (!len) return 0;
    let width = 0,
      sides = 0;
    const dy = sill,
      interval = step * 0.5;
    for (const sign of [-1, 1]) {
      let prev = at(x, z);
      for (let n = 1; n <= 12; n++) {
        const d = (sign * interval * n) / len;
        const u = x - d * az,
          v = z + d * ax;
        if (abs(u) > hx || abs(v) > hz) break;
        const bed = at(u, v);
        if (bed >= level + dy) {
          width += (interval * (level + dy - prev)) / (bed - prev);
          sides++;
          break;
        }
        width += interval;
        prev = bed;
      }
    }
    return sides ? width : 0;
  }

  // Width at one grid step above the current sill, a visual proxy for
  // bankfull flow. Invert width(q) at the median cross section of each
  // reach. Measurements ignore the discharge slider and deep pools.
  function bankProfile(route, network, field) {
    const { downstream, level, salt, depth } = network;
    const discharge = new Float64Array(size);
    const links = new Uint8Array(size);
    const at = meshHeight((k) => field[k], p);
    for (const i of route) if (downstream[i] >= 0) links[downstream[i]]++;
    for (const head of route) {
      if (links[head] === 1) continue;
      const reach = [];
      let i = head;
      do {
        reach.push(i);
        i = downstream[i];
      } while (i >= 0 && links[i] === 1);
      const sections = [];
      for (let j = 0; j < reach.length; j++) {
        const k = reach[j];
        if (!salt[k] && depth[k] < sill) {
          const w = section(
            k,
            reach[max(0, j - 2)],
            reach[min(reach.length - 1, j + 2)],
            at,
            level[k],
          );
          if (w) sections.push(w);
        }
      }
      sections.sort((a, b) => a - b);
      const span = sections.length
        ? sections[floor((sections.length - 1) / 2)]
        : 2;
      const q = Math.pow(
        max(0.45, min(2, (span - sectionFloor) / sectionScale)),
        1 / sectionPower,
      );
      for (const k of reach) discharge[k] = q;
    }
    return { ...network, discharge };
  }

  function fillChannel(route, field, network, map, survey = false) {
    const { level, downstream, discharge, salt, outflow } = network;
    for (const i of route)
      if (!salt[i]) map[4 * i] = level[i] + thickness(discharge[i]);
    // Backwater at a confluence can raise the branch with the smaller flow.
    for (let k = route.length - 1; k >= 0; k--) {
      const i = route[k],
        j = downstream[i];
      if (j >= 0) map[4 * i] = max(map[4 * i], map[4 * j]);
    }
    const supplied = pools(route, network, map);
    for (const i of route) {
      const j = downstream[i],
        q = discharge[i],
        y = map[4 * i];
      const drop = j < 0 ? 0 : y - map[4 * j];
      const dx = j < 0 ? 0 : xOf(j) - xOf(i),
        dz = j < 0 ? 0 : zOf(j) - zOf(i);
      // Flow-weighted entering direction, biased towards the outlet.
      const u = map[4 * i + 1] + (dx / step) * 1.35,
        v = map[4 * i + 2] + (dz / step) * 1.35;
      const h = max(0.04, y - field[i]);
      const speed = min(5, sqrt((q / (width(q) * h)) ** 2 + 5.4 * drop));
      const scale = speed / hypot(1, drop / step) / max(0.001, hypot(u, v));
      map[4 * i + 1] = u * scale;
      map[4 * i + 2] = v * scale;
      const turbulence = min(1, (drop / (0.27 + drop)) * min(1, speed * 0.62));
      map[4 * i + 3] = max(map[4 * i + 3], turbulence * 0.83);
      if (j >= 0) {
        const part = q / discharge[j];
        map[4 * j + 1] += (dx / step) * part;
        map[4 * j + 2] += (dz / step) * part;
        map[4 * j + 3] = max(
          map[4 * j + 3],
          min(1, turbulence * 1.4),
          map[4 * i + 3] * 0.71,
        );
      }
    }
    const falls = survey ? [] : waterfalls(route, network, field, map);
    spread(route, field, network, supplied, map);
    support(field, map);
    return { map, falls, outflow };
  }

  return { threads, fillChannel, bankProfile };
}
