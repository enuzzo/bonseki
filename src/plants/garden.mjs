import { plate } from "../land/plate.mjs";
import { plateOf } from "../render/ground-ray.mjs";
import { courtLevel, dryBed } from "../buildings/court-site.mjs";
import { canFloat, patch } from "./watergarden.mjs";
import { hashCell } from "../land/landform.mjs";
import { waterward } from "./lean.mjs";
import { createTree, growTrees, heights, radii } from "./arboretum.mjs";
import { tuft } from "./undergrowth.mjs";
import { palmCentre } from "./botany.mjs";
const { abs, min, max, sin, cos, hypot, floor, PI } = Math;
export const varieties = [
  "Radura",
  "Abete",
  "Ontano",
  "Acero",
  "Ciliegio",
  "Palma",
  "Felci",
  "Carici",
  "Fiori",
  "Ninfee",
  "Corte zen",
  "Pino nero",
];
// Species indices and garden brush codes are independent in project 1.0.
export const blackPine = 11;
const treeKind = (k) => (k === blackPine ? 5 : k);
export const isSapling = (k) => (k >= 1 && k <= 5) || k === blackPine;
export const crown = (k, factor) =>
  k === 5
    ? 2.54 * Math.sqrt(factor)
    : heights[treeKind(k)] * radii[treeKind(k)] * factor;
export function plotRadius(s) {
  const k = s.specimen;
  return k === 0
    ? s.clearing
    : isSapling(k)
      ? max(0.47, crown(k, s.plantSize / 100) * 0.67)
      : s.plot;
}
export function plantSpacing(s) {
  if (s.specimen === dryBed) return s.plot * 2.08;
  return isSapling(s.specimen)
    ? s.spacing
    : plotRadius(s) * (s.specimen === 0 ? 0.52 : 0.89);
}
export function plantMark(s, p, sequence = 0) {
  const k = s.specimen;
  // Keep the variant stable under the cursor until the user plants it.
  const id = hashCell((s.garden?.length ?? 0) + sequence, k + 53, s.seed);
  return [
    k,
    +p.x.toFixed(4),
    +p.z.toFixed(4),
    s.plantSize / 100,
    +plotRadius(s).toFixed(3),
    id,
  ];
}
export function fitsPlant(mark, level, at, blocked = () => false) {
  const [k, x, z, size] = mark;
  if (!k) return true;
  if (k === dryBed) return courtLevel(mark, level, at, blocked) !== undefined;
  const high = at(x, z) - level;
  if (k === 9) return canFloat(x, z, -high, plateOf(at)) && !blocked(x, z);
  if (
    high < (k === 7 ? 0.015 : isSapling(k) ? 0.14 : 0.055) ||
    blocked(x, z, k === 5 ? 0.19 * size : 0)
  )
    return false;
  const limit = isSapling(k) ? max(0.34, crown(k, size) * 0.31) : 0.16;
  if (plateOf(at).margin(x, z) < limit) return false;
  const slope = hypot(
    at(x + 0.3, z) - at(x - 0.3, z),
    at(x, z + 0.3) - at(x, z - 0.3),
  );
  return slope < (isSapling(k) ? 0.59 : 0.84);
}
// Same pose as the original island palms. Compute the joint analytically
// with the instance's local YXZ order to share it with placement previews.
export function growPalm(x, y, z, id, H, az, w, size, rand, add, shadeFoot) {
  const tilt = 0.22 * rand() - 0.16;
  shadeFoot(x, z, 1.95 * size, 0.26);
  add(12, id % 2 ? 0x9c846d : 0x867869, x, y - 0.16, z, w, H, w, az, tilt);
  const [tx, ty, tz] = palmCentre();
  const dx = tx * w * cos(tilt) - ty * H * sin(tilt);
  const u = x + dx * cos(az) + tz * w * sin(az),
    v = z - dx * sin(az) + tz * w * cos(az);
  const top = y - 0.16 + tx * w * sin(tilt) + ty * H * cos(tilt);
  const twirl = rand() * 6.28;
  for (let k = 0; k < 15; k++) {
    const t = k / 14;
    const length =
      (1.87 + rand() * 1.34 + 0.61 * sin(t * PI)) *
      (0.87 + (0.13 * H) / 6) *
      Math.sqrt(size);
    const angle = twirl + 2.4 * k + rand() * 0.21;
    const colour =
      k < 2 ? 0x8c803d : k < 7 ? 0x476934 : k < 12 ? 0x66833c : 0x8aa442;
    add(
      10,
      colour,
      u,
      top - 0.14 + 0.28 * t,
      v,
      length,
      length * (0.8 + rand() * 0.37),
      length * (0.92 + rand() * 0.36),
      angle,
      -0.36 + 0.94 * t + 0.23 * t * t + (rand() - 0.5) * 0.24,
    );
  }
}

