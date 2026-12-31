import { courseAt } from "./movement.mjs";
import { pathObstacles } from "../streets/ways.mjs";
import { plate } from "../land/plate.mjs";
const { cos, sin, min, max, abs, round, PI, sign } = Math;
const turnRadius = 3.2;
const fullLock = 1 / turnRadius;

// A mask of soundings and obstructions, measured from the current sea
// level. Two chamfer sweeps are enough to reject or accept open areas.
// The segment sampler is in boat space. Stern and bow are not square.
export function chartForBoat(data, world) {
  const occupied = pathObstacles(world);
  const p = plate(world),
    { nx: N, nz } = p;
  // Clearances were tuned on cells of 0.4 m.
  const metres = 0.945 * p.pitch;
  const d = new Float32Array(p.size);
  for (let z = 0, j = 0; z < nz; z++)
    for (let x = 0; x < N; x++, j++)
      d[j] =
        data[j * 4] > -0.98 ||
        !x ||
        !z ||
        x === N - 1 ||
        z === nz - 1 ||
        occupied(p.x(x), p.z(z), 0.098)
          ? 0
          : 25;
  for (let j = N + 1; j < d.length - N - 1; j++) {
    if (!d[j]) continue;
    d[j] = min(
      d[j],
      d[j - 1] + 1,
      d[j - N] + 1,
      d[j - N + 1] + 1.41421,
      d[j - N - 1] + 1.41421,
    );
  }
  for (let j = d.length - N - 2; j > N; j--) {
    if (!d[j]) continue;
    d[j] = min(
      d[j],
      d[j + 1] + 1,
      d[j + N] + 1,
      d[j + N - 1] + 1.41421,
      d[j + N + 1] + 1.41421,
    );
  }
  const sound = (x, z) => {
    const u = x * p.density + (N - 1) / 2,
      v = z * p.density + (nz - 1) / 2;
    if (min(u, v) <= 0 || u >= N - 1 || v >= nz - 1) return 0;
    const i = u | 0,
      k = v | 0,
      j = i + k * N,
      a = u - i,
      b = v - k;
    return (
      ((1 - a) * (d[j] * (1 - b) + d[j + N] * b) +
        a * (d[j + 1] * (1 - b) + d[j + N + 1] * b)) *
      metres
    );
  };
  const frame = [
    [-3.14, 0.716],
    [-2.68, 0.971],
    [-2.17, 1.097],
    [-1.52, 1.234],
    [-0.65, 1.318],
    [0.12, 1.33],
    [0.92, 1.235],
    [1.68, 1.069],
    [2.25, 0.875],
    [2.68, 0.66],
    [3, 0.481],
    [3.36, 0.282],
  ];
  const clearance = (x, z, a) => {
    const mid = sound(x, z);
    if (mid > 5.1) return mid - 3.75;
    if (mid < 1.17) return mid - 1.17;
    const c = cos(a),
      s = sin(a);
    let margin = 6;
    for (let i = 0; i < frame.length; i++) {
      const along = frame[i][0];
      margin = min(margin, sound(x + along * c, z + along * s) - frame[i][1]);
      if (margin < -0.25) break;
    }
    return margin;
  };
  clearance.field = d;
  clearance.plate = p;
  clearance.radius = sound;
  return clearance;
}

