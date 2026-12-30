import * as T from "three";
import { smallPlants, sedgeDetail } from "./undergrowth.mjs";
import { meadow } from "./meadow.mjs";

// The footprint and the plants casting a shadow never depend on the user’s
// viewpoint. The main shot draws only visible stands. Thin folded leaves
// get a second strip of triangles once their breadth can actually be read.
export function herbarium(scene, forms, forest, material, u, canvas) {
  const shot = new T.Matrix4(),
    frustum = new T.Frustum(),
    ball = new T.Sphere();
  const closeSedge = meadow("sedge");
  const stand = (shape) => ({ shape, mesh: null, list: [], last: [] });
  const stands = smallPlants.map((k) => ({
    k,
    far: stand(forms[k]),
    near: k === 9 ? stand(closeSedge) : null,
  }));
  let built = -1;
  function upload(target, source, rebuild) {
    const { list, last, shape } = target;
    let { mesh } = target;
    const count = list.length;
    if (mesh) mesh.visible = !!count;
    if (!count) {
      target.last.length = 0;
      return 0;
    }
    if (!mesh || count > mesh.instanceMatrix.count) {
      const size = Math.max(16, Math.ceil(1.33 * count));
      if (mesh) {
        scene.remove(mesh);
        mesh.dispose();
      }
      target.mesh = mesh = new T.InstancedMesh(shape, material, size);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor = new T.InstancedBufferAttribute(
        new Float32Array(3 * size),
        3,
      ).setUsage(T.DynamicDrawUsage);
      mesh.layers.set(1);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.raycast = () => {};
      scene.add(mesh);
      rebuild = true;
    }
    mesh.count = count;
    if (
      !rebuild &&
      count === last.length &&
      list.every((v, i) => v === last[i])
    )
      return count;
    for (const [a, b] of [
      [mesh.instanceMatrix, source.instanceMatrix],
      [mesh.instanceColor, source.instanceColor],
    ]) {
      const size = a.itemSize;
      for (let j = 0; j < count; j++) {
        const at = list[j] * size;
        for (let l = 0; l < size; l++) a.array[j * size + l] = b.array[at + l];
      }
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * size);
      a.needsUpdate = true;
    }
    target.last = list;
    target.list = last;
    return count;
  }
  function select(view, revision, enabled) {
    view.updateMatrixWorld();
    shot.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
    frustum.setFromProjectionMatrix(shot);
    const v = view.matrixWorldInverse.elements;
    const px = u.res.value.y * view.projectionMatrix.elements[5] * 0.5;
    let coarse = 0,
      fine = 0,
      total = 0;
    for (const { k, far, near } of stands) {
      const src = forest[k];
      far.list.length = 0;
      if (near) near.list.length = 0;
      if (src?.visible && enabled) {
        const m = src.instanceMatrix.array;
        total += src.count;
        for (let i = 0; i < src.count; i++) {
          const a = i * 16;
          const x = m[a + 12],
            y = m[a + 13],
            z = m[a + 14];
          const scale = Math.hypot(m[a + 4], m[a + 5], m[a + 6]);
          ball.center.set(x, y + 0.31 * scale, z);
          ball.radius = scale * 1.72;
          if (!frustum.intersectsSphere(ball)) continue;
          const distance = Math.max(
            0.1,
            -(v[2] * x + v[6] * y + v[10] * z + v[14]),
          );
          // Spread an otherwise synchronous transition across the stand.
          const lod = (px * scale) / distance;
          if (near && lod > (src.userData.thresholds?.[i] ?? sedgeDetail(i)))
            near.list.push(i);
          else far.list.push(i);
        }
      }
      coarse += upload(far, src, built !== revision);
      if (near) fine += upload(near, src, built !== revision);
    }
    canvas.dataset.field = [coarse, fine, total].join(",");
    built = revision;
  }
  return { select };
}
