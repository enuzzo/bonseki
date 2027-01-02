import { plateOf } from "../render/ground-ray.mjs";
// Preset and file IDs 1–3 stay stable. These are geometry slots,
// before the first species in the arboretum. A living outcrop has its
// own low base and exactly one crown. The base survives the growth slider.
export const fanSlot = 21,
  ledgeSlot = 22;
export const reefSlots = [6, 7, 8, fanSlot];
export const colonyLabels = ["Misti", "Rami", "Tavole", "Cupole", "Ventagli"];
export const reefPart = (i) =>
  (i >= 6 && i <= 8) || i === fanSlot || i === ledgeSlot;
const swatches = [
  [0xd6944f, 0xcd7346, 0xcba92c, 0xb9925e, 0xbd884b],
  [0xb78862, 0xa96842, 0xbc8e39, 0x897049, 0xcb7839],
  [0xe8a73b, 0xc89331, 0xb78136, 0xdfa33c, 0xd58455],
  [0x966792, 0x8c5a85, 0xb483a5, 0xa973a6, 0x83628a],
];
// A reef seen whole is brown and olive; the bright colours are few.
const wild = [
  [0x8a6a42, 0x77603a, 0x94794a, 0x6c5a3c, 0xa98a52],
  [0x7c6a45, 0x6d6340, 0x8d6f47, 0x5f5a3e, 0x99784c],
  [0x97803f, 0x7f7642, 0x8a6b3f, 0xa08a55, 0x6f6a45],
  [0x6b4f69, 0x77566f, 0x8a6f5a, 0x7d6277, 0x5f4f63],
];
const limestone = [0x62523e, 0x403936, 0x433832, 0x534135, 0x695438];
export function formReef(
  add,
  params,
  rnd,
  i,
  x,
  y,
  z,
  width,
  depth,
  hash,
  ground,
  natural = false,
) {
  // Avoid the rice-paddy grids caused by choosing a colour, a site and
  // a form with the same small modulus. Keep the existing island seeds.
  const roll = (hash & 255) / 256;
  const variant = (hash >>> 9) % 5;
  const family = params.reef
    ? params.reef - 1
    : i % 3 === 0
      ? 0
      : i % 3 === 2
        ? 2
        : i % 5 === 2 || roll > 0.54
          ? 3
          : roll < 0.16
            ? 1
            : 2;
  const part = reefSlots[family];
  const angle = rnd() * Math.PI * 2;
  add(
    ledgeSlot,
    limestone[(hash >>> 16) % 5],
    x,
    y,
    z,
    1.44 * width,
    0.68 * width,
    1.31 * width,
    angle,
  );
  // Old fragments settle in the lee of each outcrop. The independent
  // stream keeps other fragments in place when a colony changes family.
  let state = hash;
  const fragment = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const exposure =
    0.87 * Math.sin(0.28 * x + 0.14 * z + params.seed) +
    0.18 * Math.cos(0.53 * z);
  for (let n = ((hash >>> 4) % 5) + 1; n > 0; n--) {
    const side = fragment() * 3.72 - 1.86 + exposure;
    const distance = width * (0.58 + 0.46 * fragment() ** 1.67);
    const u = x + distance * Math.sin(side),
      v = z + distance * Math.cos(side);
    if (plateOf(ground).margin(u, v) < 0.39) continue;
    const a = ground(u, v);
    const l = width * (0.062 + 0.32 * fragment() ** 2);
    if (a > params.level - 0.98 - l * 0.47 || Math.abs(a - y) > distance * 0.57)
      continue;
    add(
      3 + (n % 3),
      [0x987751, 0x614d39, 0x665d46, 0xab9b75, 0x504830][(hash + n) % 5],
      u,
      a - 0.022 * l,
      v,
      l,
      (0.51 + 0.23 * fragment()) * l,
      l * (0.76 + 0.4 * fragment()),
      side,
      0.6 * (fragment() - 0.5),
    );
  }
  const maturity = (params.colony ?? 78) * 0.01;
  // The foot penetrates limestone. Limit the top of a mature colony by
  // clearance to the surface, even on a shelf sculpted by the player.
  if (!maturity) return;
  const h = width * (0.93 + 0.24 * roll);
  const size = Math.min(1.16 * width, h * (0.29 + 0.995 * maturity));
  const height = Math.min(
    (depth - 0.3 * width - 0.19) * 1.01,
    size * (0.88 + (0.2 * ((hash >>> 20) & 127)) / 127),
  );
  const hue = (natural ? wild : swatches)[family][variant];
  // A persistent exposure direction, independent of the camera or
  // gusts of wind. Nearby fans line up across the channel, not head-on
  // into it. This approximates a long-term current, not fluid dynamics.
  const direction =
    family === 3 ? exposure + 0.77 * (rnd() - 0.5) : rnd() * 6.283;
  add(
    part,
    hue,
    x,
    y + width * 0.302,
    z,
    size * (family === 3 ? 1.18 : 1),
    height,
    size * (0.79 + (0.31 * (hash & 1023)) / 1023),
    direction,
    -0.14 + (0.27 * ((hash >>> 2) & 255)) / 255,
  );
}