export function paintPlot(
  mark,
  at,
  level,
  add,
  shadeFoot = () => {},
  excluded = () => false,
  stance,
) {
  const [k, x, z, size, r, id] = mark;
  const y = at(x, z);
  if (!k || k === dryBed) return;
  if (k === 9) return patch(mark, at, level, add, excluded);
  if (k <= 4 || k === blackPine) {
    growTrees(
      // A black pine this tall is an old one.
      [createTree(treeKind(k), x, y, z, id, size, size > 1.6)],
      add,
      shadeFoot,
      stance,
    );
  } else if (k === 5) {
    let i = 0;
    const rand = () => hashCell(id, i++, 7416) / 4294967296;
    growPalm(
      x,
      y,
      z,
      id,
      size * (5.17 + 1.86 * rand()),
      2 * PI * rand(),
      (0.85 + 0.26 * rand()) * size,
      size,
      rand,
      add,
      shadeFoot,
    );
  } else {
    const kind = [11, 9, 1][k - 6];
    const count = min(58, Math.ceil((r * r * 6) / size) + 2);
    const n = (j) => hashCell(id, j, 512) / 4294967296;
    for (let j = 0; j < count; j++) {
      const d = j ? r * Math.sqrt((j + n(3 * j)) / (count + 1)) : 0;
      const a = 2.399963 * j + 0.61 * n(3 * j + 1) + n(244) * 6.28;
      const u = x + cos(a) * d,
        v = z + sin(a) * d,
        h = at(u, v);
      if (
        h - level < (k === 7 ? 0.015 : 0.055) ||
        plateOf(at).margin(u, v) < 0.15 ||
        excluded(u, v)
      )
        continue;
      const H = size * (0.87 + 0.31 * n(3 * j + 2) - (0.36 * d) / r);
      tuft(
        kind,
        u,
        h,
        v,
        hashCell(j, k, id),
        H,
        add,
        k === 8 && j % 6 ? floor(n(220) * 5) : undefined,
      );
    }
  }
}