export function findPassage(world, water, from, choice = 0, extra = 0) {
  const safe = chartForBoat(water, world);
  let result,
    rank = -Infinity,
    probes = 0;
  const wish = [9.4, 6.35][choice];
  const radii = [
    wish,
    12.5,
    9.3,
    7.44,
    6.13,
    5.24,
    4.58,
    4.02,
    3.55,
    turnRadius,
  ];
  const minimum = safe(from.x, from.z, from.a);
  const trial = (origin, k, length, threshold, step, orientation = 1) => {
    let edge = 4;
    if (threshold > 0.1) threshold += 0.234 + extra;
    for (let l = step; l <= length + step * 0.999; l += step) {
      const { x, z, a } = courseAt(origin, k, orientation * min(l, length));
      probes++;
      edge = min(edge, safe(x, z, a));
      if (edge < threshold) return -Infinity;
    }
    return edge;
  };
  for (const sign of [1, -1])
    for (const k of [
      0, 0.035, -0.035, 0.068, -0.068, 0.105, -0.105, 0.157, -0.157, 0.205,
      -0.205,
    ]) {
      let startClear = 4;
      for (let length = 0; length <= (sign > 0 ? 26 : 14); length += 2) {
        if (!length && k) continue;
        if (length) {
          const h = trial(
            courseAt(from, k, sign * (length - 2)),
            k,
            2,
            max(-0.14, min(0.095, minimum - 0.03)),
            0.18,
            sign,
          );
          if (!Number.isFinite(h)) break;
          startClear = min(startClear, h);
        }
        const start = courseAt(from, k, sign * length);
        for (const radius of radii)
          for (const dir of [1, -1]) {
            const curve = dir / radius;
            const potential =
              6 -
              0.079 * length -
              (sign > 0 ? 0 : 0.54) -
              abs(radius - wish) * 0.346 -
              abs(curve - k) * 1.45 -
              abs(k) * 3;
            if (potential <= rank) continue;
            const loop = 2 * PI * radius;
            const space = trial(start, curve, loop, 0.129, 0.46);
            if (!Number.isFinite(space)) continue;
            const score =
              potential -
              (1 - min(1, space)) * 1.59 -
              (1 - min(1, startClear)) * 0.349;
            if (
              score <= rank ||
              trial(start, curve, loop, 0.105, 0.125) < 0.105
            )
              continue;
            rank = score;
            result = {
              k,
              length: length * sign,
              start,
              curve,
              loop,
              space,
              rank,
            };
          }
      }
    }
  if (!result) return { minimum, probes, error: true };
  // Extend opposite tangents wherever the chart allows. Both semicircles
  // have the same radius and the straights have equal length. Closure and
  // tangent continuity are therefore exact without snapping the stern.
  const { start, curve, loop } = result;
  let reach = 0,
    turn = 0;
  const limit = choice === 1 ? 0 : 24;
  for (let j = 0; j <= 16 && reach < limit; j++) {
    const bend = (loop * j) / 32,
      A = courseAt(start, curve, bend);
    const C = courseAt(A, curve, loop / 2);
    for (let straight = limit; straight > reach; straight -= 2) {
      const B = courseAt(A, 0, straight);
      if (
        trial(A, 0, straight, 0.147, 0.175) < 0.147 ||
        trial(C, 0, straight, 0.147, 0.175, -1) < 0.147 ||
        trial(B, curve, loop / 2, 0.147, 0.164) < 0.147
      )
        continue;
      turn = bend;
      reach = straight;
      break;
    }
  }
  const spans = [
    [curve, turn],
    [0, reach],
    [curve, loop / 2],
    [0, reach],
    [curve, loop / 2 - turn],
  ];
  const course = [];
  let arc = 0,
    p = start;
  for (const [k, length] of spans) {
    if (length < 0.00001) continue;
    course.push({ ...p, k, at: arc, length });
    arc += length;
    p = courseAt(p, k, length);
  }
  return { ...result, from, course, arc, reach, minimum, probes };
}

// Map a distance to the approach and then to a periodic passage. At a
// reverse/forward change the same point belongs to both segments.
export function readPassage(plan) {
  const join = abs(plan.length);
  return (meters) => {
    if (meters < join - 1e-8) {
      if (plan.approach) {
        const span = plan.approach.find((s) => s.end > meters + 1e-8);
        return {
          ...courseAt(span, span.k, (meters - span.at) * span.gear),
          k: span.k,
          gear: span.gear,
          stop: span.until - meters,
          limit: 1.55,
        };
      }
      const gear = sign(plan.length);
      return {
        ...courseAt(plan.from, plan.k, gear * meters),
        k: plan.k,
        gear,
        stop: gear < 0 ? join - meters : Infinity,
      };
    }
    const progress = max(0, meters - join) % plan.arc;
    let piece = plan.course[0];
    for (let i = 1; i < plan.course.length; i++) {
      if (plan.course[i].at > progress) break;
      piece = plan.course[i];
    }
    const { x, z, a } = courseAt(piece, piece.k, progress - piece.at);
    return { x, z, a: Math.atan2(sin(a), cos(a)), k: piece.k, gear: 1 };
  };
}

