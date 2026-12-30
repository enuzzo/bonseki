import * as T from "three";
import { treeStart, treeForms } from "./arboretum.mjs";
import { twigShape, speciesOf, shootsOf, branchBounds } from "./sprout.mjs";

// A fixed 48 KiB per form. No buffer of world-space flower positions,
// independent of the number of copies planted in the sandbox.
function branchFrames(forms) {
  const width = 1024,
    height = 3 * treeForms;
  const data = new Float32Array(width * height * 4);
  for (let i = 0; i < treeForms; i++) {
    const table = forms[treeStart + i].userData.shoots;
    if (table.length > width * 3 * 4)
      throw Error("Troppe punte nel prototipo.");
    data.set(table, i * 3 * width * 4);
  }
  const tex = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  tex.needsUpdate = true;
  return { value: tex };
}

export function arbor(scene, forms, forest, leaves, un, canvas) {
  un.shootFrames = branchFrames(forms);
  const canopy = new T.Group();
  scene.add(canopy);
  const batches = new Map(),
    templates = new Map(),
    casters = [];
  const pose = new T.Matrix4(),
    frustum = new T.Frustum(),
    center = new T.Sphere();
  const levels = Array.from({ length: treeForms }, () => []);
  const occupied = new Uint32Array(4);
  const twigs = Array.from({ length: treeForms }, (_, i) =>
    branchBounds(forms[treeStart + i], i),
  );
  const crownMatrix = new T.Matrix4(),
    cluster = new T.Sphere();
  const detail = Array.from({ length: treeForms }, () => []);
  let built = -1,
    summer = false,
    sparse = -1,
    lastSeason = -1;
  function geometry(form, lod, green, reserve, stride) {
    const key = form * 12 + (lod + 1) * 2 + Number(green);
    let g = templates.get(key);
    if (g && g.getAttribute("shootStart").count < reserve) {
      g.dispose();
      g = null;
    }
    if (!g) {
      g = twigShape(speciesOf(form), Math.max(0, lod), green);
      // The layer and stride are constant for an entire terminal mesh.
      const layout = new Float32Array(g.attributes.position.count * 3);
      for (let j = 0; j < layout.length; j += 3) {
        layout[j] = form;
        layout[j + 1] = stride;
        layout[j + 2] = lod === 1 ? 1 : lod >= 3 ? 4 : 2;
      }
      g.setAttribute("shootLayout", new T.BufferAttribute(layout, 3));
      g.setAttribute(
        "shootStart",
        new T.InstancedBufferAttribute(
          new Float32Array(reserve),
          1,
          false,
          stride,
        ).setUsage(T.DynamicDrawUsage),
      );
      templates.set(key, g);
    }
    return g;
  }
  function batch(form, lod, capacity) {
    const key = 6 * form + lod + 1;
    const mirrored = lod < 0;
    const n = lod >= 2 ? twigs[form].width : shootsOf(forms[treeStart + form]);
    if (lod >= 2) capacity *= twigs[form].bounds.length;
    let mesh = batches.get(key);
    const reserve =
      mesh && mesh.instanceMatrix.count >= capacity
        ? mesh.instanceMatrix.count
        : Math.max(16, Math.ceil(capacity * 1.17));
    const g = geometry(form, lod, summer && speciesOf(form) === 4, reserve, n);
    if (!mesh || mesh.instanceMatrix.count < capacity) {
      if (mesh) {
        canopy.remove(mesh);
        mesh.dispose();
      }
      mesh = new T.InstancedMesh(g, leaves.terminals, reserve);
      // One hardware instance per terminal. The spatial packet repeats
      // one tree transform for a whole branch or a complete distant tree.
      mesh.instanceMatrix.meshPerAttribute = n;
      mesh.instanceColor = new T.InstancedBufferAttribute(
        new Float32Array(3 * reserve),
        3,
        false,
        n,
      );
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      mesh.customDepthMaterial = leaves.terminalShadow;
      mesh.layers.set(mirrored ? 2 : 1);
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.count = 0;
      mesh.raycast = () => {};
      batches.set(key, mesh);
      canopy.add(mesh);
    }
    mesh.geometry = g;
    const species = speciesOf(form);
    const bare =
      un.leafMass.value <= 0 ||
      (species !== 1 && species !== 5 && un.season.value === 4) ||
      (species === 4 && un.season.value === 1 && un.blossom.value <= 0);
    g.setDrawRange(0, bare ? g.userData.woodEnd : g.index.count);
    mesh.visible = true;
    return mesh;
  }
  function put(b, src, index, offset = 0) {
    const j = b.count / b.instanceMatrix.meshPerAttribute;
    b.geometry.attributes.shootStart.array[j] = offset;
    const m = src.instanceMatrix.array,
      c = src.instanceColor.array;
    b.instanceMatrix.array.set(m.subarray(index * 16, index * 16 + 16), j * 16);
    b.instanceColor.array.set(c.subarray(index * 3, index * 3 + 3), j * 3);
    b.count += b.instanceMatrix.meshPerAttribute;
  }
  function select(view, revision, dirty, visible) {
    canopy.visible = visible;
    const foliage = un.season.value >= 2;
    const sparseNow =
      (un.leafMass.value <= 0 ? 1 : 0) | (un.blossom.value <= 0 ? 2 : 0);
    if (!visible) {
      built = -1;
      return;
    }
    const reshape =
      revision !== built ||
      sparseNow !== sparse ||
      foliage !== summer ||
      un.season.value !== lastSeason;
    if (!dirty && !reshape) return;
    built = revision;
    sparse = sparseNow;
    lastSeason = un.season.value;
    summer = foliage;
    if (reshape) casters.length = 0;
    for (const [key, b] of batches) {
      if (!reshape && key % 6 === 0) continue;
      b.visible = false;
      b.count = 0;
    }
    view.updateMatrixWorld();
    pose.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pose);
    occupied.fill(0);
    const focal = 0.5 * un.res.value.y * view.projectionMatrix.elements[5];
    const inverse = view.matrixWorldInverse.elements;
    const distance = (p) =>
      -(inverse[2] * p.x + inverse[6] * p.y + inverse[10] * p.z + inverse[14]);
    let total = 0,
      fine = 0,
      blossoms = 0;
    for (let i = 0; i < treeForms; i++) {
      const src = forest[treeStart + i];
      if (!src?.count) continue;
      const n = src.count;
      const { bounds, width } = twigs[i];
      const layers = [];
      const write = (l, k, frame = 0) => {
        const mesh = (layers[l] ??= batch(i, l, n));
        put(mesh, src, k, frame);
        total +=
          (mesh.instanceMatrix.meshPerAttribute *
            mesh.geometry.drawRange.count) /
          3;
      };
      if (reshape) {
        const shadow = batch(i, -1, n);
        casters.push(shadow);
        for (let j = 0; j < n; j++) put(shadow, src, j);
        levels[i] = new Int8Array(n).fill(-1);
        detail[i] = new Uint8Array(n * bounds.length);
      }
      const m = src.instanceMatrix.array;
      for (let j = 0; j < n; j++) {
        const a = j * 16;
        const h = m[a + 5];
        const p = center.center.set(m[a + 12], m[a + 13] + 0.61 * h, m[a + 14]);
        center.radius =
          0.91 *
          Math.max(
            h,
            Math.hypot(m[a], m[a + 2]),
            Math.hypot(m[a + 8], m[a + 10]),
          );
        if (!frustum.intersectsSphere(center)) continue;
        const z = distance(p);
        const px = (focal * h) / Math.max(1, z - 0.18 * center.radius);
        const previous = levels[i][j];
        const factor = (k) => (previous >= k ? 0.9 : 1);
        const lod =
          px > 1024 * factor(3)
            ? 3
            : px > 484 * factor(2)
              ? 2
              : px > 221 * factor(1)
                ? 1
                : 0;
        levels[i][j] = lod;
        occupied[lod]++;
        if (lod < 2) {
          write(lod, j);
          continue;
        }
        crownMatrix.fromArray(m, a);
        for (let q = 0; q < bounds.length; q++) {
          cluster.copy(bounds[q]).applyMatrix4(crownMatrix);
          if (!frustum.intersectsSphere(cluster)) continue;
          const index = j * bounds.length + q;
          const local =
            (focal * h) /
            Math.max(1, distance(cluster.center) - cluster.radius * 0.4);
          const close = local > (detail[i][index] ? 942 : 1050);
          const petal =
            close &&
            !summer &&
            speciesOf(i) === 4 &&
            local > (detail[i][index] === 2 ? 2140 : 2400);
          detail[i][index] = petal ? 2 : Number(close);
          if (close) fine += width;
          if (petal) blossoms += width;
          write(petal ? 4 : close ? 3 : 2, j, q * width);
        }
      }
    }
    for (const [key, b] of batches) {
      if ((!reshape && key % 6 === 0) || !b.visible) continue;
      b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true;
      if (key % 6 >= 3) b.geometry.attributes.shootStart.needsUpdate = true;
    }
    const labels = occupied.join(",");
    if (canvas.dataset.crowns !== labels) canvas.dataset.crowns = labels;
    canvas.dataset.twigTriangles = String(total);
    canvas.dataset.closeShoots = String(fine);
    canvas.dataset.petalShoots = String(blossoms);
  }
  return { select, casters };
}
