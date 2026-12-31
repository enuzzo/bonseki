import { MathUtils, Spherical, Vector3 } from "three";

// A camera on a fluid head: let go of it while it turns and it runs on for a
// moment, slower and slower. Held still before letting go, it stays put.
// Only the direction of the arm is read, so a drag that slides the view or a
// pinch never starts it, and walking turns the head in the same way.
const memory = 90,
  still = 45,
  slowest = 0.05,
  fastest = 2.6,
  half = 0.11;

// Radians a second at the end of a gesture, from the arms seen on the way.
export function release(seen, now, way = Infinity) {
  const last = seen.at(-1),
    first = seen.find(({ t }) => now - t <= memory);
  if (!last || !first || first === last || now - last.t > still) return [0, 0];
  const dt = Math.max(16, last.t - first.t) / 1000;
  const turn =
    MathUtils.euclideanModulo(last.theta - first.theta + Math.PI, 2 * Math.PI) -
    Math.PI;
  const speed = [turn / dt, (last.phi - first.phi) / dt];
  const total = Math.hypot(...speed);
  // A small correction must not run away: never further than a third of the
  // way the hand has made.
  const limit = Math.min(fastest, (way * Math.LN2) / (3 * half));
  return total < 4 * slowest
    ? [0, 0]
    : speed.map((v) => v * Math.min(1, limit / total));
}

export function coaster(controls, calm = () => false) {
  const camera = controls.object,
    arm = new Vector3(),
    sphere = new Spherical(),
    pointers = new Set();
  let seen = [],
    way = 0,
    speed = [0, 0];
  const read = () =>
    sphere.setFromVector3(arm.copy(camera.position).sub(controls.target));
  function note(t) {
    const { theta, phi } = read(),
      last = seen.at(-1);
    if (last && last.theta === theta && last.phi === phi) return;
    if (last)
      way += Math.hypot(
        Math.atan2(Math.sin(theta - last.theta), Math.cos(theta - last.theta)),
        phi - last.phi,
      );
    seen.push({ t, theta, phi });
    if (seen.length > 24) seen.shift();
  }
  function stop() {
    speed = [0, 0];
    seen = [];
    way = 0;
  }
  controls.addEventListener("change", () => {
    if (pointers.size === 1) note(performance.now());
  });
  controls.domElement.addEventListener(
    "pointerdown",
    (e) => {
      stop();
      pointers.add(e.pointerId);
      if (pointers.size === 1) note(performance.now());
    },
    true,
  );
  for (const type of ["pointerup", "pointercancel"])
    window.addEventListener(
      type,
      (e) => {
        if (!pointers.delete(e.pointerId)) return;
        const lift = type === "pointerup" && !pointers.size && !calm();
        const next = lift ? release(seen, performance.now(), way) : [0, 0];
        stop();
        speed = next;
      },
      true,
    );
  controls.domElement.addEventListener("wheel", stop, {
    capture: true,
    passive: true,
  });
  window.addEventListener("blur", () => {
    pointers.clear();
    stop();
  });
  return {
    stop,
    // Turns the arm by one frame and says whether it did.
    step(dt) {
      if (!dt || (!speed[0] && !speed[1])) return false;
      // The exact way run in this time, whatever the length of the frame.
      const kept = 2 ** (-dt / half),
        run = ((1 - kept) * half) / Math.LN2;
      read();
      sphere.theta += speed[0] * run;
      sphere.phi = MathUtils.clamp(
        sphere.phi + speed[1] * run,
        Math.max(1e-4, controls.minPolarAngle),
        controls.maxPolarAngle,
      );
      camera.position.copy(controls.target).add(arm.setFromSpherical(sphere));
      speed = speed.map((v) => v * kept);
      if (Math.hypot(...speed) < slowest) speed = [0, 0];
      controls.update();
      return true;
    },
  };
}
