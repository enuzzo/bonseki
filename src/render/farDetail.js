import * as T from "three";
import { gradeOf } from "../buildings/grades.mjs";

// A piece is left out when it is thinner than this share of a pixel.
export const farDetail = { share: 0.15 };
const size = new T.Vector2(),
  centre = new T.Vector3(),
  eye = new T.Vector3();

// How much of a graded mesh this camera can resolve. Orthographic cameras (the
// sun, the sky survey) and bodies without grades always get all of it.
export function resolve(renderer, camera, object) {
  const { geometry } = object,
    reach = geometry.userData.reach;
  if (!reach) return;
  let g = 0;
  if (camera.isPerspectiveCamera && farDetail.share > 0) {
    const target = renderer.getRenderTarget();
    const rows = target
      ? target.height
      : renderer.getDrawingBufferSize(size).height;
    const { boundingSphere: ball } = geometry;
    centre.copy(ball.center).applyMatrix4(object.matrixWorld);
    const near = Math.max(
      0,
      eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(centre) -
        ball.radius,
    );
    const pixel = (2 * near) / (camera.projectionMatrix.elements[5] * rows);
    g = Math.max(0, gradeOf(pixel * farDetail.share) - 1);
  }
  geometry.setDrawRange(0, reach[g]);
}
export function thinOut(object) {
  object.onBeforeRender = (renderer, _s, camera, geometry) => {
    if (geometry === object.geometry) resolve(renderer, camera, object);
  };
  object.onBeforeShadow = () => object.geometry.setDrawRange(0, Infinity);
  return object;
}
