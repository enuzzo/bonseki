import * as T from "three";
import {
  strokePoints,
  pathAt,
  distance,
  catchEnd,
  roadDefaults,
  lengths,
} from "../streets/ways.mjs";
import { grade } from "../streets/crossing.mjs";

const lengthOf = (q) => lengths(q).at(-1);
const reach = 2048;
function ribbon(scene) {
  const geom = new T.BufferGeometry();
  const attr = new T.BufferAttribute(
    new Float32Array(2 * reach * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const colour = new T.BufferAttribute(
    new Float32Array(2 * reach * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  geom.setAttribute("position", attr);
  geom.setAttribute("color", colour);
  const indices = [];
  for (let i = 0; i < reach - 1; i++) {
    const k = i * 2;
    indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  geom.setIndex(indices);
  const mesh = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.47,
      depthTest: false,
      depthWrite: false,
      vertexColors: true,
      forceSinglePass: true,
    }),
  );
  scene.add(mesh);
  mesh.layers.set(1);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  const dot = new T.Color();
  function set(q, r) {
    const count = Math.min(reach, q.length);
    mesh.visible = count > 1;
    geom.setDrawRange(0, 6 * Math.max(0, count - 1));
    for (let i = 0; i < count; i++) {
      const p = q[i],
        x = p.dz * r,
        z = -p.dx * r;
      attr.setXYZ(i * 2, p.x - x, p.y + 0.065, p.z - z);
      attr.setXYZ(i * 2 + 1, p.x + x, p.y + 0.065, p.z + z);
      dot.set(p.lifted ? 0xffdb94 : 0xe9ffdc);
      colour.setXYZ(i * 2, dot.r, dot.g, dot.b);
      colour.setXYZ(i * 2 + 1, dot.r, dot.g, dot.b);
    }
    attr.needsUpdate = colour.needsUpdate = true;
  }
  return { mesh, set };
}

export function pathTool(
  scene,
  camera,
  canvas,
  ring,
  height,
  read,
  save,
  select,
  stage = null,
) {
  const guide = ribbon(scene);
  let stroke = null,
    owner = null,
    startXY,
    picked = null,
    view = null;
  const current = () => read().paths?.find((p) => p.id === picked);
  const settings = () => ({ ...roadDefaults, ...read().wayStyle });
  function pick(id = null, open = false) {
    picked = id;
    select?.(picked, open);
  }
  function hide() {
    guide.mesh.visible = false;
    ring.visible = false;
    view = null;
  }
  function clear() {
    hide();
    pick();
  }
  function change(delta) {
    const s = read(),
      road = current();
    const wayStyle = { ...settings(), ...delta };
    save(
      road
        ? {
            wayStyle,
            paths: s.paths.map((w) => (w === road ? { ...w, ...delta } : w)),
          }
        : { wayStyle },
    );
    hide();
  }
  function remove() {
    if (!current()) return;
    const paths = read().paths.filter((w) => w.id !== picked);
    save({ paths });
    clear();
  }
  // An arched deck projects above the river, so tap-testing the bed would
  // miss it. Compare projected edges and centre in the current camera.
  function screenHit(e) {
    const s = read(),
      vec = new T.Vector3();
    let best = Infinity,
      chosen = null;
    for (const w of s.paths || []) {
      const { q } = grade(
        w,
        height,
        s.level,
        [],
        s.springs?.length ? stage : null,
      );
      for (const p of q) {
        vec.set(p.x, p.y, p.z).project(camera);
        const x = (vec.x + 1) * innerWidth * 0.5,
          y = (1 - vec.y) * innerHeight * 0.5;
        if (vec.z > 1 || vec.z < -1) continue;
        const w2 = w.width * 0.5;
        vec.set(p.x + p.dz * w2, p.y, p.z - p.dx * w2).project(camera);
        const reach = Math.max(
          9,
          Math.hypot(
            (vec.x + 1) * innerWidth * 0.5 - x,
            (1 - vec.y) * innerHeight * 0.5 - y,
          ),
        );
        const score = Math.hypot(x - e.clientX, y - e.clientY) / (reach + 5);
        if (score < 1 && score < best) {
          best = score;
          chosen = w;
        }
      }
    }
    return chosen;
  }
  function show(road) {
    if (view === road) return;
    view = road;
    if (road)
      guide.set(
        grade(
          road,
          height,
          read().level,
          [],
          read().springs?.length ? stage : null,
        ).q,
        0.5 * road.width,
      );
    else guide.mesh.visible = false;
  }
  function move(e, p) {
    if (!p) {
      if (!stroke) hide();
      return;
    }
    const params = settings();
    ring.position.copy(p);
    ring.scale.setScalar(params.width * 0.5);
    ring.visible = true;
    ring.material.color.set(
      p.y > read().level + (stage?.(p.x, p.z) ?? 0) + 0.16
        ? 0xf9ffff
        : 0xffe6aa,
    );
    if (!stroke) {
      const road = pathAt(
        read().paths,
        [p.x, p.z],
        undefined,
        height.plate,
      )?.way;
      show(road || null);
      return;
    }
    if (e.pointerId !== owner) return;
    const point = [p.x, p.z];
    if (e.shiftKey) stroke.length = 1;
    if (distance(point, stroke.at(-1)) < 0.142 || stroke.length >= 1350) return;
    stroke.push(point);
    const points = strokePoints(
      stroke,
      params.width,
      params.paving,
      height.plate,
    );
    if (points.length >= 2) show({ ...params, points });
  }
  function start(e, p) {
    if (stroke || !p) return;
    hide();
    owner = e.pointerId;
    canvas.setPointerCapture(owner);
    canvas.dataset.edit = "path";
    startXY = [e.clientX, e.clientY];
    stroke = [catchEnd([p.x, p.z], read())];
  }
  function end(e, cancel = false) {
    if (!stroke || (e && e.pointerId !== owner)) return;
    const raw = stroke;
    stroke = owner = null;
    hide();
    delete canvas.dataset.edit;
    if (cancel) return;
    const s = read(),
      way = settings();
    if (distance(startXY, [e.clientX, e.clientY]) < 5) {
      const path =
        screenHit(e) ?? pathAt(s.paths, raw[0], undefined, height.plate)?.way;
      if (path) {
        const { id, points, ...style } = path;
        save({ wayStyle: { ...way, ...style } });
        pick(id, true);
      } else pick();
      return;
    }
    if (raw.length < 2) return;
    raw[raw.length - 1] = catchEnd(raw.at(-1), s);
    const points = strokePoints(raw, way.width, way.paving, height.plate);
    if (points.length < 2 || lengthOf(points) < 0.48) return;
    const id = (s.paths ?? []).reduce((a, p) => Math.max(a, p.id), 0) + 1;
    save({ paths: [...(s.paths ?? []), { id, points, ...way }] });
    pick(id);
  }
  return {
    start,
    move,
    end,
    remove,
    change,
    hide,
    clear,
    sync() {
      view = null;
      if (picked && !current()) clear();
    },
    get active() {
      return !!stroke;
    },
    get id() {
      return picked;
    },
  };
}
