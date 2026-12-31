import { plate } from "../land/plate.mjs";
import { Vector3 } from "three";
import { frame, dimensionsOf } from "../streets/lot.mjs";
import { line } from "../streets/ways.mjs";

// A saved project has no public drawing. Sample its own relief and lots
// once, here on the device, with the camera already restored by the editor.
export function bozza(state, camera, height) {
  camera.updateMatrixWorld();
  const v = new Vector3();
  const w = Math.max(500, 388 * camera.aspect),
    h = w / camera.aspect;
  const land = [],
    streets = [],
    houses = [];
  function plot(layer, points) {
    let path = "",
      move = true;
    for (const [x, z, y = Math.max(height(x, z), state.level)] of points) {
      v.set(x, y, z).project(camera);
      if (Math.abs(v.z) > 1 || Math.abs(v.x) > 4 || Math.abs(v.y) > 4) {
        move = true;
        continue;
      }
      path +=
        (move ? "M" : "L") +
        Math.round(500 + v.x * w) +
        " " +
        Math.round(388 - v.y * h);
      move = false;
    }
    if (path.includes("L")) layer.push(path);
  }
  // Sixteen bands on the shorter side, sampled four times as densely.
  const p = plate(state),
    gap = Math.min(p.width, p.length) / 16;
  const contour = (half, across, point) => {
    const lines = Math.round((2 * half) / gap),
      steps = Math.round((8 * across) / gap);
    for (let i = 0; i <= lines; i++)
      plot(
        land,
        Array.from({ length: steps + 1 }, (_, j) =>
          point(
            (2 * across * j) / steps - across,
            (2 * half * i) / lines - half,
          ),
        ),
      );
  };
  contour(p.hz, p.hx, (a, b) => [a, b]);
  contour(p.hx, p.hz, (a, b) => [b, a]);
  for (const path of state.paths ?? []) plot(streets, line(path, p));
  for (const home of state.houses ?? []) {
    const { a, b, world } = frame(home);
    const y = Math.max(height(home.x, home.z), state.level);
    const { walls, peak } = dimensionsOf(home);
    const roof = [
      [-a, -b],
      [-a, b],
      [a, b],
      [a, -b],
    ].map(([x, z]) => [...world(x, z), y + walls]);
    const front = [...world(0, b), y + peak],
      rear = [...world(0, -b), y + peak];
    plot(houses, [...roof, roof[0], rear, front, roof[1]]);
    plot(houses, [roof[2], front, rear, roof[3]]);
    for (const p of roof) plot(houses, [p, [p[0], p[1], y]]);
  }
  return {
    layers: [
      { name: "terra", paths: land },
      { name: "strade", paths: streets },
      { name: "case", paths: houses },
    ],
  };
}
