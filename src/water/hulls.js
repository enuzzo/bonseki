// Draws the lids that keep the sea out of the boats (see hulls.mjs).
import * as T from "three";
import { lids } from "./hulls.mjs";

export function dryHulls(scene) {
  const mesh = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }),
  );
  mesh.frustumCulled = false;
  // After the picture of the solid things, before the water.
  mesh.renderOrder = -998;
  mesh.layers.set(1);
  scene.add(mesh);
  return {
    set(things, level) {
      const points = lids(things, level);
      mesh.geometry.dispose();
      mesh.geometry = new T.BufferGeometry();
      mesh.geometry.setAttribute("position", new T.BufferAttribute(points, 3));
      mesh.visible = points.length > 0;
    },
  };
}
