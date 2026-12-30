import { readPassage } from "./pilot.mjs";

// A fixed strip per plan. Share the distance parameter of the pilot so
// steering, reversals and the closed loop agree without a second clock.
export function itinerary(plan) {
  const guide = readPassage(plan);
  const approach = Math.abs(plan.length);
  const nodes = [],
    strands = [],
    indices = [];
  function span(from, length, gear, loop) {
    if (length <= 0) return;
    const steps = Math.ceil(length / 0.145);
    for (let i = 0; i <= steps; i++) {
      const along = from + (length * i) / steps;
      const { x, z, a } = guide(along);
      const n = nodes.length / 3;
      for (const side of [-1, 1]) {
        nodes.push(x, side, z);
        strands.push(along - approach, a, gear, loop);
      }
      if (i) indices.push(n - 2, n, n - 1, n - 1, n, n + 1);
    }
  }
  if (plan.approach) {
    for (const s of plan.approach) span(s.at, s.end - s.at, s.gear, 0);
  } else span(0, approach, Math.sign(plan.length), 0);
  span(approach, plan.arc, 1, 1);
  return {
    positions: new Float32Array(nodes),
    strands: new Float32Array(strands),
    indices: new Uint16Array(indices),
    gap: plan.arc / Math.max(3, Math.round(plan.arc / 5.2)),
    approach,
  };
}
