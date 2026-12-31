import { Matrix4 } from "three";
import { plateIn } from "../land/plate.mjs";

// Project the exact footprint onto the studio in CSS. The browser
// caches the soft box-shadows and composites them behind the WebGL canvas.
// It costs no water samples, and the exported PNG stays on transparency.
export function studioShadow() {
  const shadow = document.querySelector(".plinth");
  let previous;
  const model = new Matrix4(),
    css = new Matrix4(),
    result = new Matrix4();
  return (camera, u) => {
    const x = innerWidth * 0.5,
      y = innerHeight * 0.5;
    // The prop is 640 px wide on any plate. The CSS plane's Y points
    // along +Z in the set. Clip space has the opposite vertical direction.
    const { hx, hz } = plateIn(u);
    model.set(
      hx / 320,
      0,
      0,
      -hx,
      0,
      0,
      -0.1,
      u.base.value,
      0,
      hz / 320,
      0,
      -hz,
      0,
      0,
      0,
      1,
    );
    css.set(x, 0, 0, x, 0, -y, 0, y, 0, 0, 1, 0, 0, 0, 0, 1);
    result
      .copy(css)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(model);
    // Homogeneous scale keeps CSS w near 1 even when zooming far out.
    result.multiplyScalar(1 / Math.max(1, result.elements[15]));
    shadow.style.transform = "matrix3d(" + result.elements.join(",") + ")";
    const strength = 1 - u.cloud.value * 0.72;
    const cast = u.sun.value;
    const reach = 24 * strength * (1.46 - cast.y);
    const penumbra = 36 + 18 * (1 - strength);
    const key =
      "0 3px 7px 3px rgb(6 17 20 / .39), 0 2px 27px 5px rgb(6 21 22 / .25), " +
      -cast.x * reach +
      "px " +
      -cast.z * reach +
      "px " +
      penumbra +
      "px 11px rgb(14 25 36 / " +
      (0.12 + 0.26 * strength) +
      ")";
    if (previous !== key) {
      previous = key;
      shadow.style.boxShadow = key;
    }
  };
}
