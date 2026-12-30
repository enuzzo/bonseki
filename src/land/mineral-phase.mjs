// Origin of the shared mineral volume and cut. A 31-bit seed used as
// a distance in metres destroys centimetre detail even in highp floats.
// Keep the low bits and distribute the rest inside one additional metre.
// Choose the phase on the CPU before converting the uniform to float.
export function mineralPhase(seed) {
  const turns = seed >>> 7;
  return (seed & 127) + (Math.imul(turns, 2654435761) >>> 0) / 4294967296;
}