// Independent final check on actual soundings and vector obstacles. Use
// the same profile when placing, moving and checking a proposed course.
const hull = [];
for (let i = -9; i <= 9; i++) {
  const x = i * 0.389,
    t = x / 3.54;
  const width =
    1.255 * Math.max(0, 1 - t * t) ** (t < 0 ? 0.35 : 0.72) * (1 - 0.09 * t) +
    0.042;
  const count = Math.ceil(width / 0.193);
  for (let j = 0; j <= count; j++)
    hull.push([x, ((2 * j) / count - 1) * width]);
}
export function fitsHull(data, occupied, x, z, a, guard = 0) {
  const plane = occupied.plate ?? plate(),
    N = plane.nx;
  const c = cos(a),
    s = sin(a);
  for (let i = 0; i < hull.length; i++) {
    const [u, v] = hull[i],
      p = x + c * u - s * v,
      q = z + s * u + c * v;
    if (plane.margin(p, q) < guard + 0.2) return false;
    const i0 = round(plane.u(p - guard)),
      j0 = round(plane.v(q - guard)) * N;
    if (data[(i0 + j0) * 4] > -0.98 || occupied(p, q, guard)) return false;
    if (guard) {
      // The sweep splits before the box spans more than two cells on
      // either axis. Include the far corner even on diagonal crossings.
      const i1 = round(plane.u(p + guard)),
        j1 = round(plane.v(q + guard)) * N;
      if (
        data[(i1 + j1) * 4] > -0.98 ||
        data[(i1 + j0) * 4] > -0.98 ||
        data[(i0 + j1) * 4] > -0.98
      )
        return false;
    }
  }
  return true;
}
// Every probe is within 3.76 m of the pivot, turn radius >= 3.2 m.
// Over half a span, translation plus rotation moves a probe by at most
// (1 + 3.76 / 3.2) * span / 2. This also covers a reversal inside it.
export function sweepFits(water, occupied, guide, first, end) {
  const mid = (first + end) / 2;
  const guard = (end - first) * (1 + 3.76 * fullLock) * 0.5 + 1e-7;
  // The box of a probe must not span more than two cells.
  if (guard < min(0.2, (occupied.plate ?? plate()).pitch / 2)) {
    const { x, z, a } = guide(mid);
    if (fitsHull(water, occupied, x, z, a, guard)) return true;
    if (guard < 0.00015 || !fitsHull(water, occupied, x, z, a)) return false;
  }
  return (
    sweepFits(water, occupied, guide, first, mid) &&
    sweepFits(water, occupied, guide, mid, end)
  );
}
export function safePassage(plan, water, world, fromDistance = 0) {
  if (!plan || plan.error) return false;
  const occupied = pathObstacles(world),
    guide = readPassage(plan);
  const end = max(fromDistance, abs(plan.length)) + plan.arc;
  for (let d = fromDistance; d < end; d += 0.15)
    if (!sweepFits(water, occupied, guide, d, min(end, d + 0.15))) return false;
  return true;
}

export function surveyPassage({
  id,
  world,
  water,
  from,
  choice,
  existing,
  distance,
}) {
  // Edits elsewhere must not make a moving vehicle turn back to its berth.
  if (existing)
    return { id, retain: safePassage(existing, water, world, distance) };
  const plan = findPassage(world, water, from, choice);
  if (!safePassage(plan, water, world)) {
    const wider = findPassage(world, water, from, choice, 0.19);
    if (!safePassage(wider, water, world)) {
      const maneuver = leaveCove(world, water, from);
      return maneuver ? { id, plan: maneuver } : { id, failed: true };
    }
    return { id, plan: wider };
  }
  return { id, plan };
}

