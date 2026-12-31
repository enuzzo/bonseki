import { Plane, Raycaster, Vector3 } from "three";
import { hitGround, liveHeight } from "../render/ground-ray.mjs";
import {
  frame,
  home,
  obstacle,
  stretch,
  dimensionsOf,
  tallest,
  towerRadii,
  estimate,
} from "../streets/lot.mjs";
const { max, min, round, hypot, atan2, PI } = Math;
const controls = { floors: "Piani", angle: "Orientamento" };
const errors = {
  edge: "Sposta la casa verso il centro",
  occupied: "Lascia spazio fra le gronde",
  outside: "Scegli un punto sul diorama",
};
const dec = (n) => String(n).replace(".", ",");
const same = (a, b) =>
  a &&
  Object.keys(a).length === Object.keys(b).length &&
  Object.keys(b).every((k) => a[k] === b[k]);

// Pointer previews are SVG marks on the same projection as the lens. They
// never touch the scene colour, depth, mirror, focus reading or PNG.
export function houseTool({
  camera,
  canvas,
  village,
  height,
  readY,
  readStage,
  read,
  save,
}) {
  const cast = new Raycaster(),
    plane = new Plane(new Vector3(0, 1, 0), 0),
    pt = new Vector3();
  let selected = null,
    controlsUI = null,
    onSelection = null;
  let hover = null,
    drag = null,
    denied = "",
    shown = "",
    lastLabel = "",
    needsDraw = true;
  const find = (id) => read().houses.find((h) => h.id === id);
  function choose(id) {
    if (id === selected) return;
    selected = id;
    onSelection?.(selected);
    needsDraw = true;
  }
  function mark(msg) {
    denied = msg;
    needsDraw = true;
  }
  function hide() {
    hover = null;
    mark("");
    delete canvas.dataset.lot;
    if (controlsUI) controlsUI.hidden = true;
    lastLabel = shown = "";
  }
  function attach(el, listen) {
    controlsUI = el;
    onSelection = listen;
    if (el) {
      needsDraw = true;
      listen(selected);
    } else hide();
  }
  function bind(e) {
    cast.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      camera,
    );
  }
  function onPlane(base) {
    plane.constant = -base;
    return cast.ray.intersectPlane(plane, new Vector3());
  }
  const stage = readStage && liveHeight(readStage, () => height.plate);
  function survey(h) {
    const s = read();
    return estimate(h, height, s.level, s.springs?.length ? stage : undefined);
  }
  function ground() {
    const dist = hitGround(cast.ray, readY, height.plate);
    const s = read();
    if (stage && s.springs?.length) {
      const wet = hitGround(
        cast.ray,
        (i) => s.level + readStage(i),
        height.plate,
      );
      if (wet !== null && (dist === null || wet < dist)) {
        const q = cast.ray.at(wet, new Vector3());
        if (q.y > height(q.x, q.z) + 0.001) return q;
      }
    }
    const p = dist === null ? null : cast.ray.at(dist, new Vector3());
    if (p && p.y >= read().level) return p;
    const w = onPlane(read().level);
    return w && height.plate.margin(w.x, w.z) >= 0 ? w : null;
  }
  function hit(p) {
    let h = null;
    const range = p ? cast.ray.origin.distanceTo(p) : Infinity;
    for (const obj of village.plots.values()) {
      if (!obj.geometry.boundingSphere) continue;
      const center = pt
        .copy(obj.geometry.boundingSphere.center)
        .applyMatrix4(obj.matrixWorld);
      const radius = obj.geometry.boundingSphere.radius;
      if (cast.ray.distanceSqToPoint(center) > radius * radius) continue;
      const hits = cast.intersectObject(obj, true);
      if (
        hits.length &&
        hits[0].distance < range + 0.035 &&
        (!h || hits[0].distance < h.distance)
      )
        h = hits[0];
    }
    if (!h) return null;
    const id = (h.object.userData.h ?? h.object.parent.userData.h)?.id;
    const current = find(id);
    return current ? { shape: current, point: h.point } : null;
  }
  function make(p) {
    const s = read(),
      id = s.houses.reduce((v, r) => max(r.id + 1, v), 1);
    return home(s.template, p.x, p.z, id);
  }
  function check(h, except = null) {
    return h ? obstacle(h, read().houses, except, height.plate) : "outside";
  }
  function preview(h, err, kind = "new") {
    hover = h ? { h, kind } : null;
    mark(err);
    canvas.dataset.lot = err || kind;
  }
  function start(e, kind) {
    if (drag || !controlsUI) return;
    bind(e);
    const p = ground(),
      found = kind ? null : hit(p);
    const from = kind ? find(selected) : found?.shape;
    if (!from && !p) {
      hide();
      return;
    }
    const source = from || make(p);
    const axis = kind || (from ? "move" : "new");
    const holder = kind ? e.currentTarget : canvas;
    holder.setPointerCapture(e.pointerId);
    drag = {
      source,
      axis,
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      start: found?.point || p,
      current: source,
      holder,
      changed: false,
    };
    canvas.dataset.edit = "house";
    if (from) choose(source.id);
    if (axis === "angle") {
      const y = survey(source).base;
      const q = onPlane(y);
      drag.turn = q ? atan2(q.x - source.x, q.z - source.z) : null;
      drag.base = y;
    }
    preview(source, check(source, from?.id), axis);
  }
  function move(e) {
    if (!controlsUI || (drag && drag.id !== e.pointerId)) return;
    bind(e);
    if (!drag) {
      if (e.pointerType === "touch") return;
      const p = ground(),
        found = hit(p);
      if (selected) {
        const picked = find(selected);
        if (picked) {
          preview(picked, "", "select");
          return;
        }
      }
      if (found) {
        preview(found.shape, "", "select");
        return;
      }
      if (p) {
        const h = make(p);
        preview(h, check(h));
      } else hide();
      return;
    }
    const { x, y, axis, start, source } = drag;
    const moved = hypot(e.clientX - x, e.clientY - y);
    if (!drag.changed && moved < 5) return;
    drag.changed = true;
    let h = source;
    if (axis === "new") {
      const p = onPlane(start.y);
      if (!p) {
        mark("outside");
        return;
      }
      h = stretch(source, p, source);
    } else if (axis === "move") {
      // Hold the picked point at the same camera height. Adjust once for
      // the new foundations so a move onto higher ground follows the hand.
      const was = survey(source).base;
      let y = start.y;
      for (let i = 0; i < 3; i++) {
        const p = onPlane(y);
        if (!p) {
          mark("outside");
          return;
        }
        h = home(source, source.x + p.x - start.x, source.z + p.z - start.z);
        if (check(h, source.id) === "edge") break;
        const raised = survey(h).base;
        const diff = raised - was + start.y - y;
        if (Math.abs(diff) < 0.009) break;
        y += 0.7 * diff;
      }
    } else if (axis === "floors") {
      h = home({
        ...source,
        floors: source.floors + round((y - e.clientY) / 32),
      });
    } else if (axis === "angle") {
      const p = onPlane(drag.base);
      const step = e.shiftKey ? 15 : 1;
      const turn =
        p && drag.turn !== null
          ? ((atan2(p.x - source.x, p.z - source.z) - drag.turn) * 180) / PI
          : e.clientX - x;
      h = home({
        ...source,
        angle: round((source.angle + turn) / step) * step,
      });
    }
    drag.current = h;
    preview(h, check(h, axis === "new" ? null : source.id), axis);
  }
  function commit(h, isNew) {
    const s = read();
    if (isNew) save({ houses: [...s.houses, h], template: settings(h) });
    else if (!same(find(h.id), h))
      save({
        houses: s.houses.map((a) => (a.id === h.id ? h : a)),
        template: settings(h),
      });
    choose(h.id);
  }
  function settings({ x, z, id, ...template }) {
    return template;
  }
  function end(e, cancel = false) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const { axis, current: h, holder, id, changed, source } = drag;
    const fail = denied;
    drag = null;
    delete canvas.dataset.edit;
    if (holder.hasPointerCapture(id)) holder.releasePointerCapture(id);
    if (cancel) {
      hide();
      return;
    }
    if (fail) return;
    let dst = h;
    if (!changed && controls[axis]) {
      dst = home({
        ...source,
        [axis]:
          axis === "floors"
            ? (source.floors % tallest(source.style)) + 1
            : source.angle + 90,
      });
      const problem = check(dst, source.id);
      if (problem) {
        preview(dst, problem, "select");
        return;
      }
    }
    commit(dst, axis === "new");
    preview(dst, "", "select");
  }
  function change(delta) {
    const src = find(selected);
    if (!src) {
      const shape = home({ ...read().template, ...delta });
      save({ template: settings(shape) });
      hide();
      return;
    }
    const h = home({ ...src, ...delta });
    const fail = check(h, h.id);
    if (fail) {
      preview(h, fail, "select");
      return;
    }
    commit(h, false);
    hide();
  }
  function step(axis) {
    const src = find(selected);
    if (src)
      change(
        axis === "floors"
          ? { floors: (src.floors % tallest(src.style)) + 1 }
          : { angle: src.angle + 90 },
      );
  }
  function remove() {
    if (!selected) return;
    save({ houses: read().houses.filter((h) => h.id !== selected) });
    choose(null);
    hide();
  }
  function clear() {
    end(null, true);
    choose(null);
    hide();
  }
  function sync() {
    if (!find(selected)) choose(null);
    if (!drag) hide();
    needsDraw = true;
  }
  function draw(dirty, enabled) {
    if (!controlsUI) return;
    const ui = controlsUI;
    if (!enabled) {
      if (!ui.hidden) ui.hidden = true;
      needsDraw = true;
      return;
    }
    if (!dirty && !needsDraw) return;
    needsDraw = false;
    const picked = find(selected),
      h = hover?.h || picked;
    if (!h) {
      ui.hidden = true;
      return;
    }
    const selectedOnly =
      !drag && !denied && (h === picked || h.id === selected);
    const hoverOnly = !drag && hover?.kind === "select" && !denied;
    const f = frame(h),
      { base, piles } = survey(h);
    const { peak, walls, level } = dimensionsOf(h);
    function project(x, y, z) {
      pt.set(
        h.x + x * f.c + z * f.s,
        base + y,
        h.z - x * f.s + z * f.c,
      ).project(camera);
      return [
        round((pt.x + 1) * innerWidth * 5) / 10,
        round((1 - pt.y) * innerHeight * 5) / 10,
      ];
    }
    const wallLoop = (t) => [
      project(-f.a, t, -f.b),
      project(f.a, t, -f.b),
      project(f.a, t, f.b),
      project(-f.a, t, f.b),
    ];
    const path = (arr, close = true) =>
      "M" + arr.join("L") + (close ? "Z" : "");
    const corners = wallLoop(0.019),
      eaves = wallLoop(walls);
    const fixed = selectedOnly || hoverOnly;
    let lines = fixed ? "" : path(corners);
    if (fixed) {
      // Mark only the visible feet. A line through the walls would make
      // solid rooms look hollow when viewed from the front.
      const [cx, cz] = f.local(camera.position.x, camera.position.z);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const corner = project(a * (f.a + 0.08), 0.035, b * (f.b + 0.08));
          if (b * cz > f.b)
            lines += path(
              [corner, project(a * (f.a - 0.551), 0.035, b * (f.b + 0.08))],
              false,
            );
          if (a * cx > f.a)
            lines += path(
              [corner, project(a * (f.a + 0.08), 0.035, b * (f.b - 0.551))],
              false,
            );
        }
    }
    if ((!selectedOnly && !hoverOnly) || drag) {
      if (h.style === 3) {
        const { shaft, gallery, cabin } = towerRadii(h);
        const ring = (radius, y) =>
          Array.from({ length: 24 }, (_, j) => {
            const a = (j * PI) / 12;
            return project(radius * Math.sin(a), y, radius * Math.cos(a));
          });
        const foot = ring(shaft, 0),
          neck = ring(shaft * 0.71, walls - 0.48);
        const lamp = ring(cabin, walls),
          cap = ring(cabin, walls + 2.3);
        lines +=
          path(foot) + path(neck) + path(ring(gallery, walls)) + path(cap);
        for (let i = 0; i < 24; i += 6) {
          lines += path([foot[i], neck[i]], false);
          lines += path([lamp[i], cap[i], project(0, walls + 3.1, 0)], false);
        }
        lines += path([project(0, walls + 3.1, 0), project(0, peak, 0)], false);
      } else {
        for (let j = 1; j <= h.floors; j++) lines += path(wallLoop(j * level));
        for (let j = 0; j < 4; j++)
          lines += path([corners[j], eaves[j]], false);
      }
      if (h.style < 2) {
        const n = h.style === 1 ? 1 : 0;
        const a = n ? project(f.a, peak, 0) : project(0, peak, -f.b);
        const b = n ? project(-f.a, peak, 0) : project(0, peak, f.b);
        lines += path(
          [
            eaves[n],
            a,
            eaves[n + 1],
            a,
            b,
            eaves[n + 2],
            b,
            eaves[(n + 3) % 4],
          ],
          false,
        );
      }
    }
    const roof = project(0, peak + 0.51, 0),
      rot = project(0, 0.045, f.b + 1.57);
    const showHandles = selectedOnly || (drag && controls[drag.axis]);
    // The projected entry tick shows which facade faces the garden.
    lines += path([
      project(-0.52, 0.04, f.b),
      project(0, 0.043, f.b + 0.49),
      project(0.52, 0.04, f.b),
    ]);
    ui.hidden = false;
    ui.dataset.invalid = denied ? "true" : "false";
    const label =
      errors[denied] ||
      (drag && drag.axis === "angle"
        ? h.angle + "°"
        : drag && drag.axis === "floors"
          ? h.floors + (h.floors === 1 ? " piano" : " piani")
          : selectedOnly || hoverOnly
            ? ""
            : dec(h.w) + " × " + dec(h.d) + " m" + (piles ? " · Su pali" : ""));
    if (lines !== shown) {
      ui.querySelector(".lot-frame").setAttribute("d", lines);
      ui.querySelector(".lot-fill").setAttribute(
        "d",
        fixed ? "" : path(corners),
      );
      shown = lines;
    }
    if (label !== lastLabel) {
      ui.querySelector(".lot-readout").textContent = label;
      lastLabel = label;
    }
    const low = innerHeight - (innerWidth <= 590 ? 145 : 175);
    function position(el, pos, dy, show, half = 22) {
      const x = pos[0],
        y = pos[1] + dy;
      el.hidden =
        !show || x < 0 || x > innerWidth || y < -112 || y > innerHeight + 112;
      if (!el.hidden)
        el.style.transform =
          "translate3d(" +
          max(half, min(innerWidth - half, x)) +
          "px," +
          max(41, min(low, y)) +
          "px,0) translate(-50%,-50%)";
    }
    position(
      ui.querySelector(".lot-readout"),
      roof,
      showHandles ? -48 : -19,
      !!label,
      107,
    );
    position(ui.querySelector(".lot-height"), roof, -10, showHandles);
    position(ui.querySelector(".lot-angle"), rot, 7, showHandles);
  }
  return {
    attach,
    step,
    start,
    move,
    end,
    draw,
    sync,
    change,
    remove,
    clear,
    hide,
    get active() {
      return !!drag;
    },
    get id() {
      return selected;
    },
  };
}