// Sparse 4 m bins keep a long brush stroke local. Read marks backwards:
// a clearing suppresses the older roots inside it, but the next seed can
// grow in precisely the same location. Empty sites remain stored under water.
function circles(p) {
  const across = Math.ceil(p.width / 4),
    along = Math.ceil(p.length / 4);
  const cells = new Array(across * along);
  const column = (x) => min(across - 1, max(0, floor((x + p.hx) * 0.25))),
    line = (z) => min(along - 1, max(0, floor((z + p.hz) * 0.25)));
  function put(x, z, r, i) {
    const entry = [x, z, r * r, i];
    for (let b = line(z - r); b <= line(z + r); b++)
      for (let a = column(x - r); a <= column(x + r); a++)
        (cells[a + b * across] ??= []).push(entry);
  }
  function inside(x, z, index = -1) {
    const list = cells[column(x) + line(z) * across];
    if (!list) return false;
    for (const c of list) {
      if (c[3] <= index) break;
      if ((x - c[0]) ** 2 + (z - c[1]) ** 2 <= c[2]) return true;
    }
    return false;
  }
  return { put, inside };
}
export function gardenLayout(s, at, blocked = () => false) {
  const marks = s.garden ?? [];
  const stance = waterward(s),
    p = plate(s);
  const clearing = circles(p),
    trees = circles(p),
    small = circles(p);
  const live = [],
    saplings = [],
    courts = [],
    gravel = circles(p),
    erased = circles(p);
  for (let i = marks.length - 1; i >= 0; i--) {
    const mark = marks[i],
      [k, x, z, size, r] = mark;
    if (k === 0) {
      erased.put(x, z, r, i);
      clearing.put(x, z, r, i);
      continue;
    }
    if (k === dryBed) {
      const y = courtLevel(mark, s.level, at, blocked);
      if (
        y === undefined ||
        clearing.inside(x, z) ||
        live.some((index) => {
          const [k, u, v] = marks[index];
          return isSapling(k) && hypot(u - x, v - z) < r + 0.051;
        }) ||
        courts.some(({ mark: [, u, v, , d] }) => hypot(u - x, v - z) < r + d)
      )
        continue;
      courts.push({ mark, y });
      gravel.put(x, z, r, i);
      clearing.put(x, z, r, i);
      continue;
    }
    if (!fitsPlant(mark, s.level, at, blocked)) continue;
    if (isSapling(k)) {
      if (clearing.inside(x, z) || trees.inside(x, z)) continue;
      trees.put(x, z, max(0.34, 0.46 * r), i);
      saplings.push(mark);
    } else if (small.inside(x, z)) continue;
    else small.put(x, z, 0.44 * r, i);
    live.push(i);
  }
  function bare(x, z) {
    return blocked(x, z) || clearing.inside(x, z);
  }
  // A planting cell clear of buildings may still be under the eraser.
  // Keep the exact circle test available independently of construction.
  bare.clearing = clearing.inside;
  function reserved(x, z) {
    return bare(x, z) || trees.inside(x, z);
  }
  // A dry garden occupies the soil above an existing meadow. Scatter the
  // same blades as on the original bed and crop at the very last step.
  // Covered blades keep their colour draw, but never reach a buffer or
  // leave a contact shadow. Radura still suppresses only earlier marks.
  function meadowBed(x, z, index = -1) {
    return blocked(x, z) || erased.inside(x, z, index);
  }
  function crop(add, covered = () => false) {
    if (!courts.length) return add;
    return (kind, tint, x, y, z, ...rest) =>
      gravel.inside(x, z) ? covered(kind) : add(kind, tint, x, y, z, ...rest);
  }
  function emit(add, shadeFoot, covered) {
    const low = crop(add, covered);
    let planted = 0;
    for (let j = live.length - 1; j >= 0; j--) {
      const i = live[j],
        mark = marks[i];
      if (mark[0] === 9) continue;
      if (isSapling(mark[0])) planted++;
      paintPlot(
        mark,
        at,
        s.level,
        isSapling(mark[0]) ? add : low,
        shadeFoot,
        (x, z) => meadowBed(x, z, i),
        stance,
      );
    }
    return planted;
  }
  function drawWater(add) {
    for (const i of live) {
      const mark = marks[i];
      if (mark[0] === 9)
        paintPlot(
          mark,
          at,
          s.level,
          add,
          () => {},
          (x, z) => blocked(x, z) || clearing.inside(x, z, i),
        );
    }
  }
  return {
    bare,
    crop,
    meadowBed,
    reserved,
    saplings,
    erased: erased.inside,
    emit,
    drawWater,
    courts: courts.reverse(),
  };
}

// Resample the stroke along the ground, not along browser event timing.
// A fast mouse and a pencil reporting every millimetre plant the same row.
export function hedgerow(s, at, add, blocked) {
  let last,
    rem = 0,
    number = 0;
  const space = plantSpacing(s);
  function emit(p) {
    const mark = plantMark(s, p, number);
    if (!fitsPlant(mark, s.level, at, blocked)) return;
    number++;
    add(mark);
  }
  return (p) => {
    if (!p) {
      last = null;
      return;
    }
    if (!last) {
      last = p;
      rem = space;
      emit(p);
      return;
    }
    const u = p.x - last.x,
      v = p.z - last.z;
    const len = Math.hypot(u, v);
    if (len < 0.00001) return;
    while (rem <= len + 1e-8) {
      const t = rem / len;
      emit({ x: last.x + u * t, z: last.z + v * t });
      rem += space;
    }
    rem -= len;
    last = p;
  };
}
