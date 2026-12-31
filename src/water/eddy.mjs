import { plate } from "../land/plate.mjs";
// Surface-only correction in the spare BA channels of the shoreline map.
// Leave the worker's depth-integrated discharge and the hull support intact.
// Thicknesses and velocities are in metres and reference m/s respectively.
const { hypot, exp, min, max, floor, ceil } = Math;
export function wakeMap(field, flow, rocks, p = plate()) {
  const { nx: n, nz: rows, pitch: dx } = p;
  let active = 0,
    altered = 0;
  for (let j = 2; j < field.length; j += 4) field[j] = field[j + 1] = 0;
  if (!flow || !rocks.length) return { active, altered };
  for (const [x, z, D, height] of rocks) {
    const X = (x + p.hx) / dx,
      Z = (z + p.hz) / dx;
    if (X < 0 || Z < 0 || X >= n - 1 || Z >= rows - 1) continue;
    const ij = floor(X) + n * floor(Z);
    const a = X % 1,
      b = Z % 1;
    let ux = 0,
      uz = 0;
    // Read a smoothed direction even when the rock straddles the shore.
    for (let k = 0; k < 4; k++) {
      const w = (k & 1 ? a : 1 - a) * (k & 2 ? b : 1 - b),
        j = 4 * (ij + (k & 1) + (k & 2 ? n : 0));
      ux += flow[j] * w;
      uz += flow[j + 1] * w;
    }
    const v = hypot(ux, uz);
    if (v < 0.035 || D < 0.34) continue;
    // height is signed relative to the water surface. A submerged
    // protrusion makes a weaker surface imprint than an exposed one.
    const emergence = min(1, max(0, 1.04 + height / (D * 0.54)));
    if (emergence <= 0) continue;
    const energy = emergence * min(1.14, D / 0.84) * v;
    const tx = ux / v,
      tz = uz / v,
      width = 0.42 + 0.1 * emergence;
    const radius = ceil((3.2 * D) / dx) + 1;
    active++;
    for (
      let r = max(0, floor(Z) - radius);
      r <= min(rows - 1, ceil(Z) + radius);
      r++
    )
      for (
        let c = max(0, floor(X) - radius);
        c <= min(n - 1, ceil(X) + radius);
        c++
      ) {
        const j = (c + n * r) * 4;
        if (flow[j + 3] <= 0) continue;
        const u = ((c - X) * dx) / D,
          w = ((r - Z) * dx) / D;
        const along = u * tx + w * tz;
        const side = w * tx - u * tz;
        if (along < -1.65 || along > 3.18 || Math.abs(side) > 1.82) continue;
        // Perturbation from psi = -A y exp(-r^2/2). Its transverse
        // derivative creates a slow wake with accelerated shoulders.
        const length = along < 0.34 ? 0.6 : 0.97;
        const forward = (along - 0.34) / length,
          lateral = side / width;
        const weight =
          energy * exp(-0.5 * (forward * forward + lateral * lateral));
        const du = -1.24 * weight * (1 - lateral * lateral);
        const dv = (-1.24 * weight * side * forward) / length;
        field[j + 2] += du * tx - dv * tz;
        field[j + 3] += du * tz + dv * tx;
      }
  }
  // Blend overlapping obstructions into one streak. Bound it by the local
  // stream so dry and slack cells cannot power a jet.
  for (let j = 0; j < field.length; j += 4) {
    let x = field[j + 2],
      z = field[j + 3];
    const correction = hypot(x, z);
    if (!correction) continue;
    const u = flow[j],
      v = flow[j + 1];
    const scale = min(1, (1.2 * hypot(u, v)) / correction);
    field[j + 2] = x * scale;
    field[j + 3] = z * scale;
    if (scale * correction > 0.01) altered++;
  }
  return { active, altered };
}

// Use exactly the same superficial drift to carry reflected light, bubbles
// and foam memory. Oscillation is confined to the wake, in stream time.
export const surfaceDrift = `
uniform float vortices;
vec2 threadVelocity(vec2 q,vec2 flowHere,vec2 delta,float clock){
  float deficit=length(delta);
  if(deficit<.002||vortices<.001)return flowHere;
  vec2 axis=flowHere/max(.02,length(flowHere));
  float s=-q.y+.12*dot(q,axis);
  float phase=3.15*s-clock*3.47+sin(dot(q,vec2(1.1,1.6))+.41*clock);
  return flowHere+vortices*(delta+.23*vec2(-axis.y,axis.x)*deficit*sin(phase));
}
`;
