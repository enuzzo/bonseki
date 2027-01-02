// What a height grid cannot show of a cave: the hill over it, in the same ground as
// the rest, and the vault (land/cave.mjs).
import * as T from "three";
import { cavesOf, lidOf, roofOver, shell } from "../land/cave.mjs";
import { hillside } from "../land/bathymetry.mjs";

export function caveRoof(scene, bed, dress) {
  const root = new T.Group();
  scene.add(root);
  let lid = null,
    vault = null,
    dark = null;
  const clear = () => {
    for (const m of [lid, vault]) {
      m?.geometry.dispose();
      m?.removeFromParent();
    }
    lid = vault = null;
  };
  return {
    root,
    set(s, p) {
      clear();
      const caves = cavesOf(s);
      if (!caves) return;
      const { top, cells } = lidOf(s, p, hillside);
      const name = new Map(),
        P = [],
        N = [],
        I = [];
      const height = (k) =>
        top.get(k) ?? hillside(s, p.x(k % p.nx), p.z(Math.floor(k / p.nx)));
      for (const k of top.keys()) {
        name.set(k, P.length / 3);
        const x = p.x(k % p.nx),
          z = p.z(Math.floor(k / p.nx));
        P.push(x, top.get(k), z);
        N.push(
          ...new T.Vector3(
            height(k - 1) - height(k + 1),
            2 * p.pitch,
            height(k - p.nx) - height(k + p.nx),
          ).normalize(),
        );
      }
      for (const n of cells) {
        const [a, b, c, d] = [n, n + 1, n + p.nx, n + p.nx + 1].map((k) =>
          name.get(k),
        );
        I.push(a, c, b, b, c, d);
      }
      const g = new T.BufferGeometry(),
        n = P.length / 3;
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
      g.setAttribute("uv", new T.BufferAttribute(new Float32Array(2 * n), 2));
      g.setAttribute(
        "pigment",
        new T.BufferAttribute(new Float32Array(4 * n), 4),
      );
      g.setAttribute("sink", new T.BufferAttribute(new Float32Array(2 * n), 2));
      g.setAttribute(
        "channelWear",
        new T.BufferAttribute(new Uint8Array(n), 1, true),
      );
      g.setIndex(I);
      lid = new T.Mesh(g, bed.material);
      lid.castShadow = lid.receiveShadow = true;
      if (!dark)
        dress(
          (dark = new T.MeshStandardMaterial({
            color: 0x3a3631,
            roughness: 0.95,
            side: T.DoubleSide,
          })),
        );
      const P2 = caves.map((c) => shell(c, roofOver(s, hillside)));
      const v = new T.BufferGeometry();
      v.setAttribute("position", new T.BufferAttribute(P2[0].position, 3));
      v.setIndex(new T.BufferAttribute(P2[0].index, 1));
      v.computeVertexNormals();
      vault = new T.Mesh(v, dark);
      vault.castShadow = vault.receiveShadow = true;
      root.add(lid, vault);
    },
  };
}
