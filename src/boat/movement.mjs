// Distances in metres, angles in radians in XZ, time in seconds. There is
// deliberately no dependency on the renderer, tools, terrain or presets.
const { cos, sin, abs, min, max, sqrt } = Math;
export function courseAt({ x, z, a }, k, arc) {
  const angle = a + arc * k;
  const arm = abs(k) < 1e-8 ? arc : (2 * sin(arc * k * 0.5)) / k;
  return {
    x: x + arm * cos((a + angle) * 0.5),
    z: z + arm * sin((a + angle) * 0.5),
    a: angle,
  };
}

// A guide can come from an open network, a closed track or sampled curves.
// Each sample reports pose, signed curvature, gear and distance to a stop.
// The consumer can brake in advance of speed limits and tight corners.
export function follow(
  guide,
  {
    speed = 0,
    acceleration = 0.72,
    braking = 1.1,
    lateral = 1.14,
    inReverse = 1.07,
    resolution = 0.095,
    reverseWait = 0.46,
    initial = 0,
  } = {},
) {
  let at = initial,
    velocity = speed,
    hold = 0,
    done = false;
  function limit(p) {
    return min(
      p.limit ?? Infinity,
      p.gear < 0 ? inReverse : Infinity,
      sqrt(lateral / max(0.000001, abs(p.k || 0))),
    );
  }
  function advance(dt, request, clear = () => true) {
    let moved = 0,
      blocked = false;
    // Bound the integration even at low frame rates and near a cusp.
    let remaining = min(0.25, max(0, dt));
    while (remaining > 1e-8 && !done) {
      if (hold > 0) {
        const wait = min(remaining, hold);
        hold -= wait;
        remaining -= wait;
        continue;
      }
      const h = min(
        0.025,
        remaining,
        resolution / max(1, velocity + acceleration * 0.025),
      );
      remaining -= h;
      const here = guide(at),
        stop = here.stop ?? Infinity;
      // The next speed must leave enough room to stop *after* this step.
      // Using sqrt(2 b s) alone misses one frame of braking at reversals.
      const decel = braking * h;
      const ceiling = (r, exitSpeed) =>
        Math.max(
          0,
          sqrt(
            max(
              0,
              exitSpeed * exitSpeed +
                2 * braking * r -
                decel * velocity +
                0.25 * decel * decel,
            ),
          ) -
            0.5 * decel,
        );
      let goal = min(max(0, request), limit(here), ceiling(stop, 0));
      const horizon = min(stop, (velocity * velocity) / (2 * braking) + 0.82);
      for (let j = 0.28; j < horizon; j += 0.31) {
        const next = guide(at + j);
        goal = min(goal, ceiling(max(0, j - 0.31), limit(next)));
      }
      const v = max(
        0,
        min(velocity + acceleration * h, max(velocity - braking * h, goal)),
      );
      const step = min(stop, (velocity + v) * 0.5 * h);
      if (step > 0) {
        const p = guide(at + step);
        // A vehicle can check the entire motion between poses when its
        // environment is edited, even during braking or a slow frame.
        if (!clear(p.x, p.z, p.a, guide, at, at + step)) {
          velocity = 0;
          blocked = true;
          break;
        }
        moved += step;
        at += step;
      }
      velocity = v;
      if (step >= stop) {
        velocity = 0;
        if (here.end) done = true;
        else hold = reverseWait;
      }
    }
    const p = guide(at);
    return {
      ...p,
      speed: velocity * (p.gear ?? 1),
      distance: at,
      moved,
      blocked,
      done,
    };
  }
  return { advance, read: () => advance(0, 0) };
}

// A distance-sampled trail for any emitter. Preserve old positions in
// world space as the vehicle steers. A stopped emitter decays in time.
export function traces(count, gap) {
  const points = new Float32Array(count * 4);
  let lastX = 0,
    lastZ = 0,
    fill = 0;
  function step(x, z, dt, force, fade = 5.8) {
    if (!fill) {
      lastX = x;
      lastZ = z;
      fill = 1;
    }
    for (let i = 1; i < fill; i++)
      points[i * 4 + 3] = max(0, points[i * 4 + 3] - dt / fade);
    const length = Math.hypot(x - lastX, z - lastZ);
    if (length >= gap) {
      points.copyWithin(8, 4, 4 * (count - 1));
      points[4] = lastX;
      points[5] = lastZ;
      points[6] = 0;
      points[7] = points[3];
      lastX = x;
      lastZ = z;
      fill = min(count, fill + 1);
    }
    points[0] = x;
    points[1] = z;
    points[2] = 0;
    points[3] = force;
    for (let i = 4; i < fill * 4; i += 4)
      points[i + 2] =
        points[i - 2] +
        Math.hypot(points[i] - points[i - 4], points[i + 1] - points[i - 3]);
    return fill;
  }
  return {
    points,
    step,
    clear: () => {
      fill = 0;
      points.fill(0);
    },
  };
}
