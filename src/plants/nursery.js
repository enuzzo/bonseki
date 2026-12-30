import { padID } from "./watergarden.mjs";
import * as T from "three";
import { paintPlot } from "./garden.mjs";
import { treeStart } from "./arboretum.mjs";
import { sampleTwigs } from "./sprout.mjs";

// A small independent batch. The preview shares the finished model's
// vertices and transforms. It never writes depth into the photographic set.
export function nursery(forms, atlas, sample = false) {
  const root = new T.Group();
  const pool = new Map();
  const t = new T.Object3D(),
    tint = new T.Color();
  function prepare(tree) {
    const options = {
      vertexColors: true,
      side: T.DoubleSide,
      ...(tree ? { map: atlas, alphaTest: sample ? 0.29 : 0.16 } : {}),
    };
    const m = sample
      ? new T.MeshLambertMaterial(options)
      : new T.MeshBasicMaterial({
          ...options,
          transparent: true,
          opacity: 0.73,
          depthWrite: false,
          forceSinglePass: true,
        });
    if (tree) {
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n diffuseColor.rgb/=max(.1,diffuseColor.a/opacity);",
        );
      };
    }
    return m;
  }
  const trees = prepare(true),
    others = prepare(false);
  const leafy = new Map();
  function add(i, c, x, y, z, w, h, d, az = 0, tilt = 0) {
    let item = pool.get(i);
    if (!item) {
      const isTree = i >= treeStart && i < padID;
      const groupSize = isTree || i === 12 ? 1 : i === 10 ? 15 : 58;
      item = new T.InstancedMesh(forms[i], isTree ? trees : others, groupSize);
      item.count = 0;
      item.frustumCulled = false;
      item.layers.set(sample ? 0 : 1);
      item.renderOrder = 8;
      item.castShadow = false;
      item.receiveShadow = false;
      root.add(item);
      if (isTree) {
        const mesh = new T.InstancedMesh(
          sampleTwigs(forms[i], i - treeStart),
          trees,
          1,
        );
        mesh.layers.set(sample ? 0 : 1);
        mesh.frustumCulled = false;
        mesh.renderOrder = 8;
        root.add(mesh);
        leafy.set(i, mesh);
      }
      pool.set(i, item);
    }
    t.position.set(x, y, z);
    t.rotation.set(0, az, tilt, "YXZ");
    t.scale.set(w, h, d);
    t.updateMatrix();
    item.setMatrixAt(item.count, t.matrix);
    item.setColorAt(item.count, tint.set(c));
    item.count++;
    item.visible = true;
    const leaf = leafy.get(i);
    if (leaf) {
      leaf.visible = true;
      leaf.setMatrixAt(0, t.matrix);
      leaf.setColorAt(0, tint);
      leaf.instanceMatrix.needsUpdate = leaf.instanceColor.needsUpdate = true;
      if (sample) {
        leaf.computeBoundingBox();
        leaf.computeBoundingSphere();
      }
    }
  }
  function show(mark, at, level) {
    for (const g of leafy.values()) g.visible = false;
    for (const g of pool.values()) {
      g.count = 0;
      g.visible = false;
    }
    paintPlot(mark, at, level, add);
    for (const g of pool.values())
      if (g.count) {
        g.instanceMatrix.needsUpdate = g.instanceColor.needsUpdate = true;
        if (sample) {
          g.computeBoundingBox();
          g.computeBoundingSphere();
        }
      }
    root.visible = mark[0] !== 0;
  }
  function dispose() {
    for (const g of leafy.values()) {
      g.dispose();
      g.geometry.dispose();
    }
    leafy.clear();
    for (const g of pool.values()) g.dispose();
    pool.clear();
    trees.dispose();
    others.dispose();
    root.clear();
  }
  root.visible = false;
  return {
    root,
    show,
    dispose,
    hide: () => {
      root.visible = false;
    },
  };
}
