import { plate } from "../land/plate.mjs";
import { hashCell, groundNoise } from "../land/landform.mjs";
const { sin, cos, abs, max, min, hypot, PI } = Math;

import { ledgeSlot } from "../reef/reef-sites.mjs";
export const treeStart = ledgeSlot + 1;
export const formsPerSpecies = 3;
export const species = [
  "Spontanee",
  "Abeti",
  "Ontani",
  "Aceri",
  "Ciliegi",
  "Pini neri",
];
export const treeForms = formsPerSpecies * (species.length - 1);
export const heights = [0, 7.8, 6.1, 4.6, 5.1, 4.65];
export const radii = [0, 0.205, 0.41, 0.58, 0.52, 0.61];
export const treeIndex = (kind, variant) =>
  treeStart + (kind - 1) * formsPerSpecies + (variant % formsPerSpecies);
const palettes = [
  [],
  [0xd2dcdb, 0xfafbe7, 0xfaf5d1, 0xeaf0f6],
  [0xfffcd7, 0xfdfddd, 0xc3e6ee, 0xddddc2],
  [0xffebc3, 0xe6bbb4, 0xffddb4, 0xfff3e7],
  [0xffdfe3, 0xfffcf8, 0xffebea, 0xffede5],
  [0xe3f4db, 0xd7e9ef, 0xe3fddd, 0xecffc9],
];
// A pine as tall as a house has old, dark needles.
const oldPine = [0x6d7a62, 0x5f7064, 0x757f62, 0x687662];
export function createTree(kind, x, y, z, id, scale = 1, old = false) {
  const rand = (k) => hashCell(id, k, 1521) / 4294967296;
  const h = heights[kind] * scale;
  const wide = h * (0.84 + 0.35 * rand(6));
  const size = wide * radii[kind];
  return {
    x,
    y,
    z,
    kind,
    size,
    h,
    wide,
    depth: wide * (0.87 + 0.28 * rand(7)),
    form: treeIndex(kind, id),
    angle: rand(8) * 2 * PI,
    tint: (kind === 5 && old ? oldPine : palettes[kind])[
      Math.floor(rand(9) * 4)
    ],
  };
}

// A seed has one site, one crown and one priority. Lower density selects
// a subset. Nothing moves because a slider, a reef or foam was edited.
// Trees standing at once, on the standard plate and on larger ones.
export const treeLimit = (p) => Math.round(96 * max(1, p.share));
export function wildTrees(s, surfaceAt, blocked = () => false) {
  const p = plate(s);
  const amount = ((s.growth ?? 74) / 100) ** 1.43;
  if (!amount || (s.type < 2 && !s.treeKind)) return [];
  const sites = [];
  const scale = (s.treeSize ?? 100) / 100;
  const moist = s.type === 4;
  for (let i = 0; i < 2260 * p.share; i++) {
    const id = hashCell(i, 15, s.seed);
    const rand = (k) => hashCell(id, k, 113) / 4294967296;
    const x = (rand(1) - 0.5) * (p.width - 1.75),
      z = (rand(2) - 0.5) * (p.length - 1.75);
    const y = surfaceAt(x, z),
      rise = y - s.level;
    if (rise < (moist ? 1.06 : 0.61) + rand(3) * 0.54 || blocked(x, z))
      continue;
    const sx = surfaceAt(x + 0.44, z) - surfaceAt(x - 0.44, z);
    const sz = surfaceAt(x, z + 0.44) - surfaceAt(x, z - 0.44);
    const grade = hypot(sx, sz) / 0.88;
    if (grade > 0.71 + 0.15 * rand(7)) continue;
    const patch =
      groundNoise(0.129 * x, 0.129 * z, s.seed + 428) +
      0.42 * groundNoise(0.32 * x, 0.32 * z, s.seed + 135);
    const rank = 0.14 + 0.73 * rand(4) + 0.33 * grade - 0.37 * patch;
    if (rank > amount) continue;
    const company = groundNoise(0.091 * x, 0.091 * z, s.seed + 79);
    const kind =
      s.treeKind ||
      (moist
        ? company + 0.27 * rand(5) + 0.46 > 0.05
          ? 2
          : 1
        : 0.91 * company + 0.46 * rand(5) > (s.type === 3 ? 0.79 : 0.58)
          ? 2
          : 1);
    const mature = 0.41 + 0.79 * rand(6) ** 0.63;
    const site = createTree(
      kind,
      x,
      y,
      z,
      id,
      scale * mature * max(0.48, min(1, 1.08 - grade * 0.56 + patch * 0.12)),
      scale > 1.25,
    );
    if (p.margin(x, z) < max(0.74, site.size * 0.63)) continue;
    // In the village a tree grows where somebody wanted it.
    if (s.landform === 7) continue;
    if (s.landform === 2 && rise > 10.9 && rand(11) < 0.75) continue;
    site.priority = rank;
    sites.push(site);
  }
  sites.sort((a, b) => a.priority - b.priority);
  const trees = [];
  for (const t of sites) {
    const conflict = trees.some(
      (q) =>
        (t.x - q.x) ** 2 + (t.z - q.z) ** 2 <
        (0.82 + (t.size + q.size) * 0.59) ** 2,
    );
    if (!conflict) trees.push(t);
    if (trees.length >= treeLimit(p)) break;
  }
  return trees;
}
export function growTrees(trees, add, shadeFoot, stance) {
  for (const t of trees) {
    const lean = stance?.(t);
    shadeFoot(t.x, t.z, 0.14 + t.h * 0.071, 0.97);
    shadeFoot(t.x, t.z, 0.33 + t.size * 1.14, 0.28);
    if (t.kind === 5) shadeFoot(t.x, t.z, 0.174 * t.h, 0.71);
    add(
      t.form,
      t.tint,
      t.x,
      t.y - 0.016 * t.h,
      t.z,
      t.wide * (lean?.reach ?? 1),
      t.h,
      t.depth,
      lean?.angle ?? t.angle,
      lean?.tilt ?? 0,
    );
  }
}
