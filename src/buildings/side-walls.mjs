// The blind side of a house in an alley, above the shops: small frosted windows
// at odd heights, most of them dark, a climbing pipe, hoods with a streak under
// each. Only `modern` in architecture.mjs has
// this wall: on the side away from `sign`, from the back corner forward, as
// long as `blind` says.
import { dimensionsOf } from "../streets/stature.mjs";

const WALL = 0.035; // from the edge of the plot to the face of the wall
const blind = (h, f) => h.d * (f % 2 ? 0.466 : 0.683);

export function sideWalls(g, h) {
  const { level } = dimensionsOf(h),
    e = h.variant % 2 ? -1 : 1,
    // A corner shop hangs its tall signs here, towards the front.
    signs = h.corner === e,
    pipe = 0.34;
  g.at(e * (h.w / 2 - WALL), 0, 0, (e * Math.PI) / 2, () => {
    // Along this face the back of the house is at +x for one side, -x for the
    // other.
    const back = (u) => e * (h.d / 2 - 0.1 - u);
    for (let f = 1; f < h.floors; f++) {
      const y = f * level,
        reach = blind(h, f) - 0.2,
        kind = (h.variant + f * 2) % 4,
        put = (name, u, up, tall = 0.5) =>
          u < reach - tall * 0.5 && g.object(name, back(u), y + up, 0.006);
      for (let j = 0; j < 3; j++)
        g.object("pipes_high", back(pipe), y + 0.5 + j - 0.05, 0.004);
      if (kind === 0) {
        put("window_bath", 1.15, 1.75, 0.72);
        g.source(back(1.15), y + 1.75, 0.35, 0xffdba8, 0.45, 1.2);
        put("vents_wall", 1.2, 2.4, 0.9);
      } else if (kind === 1) {
        put("window_stair", 1, 1.5, 0.46);
      } else if (kind === 2) {
        put("window_dark", 1.35, 1.6, 1.15);
        if (!signs) put("shutter_box", 2.4, 1.6, 0.85);
      } else {
        put("vents_wall", 1.25, 2.35, 0.9);
        put("window_bath", 2.3, 1.7, 0.72);
        put("meter_row", 1.2, 1.35, 0.95);
      }
    }
  });
}
