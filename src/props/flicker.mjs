// A tired tube. Most of the time it burns; now and then it stutters for less than
// a second, and every sign does so at moments of its own.
const SPELL = 11; // seconds: in each there is one stutter, or none
const roll = (n, seed) => {
  const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// How bright it is at a time in seconds, 1 when all is well.
export function tube(time, seed) {
  const n = Math.floor(time / SPELL),
    r = (k) => roll(n * 9 + k, seed);
  if (r(0) > 0.62) return 1;
  const since = time - n * SPELL - r(1) * (SPELL - 1.5),
    length = 0.35 + 0.75 * r(2);
  if (since < 0 || since > length) return 1;
  // Steps of some fifty milliseconds, no two stutters alike.
  const k = Math.floor(since / 0.055),
    v = roll(n * 131 + k, seed + 3);
  return v < 0.34 ? 0.08 : v < 0.55 ? 0.45 : 1;
}
