import { plate } from "../land/plate.mjs";
import { createTree, treeLimit } from "./arboretum.mjs";
import { treeClearance } from "./tree-envelope.mjs";
import { hashCell } from "../land/landform.mjs";
const { hypot, cos, sin, abs, max, min } = Math;

function openEnd(site, paths, root) {
  let nearest = site.r + 3.72,
    bearing;
  for (const path of paths) {
    const chain = path.points;
    if (chain.length < 2) continue;
    for (const dir of [1, -1]) {
      const [x, z] = chain.at(dir === 1 ? -1 : 0),
        [a, b] = chain.at(dir === 1 ? -2 : 1);
      const distance = hypot(x - site.x, z - site.z),
        length = hypot(x - a, z - b);
      if (distance >= nearest || length < 0.1) continue;
      const beyond =
        (path.width * 0.5 + min(1.37, root * 0.73) + 0.644) / length;
      const dx = x + (x - a) * beyond - site.x,
        dz = z + (z - b) * beyond - site.z;
      // Seek a pocket of soil beyond the curve of the verge, never
      // at a crossing or on the road itself.
      if (hypot(dx, dz) > site.r + 2.32) continue;
      nearest = distance;
      bearing = Math.atan2(dx, dz);
    }
  }
  return bearing;
}

// A paved courtyard should not clear the rest of the wood. Transplant
// a displaced wild tree just outside the original radius. Garden marks,
// roads, shore, eraser and existing roots take precedence.
export function gardenShade(
  s,
  sites,
  wild,
  kept,
  garden,
  bed,
  blocked,
  extents,
) {
  if (!sites?.length || s.growth === 0) return [];
  const placed = [],
    candidates = [],
    check = treeClearance(s.houses ?? [], extents, plate(s));
  function neighbor(t, u, v) {
    return hypot(t.x - u, t.z - v);
  }
  const wet = (x, z) => bed(x, z) < s.level + 0.245;
  function transplant(site, template, target, dist) {
    const { x, z, r } = site;
    const fits = check(template);
    const margin = max(0.43, min(1.37, template.size * 0.73));
    for (let j = 0; j < 57; ++j) {
      if (kept.length + candidates.length >= treeLimit(plate(s))) return;
      const t =
        target +
        (j % 2 ? -1 : 1) * 0.177 * Math.ceil(j / 2) +
        (j > 32 ? 0.171 : 0);
      const d = r + 0.29 + 0.35 * (j % 3) + dist;
      const u = x + d * Math.sin(t),
        v = z + d * Math.cos(t);
      if (plate(s).margin(u, v) < 0.05 || wet(u, v)) continue;
      if (blocked(u, v, min(0.755, margin)) || !fits(u, v)) continue;
      const y = bed(u, v);
      if (
        abs(bed(u - 0.26, v) - bed(u + 0.26, v)) > 0.235 ||
        abs(bed(u, v - 0.26) - bed(u, v + 0.26)) > 0.235
      )
        continue;
      const clash = (q) =>
        neighbor(q, u, v) < max(0.71, 0.55 + 0.59 * (template.size + q.size));
      if (
        kept.some(clash) ||
        candidates.some(clash) ||
        sites.some((q) => neighbor(q, u, v) < q.r + 0.221)
      )
        continue;
      if (
        garden.saplings.some(
          ([, x, z, , radius]) =>
            hypot(x - u, z - v) < 0.741 * (radius + template.size),
        )
      )
        continue;
      // Never search around an eraser. A cleared plant must leave its
      // old neighbours alone even if a different side would also fit.
      const q = { ...template, x: u, y, z: v };
      candidates.push(q);
      if (!garden.erased(u, v)) placed.push(q);
      return;
    }
  }
  for (const t of wild) {
    const site = sites.find((p) => neighbor(t, p.x, p.z) < p.r);
    if (
      !site ||
      kept.includes(t) ||
      garden.erased(t.x, t.z) ||
      blocked(t.x, t.z, min(0.9, 0.26 * t.wide))
    )
      continue;
    transplant(site, t, Math.atan2(t.x - site.x, t.z - site.z), 0);
  }
  // Moist edges offer a few extra sites to natural regeneration.
  // Respect the global species, size and density controls. The edit
  // remains local even on an empty field or a very large site.
  const growth = Math.min(1, (s.growth ?? 74) / 17);
  if (!growth || (s.type < 2 && !s.treeKind)) return placed;
  for (const p of sites) {
    if (p.r < 1.17) continue;
    const atHand = candidates.filter(
      (q) => neighbor(q, p.x, p.z) < p.r + 1.236,
    ).length;
    if (atHand >= 2) continue;
    const shade = p.open ? 3 - atHand : 1;
    for (let j = 0; j < shade; j++) {
      const id = hashCell(p.id, 17 + j, 287),
        coin = (i) => hashCell(id, i, 1468) / 4294967296;
      if (coin(47) > growth * (p.open ? 1 : 0.76)) continue;
      const kind = s.treeKind || 2;
      const scale =
        (p.open && p.r < 3
          ? (j ? 0.818 : 1.291) + 0.567 * coin(0)
          : 0.55 + 0.486 * coin(0)) *
        min(1, p.r * 0.524) *
        (s.treeSize ?? 100) *
        0.01;
      const side = id % 2 ? -1 : 1;
      let t = createTree(kind, 0, 0, 0, id, scale);
      const turn = p.open && !j ? openEnd(p, s.paths ?? [], t.size) : undefined;
      if (turn != null) t = createTree(kind, 0, 0, 0, id, scale * 0.86);
      const bearing =
        turn ?? p.phi + side * (1.46 + 0.76 * coin(5) + j * 0.953);
      transplant(p, t, bearing, turn == null ? 0.096 + 0.31 * j : 0.38);
    }
  }
  return placed;
}
