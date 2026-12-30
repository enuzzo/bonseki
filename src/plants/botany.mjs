// Same path for the generated stem and the leaf attachment in the worker.
export function palmCentre(t = 1) {
  return [1.08 * t * (1.72 - 0.72 * t), t, 0.104 * Math.sin(Math.PI * t)];
}

// Radius in metres before individual scaling. The exposed root fan follows
// the same collar even for small, strongly tilted, hand-planted specimens.
export function palmRadius(t) {
  const u = Math.min(1, Math.max(0, t));
  return (
    0.116 +
    0.052 * (1 - u) ** 3 +
    0.12 * Math.exp(-u * 22) +
    0.043 * u ** 12 +
    0.0034 * Math.sin(41 * u + 1.7 * Math.cos(u * 10))
  );
}
