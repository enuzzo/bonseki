import { padID, blossomID, lilyLeaf, waterFlower } from "../src/plants/watergarden.mjs";
import * as T from "three";
import { treeStart, treeForms } from "../src/plants/arboretum.mjs";
import { treeGeometry } from "../src/plants/tree.mjs";
import { palmLeaf, palmStem } from "../src/plants/canopy.mjs";
import { shoots } from "../src/plants/shoots";
import { nursery } from "../src/plants/nursery";
import { meadow } from "../src/plants/meadow.mjs";

export function makeSamples() {
  const forms = [];
  forms[1] = meadow("aster");
  forms[9] = meadow("sedge");
  forms[10] = palmLeaf();
  forms[11] = meadow("fern");
  forms[12] = palmStem();
  for (let i = 0; i < treeForms; i++) forms[treeStart + i] = treeGeometry(i);
  const atlas = shoots();
  const plants = nursery(forms, atlas, true);
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  forms[padID] = lilyLeaf();
  forms[blossomID] = waterFlower();
  const size = 128;
  renderer.setSize(size * 2, size * 2);
  const sheet = document.createElement("canvas");
  sheet.width = 9 * size;
  sheet.height = size;
  const ctx = sheet.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const view = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 76);
  const scene = new T.Scene(),
    sky = new T.HemisphereLight(0xfffaff, 0xffdb9c, 2.1);
  const light = new T.DirectionalLight(0xfff5e1, 2.5);
  light.position.set(-5, 9, 3);
  scene.add(sky, light, plants.root);
  for (let k = 1; k <= 9; k++) {
    plants.show(
      [k, 0, 0, k === 9 ? 1.44 : 1, k === 9 ? 0.42 : 0.6, 171 + 56 * k],
      () => (k === 9 ? -1 : 0),
      k === 9 ? 0 : -1,
    );
    const bounds = new T.Box3();
    for (const part of plants.root.children)
      if (part.visible) bounds.expandByObject(part);
    const mid = bounds.getCenter(new T.Vector3()),
      d = bounds.getSize(new T.Vector3());
    view.position
      .copy(mid)
      .add(new T.Vector3(-3, k === 9 ? 24 : k > 5 ? 10 : 4, 19));
    view.lookAt(mid);
    view.zoom = k === 9 ? 1.76 / Math.max(d.x, d.z) : 1.94 / Math.max(d.x, d.y);
    view.updateProjectionMatrix();
    renderer.render(scene, view);
    ctx.drawImage(renderer.domElement, (k - 1) * size, 0, size, size);
  }
  plants.dispose();
  for (const g of forms) g?.dispose();
  atlas.dispose();
  renderer.dispose();
  return sheet.toDataURL("image/png");
}
