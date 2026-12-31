import { MathUtils, Vector3 } from "three";
import { frame } from "../streets/lot.mjs";
import { dimensionsOf } from "../streets/stature.mjs";

// Walking through a place. The arm between the eye and the orbit centre is
// carried along whole, so lens, focus and zoom go on working as they do from
// outside. What changes is the hand: with the eye over the plate a drag turns
// the head, from outside it still turns the whole miniature.
const keys = {
  KeyW: [0, 0, 1],
  KeyS: [0, 0, -1],
  KeyA: [-1, 0, 0],
  KeyD: [1, 0, 0],
  KeyE: [0, 1, 0],
  KeyQ: [0, -1, 0],
};
const typing =
  'textarea,select,input:not([type="range"]):not([type="checkbox"]),[contenteditable]:not([contenteditable="false"])';

export const pace = (arm, hurry) =>
  MathUtils.clamp(arm * 0.28, 1.6, 26) * (hurry ? 2.6 : 1);

// Slide along the walls of the houses instead of entering them.
export function aside(houses, from, to, base = () => 0, room = 0.35) {
  let [x, z] = to;
  for (const h of houses ?? []) {
    if (from[1] > base(h.x, h.z) + dimensionsOf(h).peak + room) continue;
    const f = frame(h, room);
    if (!f.covers(x, z) || f.covers(from[0], from[2])) continue;
    let [u, v] = f.local(x, z);
    const [p, q] = f.local(from[0], from[2]);
    if (Math.abs(p) >= f.a) u = Math.sign(p) * f.a;
    else if (Math.abs(q) >= f.b) v = Math.sign(q) * f.b;
    [x, z] = f.world(u, v);
  }
  return [x, z];
}

export function walker(controls, { start, room, houses, base }) {
  const camera = controls.object,
    held = new Set(),
    speed = new Vector3(),
    wish = new Vector3(),
    ahead = new Vector3(),
    side = new Vector3(),
    eye = new Vector3(),
    centre = new Vector3();
  const outside = {
    maxPolarAngle: controls.maxPolarAngle,
    rotateSpeed: controls.rotateSpeed,
  };
  let walking = false,
    turning = false,
    hurry = false;
  function remember() {
    eye.copy(camera.position);
    centre.copy(controls.target);
  }
  function enter() {
    start();
    if (walking) return;
    walking = true;
    speed.set(0, 0, 0);
    controls.domElement.dataset.walk = "on";
    remember();
  }
  function leave() {
    held.clear();
    speed.set(0, 0, 0);
    if (!walking) return;
    walking = turning = false;
    Object.assign(controls, outside);
    delete controls.domElement.dataset.walk;
  }
  // Neither off the plate nor under the ground, whatever moved the eye.
  function contain(from) {
    const [hx, hz, floor, ceiling] = room();
    const inside = (v, was, half) =>
      MathUtils.clamp(v, Math.min(was, -half), Math.max(was, half));
    const p = camera.position;
    wish.set(
      inside(p.x, from.x, hx * 1.6),
      Math.max(floor, Math.min(p.y, Math.max(from.y, ceiling))),
      inside(p.z, from.z, hz * 1.6),
    );
    controls.target.add(wish.sub(p));
    p.add(wish);
  }
  // Decided when the hand goes down, never halfway through a gesture.
  controls.domElement.addEventListener(
    "pointerdown",
    () => {
      if (!walking) return;
      const [hx, hz] = room(),
        p = camera.position;
      turning = Math.abs(p.x) < hx && Math.abs(p.z) < hz;
      controls.rotateSpeed = turning ? -0.4 : outside.rotateSpeed;
      controls.maxPolarAngle = turning
        ? Math.PI * 0.72
        : Math.max(outside.maxPolarAngle, controls.getPolarAngle());
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    if (e.code.startsWith("Shift")) hurry = true;
    if (
      !keys[e.code] ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.isComposing ||
      e.target.closest?.("dialog") ||
      e.target.matches?.(typing) ||
      document.querySelector("dialog[open]")
    )
      return;
    held.add(e.code);
    enter();
  });
  window.addEventListener(
    "keyup",
    (e) => {
      if (e.code.startsWith("Shift")) hurry = false;
      held.delete(e.code);
      // A Mac sends no keyup for letters released while Command is down.
      if (e.key === "Meta") held.clear();
    },
    true,
  );
  window.addEventListener("blur", () => {
    held.clear();
    hurry = false;
  });
  // OrbitControls has just swung the eye round its centre. Give the swing to
  // the centre instead: same direction, same arm, and the feet stay put.
  controls.addEventListener("change", () => {
    if (!walking) return;
    const swung =
      turning &&
      centre.distanceToSquared(controls.target) < 1e-12 &&
      Math.abs(eye.distanceTo(centre) - camera.position.distanceTo(centre)) <
        1e-6;
    if (swung) {
      side.copy(eye).sub(camera.position);
      camera.position.add(side);
      controls.target.add(side);
    }
    contain(eye);
    camera.updateMatrixWorld();
    remember();
  });
  return {
    get active() {
      return walking;
    },
    leave,
    // Moves the eye by one frame and says whether it moved.
    step(dt) {
      if (!walking || !dt) return false;
      // Never tilt while walking: the arm is carried, not swung.
      controls.maxPolarAngle = Math.max(
        controls.maxPolarAngle,
        controls.getPolarAngle(),
      );
      wish.set(0, 0, 0);
      ahead.copy(controls.target).sub(camera.position).setY(0);
      if (ahead.lengthSq() < 1e-8)
        ahead.set(0, 1, 0).applyQuaternion(camera.quaternion).setY(0);
      ahead.normalize();
      side.set(-ahead.z, 0, ahead.x);
      for (const code of held) {
        const [x, y, z] = keys[code];
        wish.addScaledVector(side, x).addScaledVector(ahead, z);
        wish.y += y;
      }
      if (wish.lengthSq() > 1) wish.normalize();
      wish.multiplyScalar(pace(controls.getDistance(), hurry));
      speed.lerp(wish, 1 - Math.exp(-dt / 0.16));
      if (!held.size && speed.lengthSq() < 9e-4) {
        speed.set(0, 0, 0);
        return false;
      }
      eye.copy(camera.position);
      const from = eye.toArray();
      const [x, z] = aside(
        houses(),
        from,
        [from[0] + speed.x * dt, from[2] + speed.z * dt],
        base,
      );
      side.set(x - from[0], speed.y * dt, z - from[2]);
      camera.position.add(side);
      controls.target.add(side);
      contain(eye);
      const moved = camera.position.distanceToSquared(eye) > 1e-12;
      controls.update();
      remember();
      return moved;
    },
  };
}
