// Tilt the existing daylight arc, not the camera or the wind. The correction
// vanishes at the two horizon crossings. Preserve the normalized azimuth,
// including at high noon, where looking straight down is singular.
export function tiltDaylight(dir, lift, hour) {
  if (!lift || hour <= 6 || hour >= 18) return dir;
  const u = Math.min(1, Math.sin(((hour - 6) * Math.PI) / 12) * 1.76);
  const turn = ((lift * Math.PI) / 180) * u * u * (3 - 2 * u);
  const plane = Math.hypot(dir.x, dir.z);
  if (plane < 1e-8) return dir;
  const altitude = Math.atan2(dir.y, plane);
  const goal = Math.min(1.46, Math.max(0.039, altitude + turn));
  const scale = Math.cos(goal) / plane;
  dir.x *= scale;
  dir.z *= scale;
  dir.y = Math.sin(goal);
  return dir;
}

// The blue hour, for a place that has one (`twilight`): from a little after
// sunset until the last light is gone, towards half past ten. Dawn mirrors it.
export function blueHour({ twilight = 0, hour }) {
  const low = -Math.sin(((hour - 6) * Math.PI) / 12),
    ease = (a, b) => {
      const t = Math.min(1, Math.max(0, (low - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  return (twilight / 100) * ease(0.04, 0.3) * (1 - ease(0.74, 0.92));
}

// Relative exposure for the two sources. The camera, clock and physical
// direction of the waves are independent of this turn of the lighting rig.
export function daylight(state, day, golden) {
  const { direct = 50, cloud = 0, sunTurn = 0, amber = 0, type } = state;
  const overcast = cloud / 100;
  const key = (direct - 50) / 50;
  // Daylight only. Cloud scatters the beam and narrows the available contrast.
  const dawn = day * (1 - 0.78 * golden);
  const beam = (0.29 + day * 2.35) * (1 - 0.83 * overcast) + 2.1 * golden;
  const fill = 0.51 + day * 1.13 + 0.36 * golden;
  const gain = key * dawn;
  const strength = gain * (key > 0 ? 1.12 * (1 - overcast) : 1);
  return {
    angle: (sunTurn * Math.PI) / 180,
    sun: beam * (1 + strength),
    sky: fill * (1 - 0.55 * gain * (1 - overcast)),
    // The projected canopy darkens the static surfaces, including where the
    // main physical light is already dimmed. A diffuse sky leaves no hard cut.
    beam: 1 + strength,
    // A unitless artistic coefficient independent of suspended particles.
    amber: type === 3 || type === 4 ? amber * 0.01 : 0,
  };
}
