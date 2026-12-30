// Configuration inferred from the annotated 18:00 screenshot.
export const caribbean = {
  type: 0,
  bed: 0,
  islands: 2,
  hour: 18,
  weather: 2,
  cloud: 67,
  tide: 2,
  wind: 6,
  angle: 35,
  clarity: 84,
  boatMode: 1,
};

// Same world-space pose as the off-centre orbit + dolly in camera-test.
// A separate save slot keeps experiments out of the user's normal sandbox.
export const cove = {
  defaults: caribbean,
  key: "isola.prova.caraibi.09",
  eye: [12.19616, 14.32618, -47.22386],
  target: [-0.97103, 0, -7.14062],
  anchor: [744 / 1376, 1 - 480 / 997],
};
