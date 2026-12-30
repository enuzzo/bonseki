// The menu in the window and the hand-lettered cards over the range
// describe the same dishes. Order the cards independently of the furniture.
import { letters } from "./mise.mjs";

const price = {
  0: [180, 210, 230, 520],
  2: [550, 520, 450, 440],
  4: [680, 500, 980, 300],
};
const more = {
  0: [
    ["せせり", 190],
    ["かわ", 160],
    ["砂肝", 190],
  ],
  2: [
    ["カフェオレ", 620],
    ["プリン", 480],
    ["ココア", 560],
  ],
  4: [
    ["塩", 780],
    ["煮玉子", 120],
    ["替玉", 150],
  ],
};
export const menus = Object.fromEntries(
  [0, 2, 4].map((t) => [
    t,
    letters[t][5].map((name, i) => [name, price[t][i]]).concat(more[t]),
  ]),
);
export function menuRow(t, i, variant) {
  const offset = variant % 7,
    direction = (variant >> 1) & 1 ? 1 : -1;
  return (t / 2) * 8 + ((offset + i * direction + 7) % 7);
}

// Between the extractor canopy and the return shelf, with a reveal
// at either end for their metal brackets.
export function ticketSpace(width) {
  const low = -0.209 * width + 0.803;
  const high = 0.1845 * width - 0.028;
  const span = high - low;
  const count = Math.max(0, Math.min(7, Math.floor(span / 0.181)));
  const pitch = Math.min(0.253, span / Math.max(1, count));
  return { pitch, count, centre: (high + low) * 0.5 };
}
// Specified in the local frame of the threshold. In particular, slightly
// shift the bar towel towards the gap between the last glass and next seat.
export function placesAtBar(h) {
  const width = h.w - 0.95;
  const n = Math.max(
    0,
    Math.min(7, Math.floor(width / (h.variant % 2 ? 0.826 : 0.783))),
  );
  const pitch = width / Math.max(1, n);
  const towel =
    n > 1 ? (Math.floor(n / 2) - n / 2) * pitch + 0.089 : n === 1 ? -0.216 : 0;
  return {
    n,
    width,
    pitch,
    towel,
    seats: Array.from({ length: n }, (_, i) => ({
      x: width * ((i + 0.5) / n - 0.5),
      index: i,
      stool: i !== 1 || n === 2 || !!(h.variant % 2),
    })),
  };
}
