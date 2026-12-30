import { plantMark, hedgerow, fitsPlant } from "../plants/garden.mjs";
import { nursery } from "../plants/nursery";

// Pointer motion only changes a small ghost. While dragging, previews of
// the whole row are coalesced by the same worker as terrain edits. Release
// saves one atomic garden action regardless of the number of placements.
export function plantTool(
  scene,
  canvas,
  ring,
  forms,
  map,
  height,
  read,
  preview,
  save,
  blocked,
) {
  const plants = nursery(forms, map);
  scene.add(plants.root);
  let stroke = null,
    append = null,
    lastSent = 0;
  let painted = null,
    owner = null;
  function hide() {
    plants.hide();
    ring.visible = false;
    delete canvas.dataset.plot;
  }
  function markAt(p) {
    return plantMark(read(), p, stroke?.length || 0);
  }
  function show(p) {
    if (!p) {
      hide();
      return;
    }
    const s = read(),
      mark = markAt(p);
    const ok =
      (mark[0] !== 9 || s.type >= 3) &&
      fitsPlant(mark, s.level, height, blocked);
    ring.visible = true;
    ring.position.copy(p);
    ring.scale.setScalar(mark[4]);
    ring.material.color.set(!ok ? 0xff6153 : mark[0] ? 0xe9ffd4 : 0xffba70);
    canvas.dataset.plot = ok ? "valid" : "invalid";
    if (ok && mark[0] && !stroke) {
      plants.show(mark, height, s.level);
    } else plants.hide();
    return ok;
  }
  function plant(p) {
    show(p);
    const s = read(),
      before = stroke.length;
    if (s.specimen === 9 && s.type < 3) return;
    append(p);
    if (before === stroke.length) return;
    const now = performance.now();
    // At most ten terrain packets a second. Drawing still follows the
    // display at its full cadence.
    if (!painted || now - lastSent >= 100) {
      painted = s.garden.concat(stroke);
      preview(painted);
      lastSent = now;
    }
  }
  function start(e, p) {
    if (stroke) return;
    owner = e.pointerId;
    canvas.setPointerCapture(owner);
    canvas.dataset.edit = "garden";
    stroke = [];
    append = hedgerow(read(), height, (mark) => stroke.push(mark), blocked);
    painted = null;
    plant(p);
  }
  function move(e, p) {
    if (stroke) {
      if (e.pointerId === owner) plant(p);
    } else show(p);
  }
  function end(e, cancel = false) {
    if (!stroke || (e && e.pointerId !== owner)) return;
    const list = stroke;
    delete canvas.dataset.edit;
    stroke = owner = append = painted = null;
    hide();
    if (!list.length) return;
    if (cancel) {
      preview(read().garden);
      return;
    }
    save({ garden: read().garden.concat(list) });
  }
  return {
    start,
    move,
    hide,
    end,
    get active() {
      return !!stroke;
    },
  };
}
