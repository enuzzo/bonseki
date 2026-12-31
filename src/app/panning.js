import { MOUSE, TOUCH, MathUtils } from "three";

// One set of gestures for the water, the village and the cove. OrbitControls
// owns pointer capture, pinch distance and the camera's local right/up axes.
// Resolve intent BEFORE either focus or the drawing tools see pointerdown.
export function cameraHand(
  controls,
  { hide, move, depth, bounds, painting, shiftForTool, freeHeight, free },
) {
  const surface = controls.domElement,
    camera = controls.object;
  const pointers = new Set();
  let selected = false,
    held = false,
    dragging = false,
    keys = false;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  // Right drag pulls the world even with a brush active. Alt+right
  // keeps the previous orbit shortcut available without switching tools.
  controls.mouseButtons.RIGHT = MOUSE.PAN;
  const available = () => held || selected;
  function refresh() {
    if (dragging || available()) {
      hide();
      surface.dataset.pan = dragging ? "drag" : "ready";
    } else delete surface.dataset.pan;
  }
  window.addEventListener(
    "pointerdown",
    () => {
      keys = false;
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    if (e.key === "Tab" || e.key.startsWith("Arrow")) keys = true;
    if (
      e.code !== "Space" ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.isComposing
    )
      return;
    const field = e.target;
    if (
      field.isContentEditable ||
      field.matches?.(
        'textarea,select,input:not([type="range"]),[aria-expanded="true"],[role="listbox"]',
      ) ||
      (keys && field.matches?.('button,a,input,[role="option"]'))
    )
      return;
    if (pointers.size && !held) return; // a stroke is committed until up
    e.preventDefault();
    if (held || e.repeat) return;
    held = true;
    refresh();
  });
  const release = () => {
    held = false;
    refresh();
  };
  window.addEventListener(
    "keyup",
    (e) => {
      if (e.code === "Space") release();
    },
    true,
  );
  function finish(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) {
      dragging = false;
      controls.panSpeed = 1;
      refresh();
    }
  }
  window.addEventListener("blur", () => {
    held = false;
    // Cancel OrbitControls' matching pointer as well, including mouse-up
    // events which happen in another app while the window has lost focus.
    for (const id of [...pointers]) {
      if (surface.hasPointerCapture(id))
        surface.dispatchEvent(
          new PointerEvent("pointercancel", { pointerId: id, bubbles: true }),
        );
      finish({ pointerId: id });
    }
    refresh();
  });
  surface.addEventListener(
    "pointerdown",
    (e) => {
      pointers.add(e.pointerId);
      const touch = e.pointerType === "touch";
      const modifier = e.ctrlKey || e.metaKey || e.shiftKey;
      const toolGesture =
        e.shiftKey && !e.ctrlKey && !e.metaKey && shiftForTool?.();
      // OrbitControls inverts the assigned ROTATE/PAN button on modifiers.
      controls.mouseButtons.LEFT =
        available() && !modifier ? MOUSE.PAN : MOUSE.ROTATE;
      controls.mouseButtons.RIGHT =
        e.altKey !== modifier ? MOUSE.ROTATE : MOUSE.PAN;
      controls.touches.ONE = available() ? TOUCH.PAN : TOUCH.ROTATE;
      dragging = touch
        ? available() || (pointers.size === 2 && !painting?.())
        : (e.button === 0 && (available() || (modifier && !toolGesture))) ||
          (e.button === 2 && !e.altKey);
      controls.panSpeed = 1;
      if (dragging) {
        const z = depth?.();
        if (z > 0 && pointers.size === 1)
          controls.panSpeed = MathUtils.clamp(
            z / controls.getDistance(),
            0.25,
            2.5,
          );
        refresh();
      }
    },
    true,
  );
  surface.addEventListener(
    "pointermove",
    (e) => {
      if (dragging && pointers.has(e.pointerId)) move?.();
    },
    true,
  );
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    surface.addEventListener(name, finish, true);

  // The target may be off centre, but a long swipe cannot lose the entire
  // square. Move both ends of the arm together to keep the viewing angle.
  controls.addEventListener("change", () => {
    if (free?.()) return;
    const [span, level, clearance, depth = span] = bounds();
    const reach = Math.max(span, depth);
    const t = controls.target;
    const dx = MathUtils.clamp(t.x, -span, span) - t.x;
    const dz = MathUtils.clamp(t.z, -depth, depth) - t.z;
    // After dollying in, keep a slice of the horizon available even
    // when the camera is almost level and the user pans straight up.
    const limit =
      camera.isPerspectiveCamera && !freeHeight?.()
        ? Math.min(
            reach * 0.43,
            controls.getDistance() *
              Math.tan((camera.fov * Math.PI) / 360) *
              0.94 +
              Math.abs(camera.position.y - t.y) * 0.65,
          )
        : reach * 0.43;
    const dy = Math.max(
      clearance == null ? -Infinity : level + clearance - camera.position.y,
      MathUtils.clamp(t.y, level - limit, level + limit) - t.y,
    );
    if (dx || dy || dz) {
      camera.position.x += dx;
      t.x += dx;
      camera.position.y += dy;
      t.y += dy;
      camera.position.z += dz;
      t.z += dz;
      camera.updateMatrixWorld();
    }
  });
  return {
    get active() {
      return dragging || available();
    },
    get selected() {
      return selected;
    },
    set selected(value) {
      selected = !!value;
      refresh();
    },
  };
}