// Flood outwards from possible turning basins. The lower bound ignores
// heading. It ranks candidate poses but never authorizes a manoeuvre.
function distanceToBasin(depth, p) {
  const { nx: N, size } = p,
    metres = 0.945 * p.pitch;
  const cells = new Uint32Array(size),
    distance = new Uint16Array(size).fill(65535);
  let stop = 0;
  for (let i = 0; i < size; i++) {
    if (depth[i] * metres > 5.38) {
      distance[i] = 0;
      cells[stop++] = i;
    }
  }
  const offsets = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1];
  for (let i = 0; i < stop; i++) {
    const j = cells[i];
    for (const step of offsets) {
      const k = j + step;
      if (distance[k] !== 65535 || depth[k] * metres < 1.06) continue;
      distance[k] = distance[j] + 1;
      cells[stop++] = k;
    }
  }
  return (x, z) =>
    p.pitch *
    min(
      72 * p.density,
      distance[round(p.v(z)) * N + round(p.u(x))] ?? 72 * p.density,
    );
}
// From a quay or a narrow cove, one tangent may be insufficient.
// Only on that failure do a bounded best-first search in position,
// heading and gear. Each transition is an actual swept arc.
function leaveCove(world, water, from) {
  const clearance = chartForBoat(water, world),
    occupied = pathObstacles(world);
  const distance = distanceToBasin(clearance.field, clearance.plate);
  const open = [{ ...from, gear: 0, turns: 0, segments: [], at: 0, rank: 0 }];
  const visited = new Set();
  let visits = 0;
  for (let n = 0; open.length && visits < 172 && n < 1680; n++) {
    let first = 0;
    for (let i = 1; i < open.length; i++)
      if (open[i].rank > open[first].rank) first = i;
    const here = open[first];
    open[first] = open[open.length - 1];
    open.pop();
    const { x, z, a } = here;
    const key =
      round(x) +
      256 +
      512 *
        (round(z) +
          256 +
          512 *
            ((((round((a * 12) / PI) % 24) + 24) % 24) + 24 * (here.gear < 0)));
    if (visited.has(key)) continue;
    const last = here.segments.at(-1);
    if (
      last &&
      here.near &&
      !sweepFits(
        water,
        occupied,
        (d) => courseAt(last, last.k, d * last.gear),
        0,
        last.end - last.at,
      )
    )
      continue;
    visited.add(key);
    visits++;
    const start = { x, z, a };
    const margin = clearance(x, z, a);
    if (margin > 0.4) {
      for (const radius of [7.6, 5.4, 4.2, 3.55, turnRadius]) {
        for (const direction of [1, -1]) {
          const k = direction / radius,
            arc = 2 * PI * radius;
          const cx = x - sin(a) / k,
            cz = z + cos(a) / k;
          if (clearance.plate.margin(cx, cz) < radius + 0.5) continue;
          let valid = true;
          for (let l = 0.217; l < arc; l += 0.217) {
            const p = courseAt(here, k, l);
            if (clearance(p.x, p.z, p.a) < 0.39) {
              valid = false;
              break;
            }
          }
          if (!valid) continue;
          const plan = loopPlan(from, here, k, arc);
          if (safePassage(plan, water, world)) return plan;
        }
      }
    }
    if (here.segments.length >= 20) continue;
    for (const gear of [1, -1])
      for (const k of [
        0,
        0.122,
        -0.122,
        0.236,
        -0.236,
        0.298,
        -0.298,
        fullLock,
        -fullLock,
      ]) {
        const turns = here.turns + (here.gear * gear < 0);
        if (turns > 2) continue;
        let p;
        const length = margin < 0.48 ? 1.18 : 2.48;
        const step = length / 20;
        const path = (d) => courseAt(start, k, d * gear);
        let valid = true,
          low = margin;
        for (let j = 1; j <= 20; j++) {
          p = path(j * step);
          const edge = clearance(p.x, p.z, p.a);
          if (edge < -0.21) {
            valid = false;
            break;
          }
          low = min(low, edge);
        }
        if (!valid) continue;
        const at = here.at + length;
        const reach = clearance(p.x, p.z, p.a);
        // Prefer an attainable tangent to a broad pool. Maximising
        // clearance at the bow alone traps the search on a narrow axis.
        const dx = 3.38 * sin(p.a),
          dz = 3.38 * cos(p.a);
        const circle = max(
          clearance.radius(p.x - dx, p.z + dz),
          clearance.radius(p.x + dx, p.z - dz),
        );
        const score =
          0.49 * min(7, reach) +
          1.58 * min(6.25, circle) +
          0.17 * Math.hypot(p.x - from.x, p.z - from.z) -
          0.5 * distance(p.x, p.z) -
          0.093 * at -
          turns * 0.87 -
          0.71 * abs(k) +
          0.21 * gear;
        const span = { ...start, k, gear, at: here.at, end: at };
        open.push({
          ...p,
          at,
          gear,
          turns,
          near: low < 0.6,
          rank: score,
          segments: [...here.segments, span],
        });
      }
  }
  return closeQuarters(world, water, from, clearance, occupied);
}

