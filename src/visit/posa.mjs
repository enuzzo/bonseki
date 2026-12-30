import { frame } from "../streets/lot.mjs";
import { storefrontView } from "../places/street-views.mjs";

// A frontal storefront is a real bookmark, not a crop. Give the
// pavement sign some room on narrow screens. Move eye and target
// together to retain the focal length. Never go through another lot.
export function posaLibera(view, houses, aspect, height = Infinity) {
  // On a short landscape display the lower bar can cover the feet of
  // the board. Leave room both below and above the subject by moving
  // along the ray first. Reframe vertically without pitching the camera.
  const short =
    Math.min(1, Math.max(0, (600 - height) / 175)) *
    Math.min(1, Math.max(0, (aspect - 0.9) / 0.32));
  if (!view?.site || !view.pin || !(aspect < 1.46 || short)) return view;
  const h = houses.find(
    (h) => h.shop && h.x === view.site[0] && h.z === view.site[2],
  );
  if (!h) return view;
  const front = storefrontView(h);
  if (!front.eye.every((x, i) => x === view.eye[i])) return view;
  const delta = view.eye.map((x, i) => x - view.target[i]);
  const distance = Math.hypot(...delta);
  if (!distance) return view;
  const inset = Math.min(1, Math.max(short, (1.46 - aspect) / 0.34));
  const drop = short * Math.min(0.4, 0.29 + Math.max(0, 400 - height) / 720);
  const move = (point, t) =>
    point.map((x, i) => x + (t * delta[i]) / distance - (i === 1 ? drop : 0));
  const lots = houses.map((lot) => frame(lot, 0.13));
  let t = 0;
  // 14% extra width, limited by available space in the lane.
  const length =
    Math.min(
      1.34,
      0.14 * Math.hypot(...view.eye.map((x, i) => x - view.pin[i])),
    ) * inset;
  for (let k = 1; k <= 12; k++) {
    const d = (k * length) / 12;
    const [x, , z] = move(view.eye, d);
    if (lots.some((f) => f.covers(x, z))) break;
    t = d;
  }
  return { ...view, eye: move(view.eye, t), target: move(view.target, t) };
}
