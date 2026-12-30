// Rows 8 and 9 are packed with small printed matter. A cell holds
// four stamps with their own bleed, or a full shop sign. No extra sampler.
import { signInks } from "./mise.mjs";
export const counterArt = Object.freeze({
  first: 64,
  tea: 24,
  price: 40,
  prize: 44,
  coin: 46,
  play: 47,
  capsule: 76,
  emblem: 77,
  vertical: 78,
  listening: 79,
  cabinet: 87,
});
// Two independent machine titles can share a cell at this scale.
export const machineTitle = (i) => ({
  id: counterArt.cabinet,
  v: i % 2 ? 0 : 0.55,
  height: 0.45,
  width: 1,
});
export const sleeveCount = 24;
export const samples = [
  ["緑茶", 0x367238, 0xe5e6a1, 0],
  ["桃", 0xd05d54, 0xffd1ab, 1],
  ["サイダー", 0x228cc0, 0xa0e6ea, 2],
  ["ゆず", 0xe7a224, 0x95602c, 1],
  ["抹茶", 0x789836, 0xe2e6a6, 0],
  ["ソーダ", 0x294e92, 0x8acde7, 2],
  ["りんご", 0xc04333, 0xffbc47, 1],
  ["珈琲", 0x6a382b, 0xf5c38c, 3],
  ["ミント", 0x289487, 0xafebbd, 0],
  ["麦茶", 0xa94e2c, 0xffc288, 0],
  ["レモン", 0xefc940, 0x829746, 1],
  ["ラムネ", 0x1368ac, 0x89b6d5, 2],
  ["紅茶", 0x972d32, 0xd58455, 0],
  ["みかん", 0xdf7028, 0xffce39, 1],
  ["ラテ", 0x655895, 0xf8c98c, 3],
  ["水", 0x689dc8, 0xe4f6fd, 2],
];
export function stamp(index) {
  return {
    id: counterArt.first + Math.floor(index / 4),
    u: 0.5 * (index % 2) + 0.026,
    v: 0.5 * (1 - ((index >> 1) & 1)) + 0.026,
    width: 0.448,
    height: 0.448,
  };
}
// The return window, the dividing jamb, the machines and the viewer
// all refer to the same point along the shop's side wall.
export function arcadeWindow(h) {
  const d = Math.min(4.44, h.d - 0.39);
  return h.shop === 8 && h.corner && d > 3.18 ? Math.min(1.59, 0.472 * d) : 0;
}
export const prizeShop = (t, v) => t === 7 && v % 3 === 2;
// Resolve editions before culling and in persistent lot order. Preserve
// the first choice on each sign, then fill missing names before repeating.
// Nothing here changes the variant that determines decor or a saved plan.
export function shopEditions(houses) {
  const issues = new Map();
  const used = new Uint8Array(signInks.length);
  const shops = houses
    .filter((h) => h.shop && h.shop !== 8)
    .sort((a, b) => a.id - b.id);
  for (const h of shops) {
    const t = h.shop - 1;
    const mask = used[t];
    const edition = h.variant % 3;
    if (mask & (1 << edition)) continue;
    used[t] |= 1 << edition;
    issues.set(h.id, edition);
  }
  for (const h of shops) {
    if (issues.has(h.id)) continue;
    const t = h.shop - 1;
    if (used[t] === 7) used[t] = 0;
    let edition = h.variant % 3;
    while (used[t] & (1 << edition)) edition = (edition + 1) % 3;
    used[t] |= 1 << edition;
    issues.set(h.id, edition);
  }
  return issues;
}

// A vertical blade is printed by trade and not by the family name. Its
// emitter follows that particular lightbox, even above a third edition.
export function bladeSign(h, alternate) {
  const t = h.shop - 1;
  if (prizeShop(t, h.variant))
    return { id: counterArt.vertical, glow: 0x33e6c6 };
  const band = Number(alternate);
  return { id: t + 16 + 8 * band, glow: signInks[t][band][3] };
}
// Reuse the same name on the front, the return and the roof.
export function shopSign(h) {
  const t = h.shop - 1;
  if (prizeShop(t, h.variant))
    return {
      badge: counterArt.capsule,
      primary: 0xffcf56,
      secondary: 0x33e6c6,
    };
  const edition = h.edition ?? h.variant % 3;
  const [, , , primary, secondary] = signInks[t][edition];
  return { badge: t + (edition === 2 ? 80 : 8 * edition), primary, secondary };
}