function loopPlan(from, here, k, arc) {
  const { x, z, a } = here;
  const start = { x, z, a };
  let until = Infinity,
    gear = 1;
  const approach = here.segments.map((s) => ({ ...s }));
  for (let i = approach.length - 1; i >= 0; i--) {
    const item = approach[i];
    if (gear !== item.gear) until = item.end;
    item.until = until;
    gear = item.gear;
  }
  return {
    from,
    start,
    length: here.at,
    curve: k,
    loop: arc,
    arc,
    reach: 0,
    approach,
    course: [{ ...start, k, at: 0, length: arc }],
  };
}

// Last resort in the worker. Search by number of strokes, refining the
// pose grid only where the hull has little room to change heading.
function closeQuarters(world, water, from, clearance, occupied) {
  const queue = [{ ...from, at: 0, segments: [] }];
  const seen = new Set();
  const arc = 2 * PI * turnRadius;
  for (let i = 0; i < queue.length && i < 2600; i++) {
    const here = queue[i];
    const { x, z, a, at, segments } = here;
    for (const k of [-fullLock, fullLock]) {
      if (clearance.radius(x - sin(a) / k, z + cos(a) / k) < turnRadius + 0.6)
        continue;
      // Reject obvious failures cheaply before the continuous check.
      if (
        ![0.5, 0.25, 0.75, 0.125, 0.875].every((fraction) => {
          const p = courseAt(here, k, fraction * arc);
          return fitsHull(water, occupied, p.x, p.z, p.a);
        })
      )
        continue;
      const plan = loopPlan(from, here, k, arc);
      if (safePassage(plan, water, world)) return plan;
    }
    if (segments.length >= 12) continue;
    const tight =
      Math.hypot(x - from.x, z - from.z) < 0.5 && clearance(x, z, a) < 0.26;
    for (const step of tight ? [0.05, 0.14, 0.42] : [0.51, 1.22])
      for (const gear of [1, -1])
        for (const lock of [0, 1, -1, 0.5, -0.5]) {
          const k = fullLock * lock;
          const guide = (d) => courseAt(here, k, gear * d);
          const p = guide(step);
          const scale = step < 0.2 ? 75 : 4;
          const key = [
            scale,
            round(p.x * scale),
            round(p.z * scale),
            round(3 * p.a * scale),
          ].join(",");
          if (seen.has(key) || !fitsHull(water, occupied, p.x, p.z, p.a))
            continue;
          if (!sweepFits(water, occupied, guide, 0, step)) continue;
          seen.add(key);
          const end = at + step;
          queue.push({
            ...p,
            at: end,
            segments: [...segments, { x, z, a, k, gear, at, end }],
          });
        }
  }
  return null;
}
