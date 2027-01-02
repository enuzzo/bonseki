import { crevices } from "../plants/crevices.mjs";
import { layPack } from "../weather/snowpack.mjs";
import { plate } from "./plate.mjs";
import { floatingSites } from "../plants/watergarden.mjs";
import { plantRibbons } from "../reef/eelgrass.mjs";
import { gardenGates } from "../streets/stone-street.mjs";
import { buildDistrict } from "../buildings/architecture.mjs";
import { gardenShade } from "../plants/shade-trees.mjs";
import { courtPacket } from "../buildings/courtyard.mjs";
import { pathObstacles } from "../streets/ways.mjs";
import { castStairs } from "../streets/stairs.mjs";
import { castDrystone, terraces } from "../streets/drystone.mjs";
import { castRailway, inMouth } from "../streets/railway.mjs";
import { castSlipway } from "../streets/slipway.mjs";
import { castQuays, deck } from "../streets/quay.mjs";
import { frame } from "../streets/lot.mjs";
import { reach } from "../buildings/coast-house.mjs";
import { connections } from "../streets/crossing.mjs";
import { growMeadow, sedgeDetail } from "../plants/undergrowth.mjs";
import { bankPopulation, bankBuffers } from "../plants/riparian.mjs";
import { treeStart, wildTrees, growTrees } from "../plants/arboretum.mjs";
import { Object3D, Color } from "three";
import { pebbleIndex, coast } from "./pebble-index.mjs";
import { houseLight } from "../props/houselight.mjs";
import { contactField, poolColours, streetGlow } from "../render/contact.mjs";
import { outcrops } from "./crag.mjs";
import { cliff } from "./cliff.mjs";
import { clad } from "./cladding.mjs";
import { inCave, lidOf } from "./cave.mjs";
import { hillside } from "./bathymetry.mjs";
import { boulders as quarried } from "./breakwater.mjs";
import { rockOf } from "./lithology.mjs";
import { curtains } from "../plants/curtains.mjs";
import { growScrub } from "../plants/scrub.mjs";
import { growJungle } from "../plants/jungle.mjs";
import { hangingIvy } from "../streets/embankment.mjs";
import { cultivate } from "../plants/vineyard.mjs";
import { setOut } from "../props/props.mjs";
import { loose, takenBy } from "../props/things.mjs";
import { gardenLayout, growPalm } from "../plants/garden.mjs";
import { torrentBank } from "../water/torrent-bank.mjs";
import { meshHeight } from "../render/ground-ray.mjs";
import { bayPalms, reefAt } from "./bay.mjs";
import { formReef, reefPart, ledgeSlot } from "../reef/reef-sites.mjs";
const { cos, sin, PI, hypot, min, max } = Math;

// Interpolate the two triangles of each 40 cm square. Objects planted on
// modified terrain need exactly the height sent to the renderer.
export function gridSampler(grid, p = plate()) {
  return meshHeight((i) => grid[i], p);
}

// Waves break where rock rises out of the sea, not where the ground under it
// does. White water gathers in the last metre and a half before the stone, and
// boils in the hollows that stone surrounds.
function breakers(tops, grid, terrain, level, { nx, nz, density }) {
  const r = Math.ceil(1.5 * density);
  const dry = (k) => tops[k] > level + 0.1 || grid[k] > level + 0.1;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (dry(k)) continue;
      let near = 0,
        round = 0,
        seen = 0;
      for (let v = max(0, j - r); v <= min(nz - 1, j + r); v++)
        for (let u = max(0, i - r); u <= min(nx - 1, i + r); u++) {
          const away = hypot(u - i, v - j) / r;
          if (away > 1) continue;
          seen++;
          if (!dry(v * nx + u)) continue;
          round++;
          near = max(near, 1 - away);
        }
      const share = round / seen;
      terrain[k] = max(
        terrain[k],
        min(1, 1.1 * near ** 1.4 + 0.7 * share * near),
      );
    }
}

// A house may cover more ground than its lot: the pool over the sea.
function overReach(houses = [], blocked) {
  const wide = houses.filter((h) => h.style === 6).map((h) => frame(h).local);
  return (x, z, r = 0) =>
    blocked(x, z, r) ||
    wide.some((local) => {
      const [a, b] = local(x, z);
      return (
        a > reach[0] - r &&
        a < reach[1] + r &&
        b > reach[2] - r &&
        b < reach[3] + r
      );
    });
}

export function populate({
  s,
  grid,
  extents,
  known,
  bedRevision = 0,
  cascade,
  banks = cascade,
}) {
  const boulders = [],
    terrain = new Float32Array(grid.length);
  const p = plate(s),
    { nx, nz, density: cells } = p;
  // Leave a strip free along the cut, then spread over the rest.
  const across = (r, strip) => r * (p.width - 2 * strip) - (p.hx - strip),
    along = (r, strip) => r * (p.length - 2 * strip) - (p.hz - strip);
  let surfaceAt = gridSampler(grid, p);
  const lots = pathObstacles(s);
  const stage =
    cascade && s.springs?.length
      ? meshHeight((i) => cascade[i * 4], p)
      : undefined;
  const torrent = stage ? torrentBank(s, grid, banks) : null;
  const blocked = torrent
    ? (x, z, r = 0) => lots(x, z, r) || torrent.wet(x, z, r)
    : lots;
  const taken = takenBy(s),
    filled = taken
      ? (x, z, r = 0) => blocked(x, z, r) || taken(x, z, r)
      : blocked;
  const garden = gardenLayout(s, surfaceAt, filled);
  const foot = contactField(1024, p);
  // What stands on the roof of a cave leaves no shade on the floor under it.
  const shadeFoot = s.caves?.length
    ? (x, z, ...rest) => inCave(s, x, z) || foot.put(x, z, ...rest)
    : foot.put;
  const spill =
    s.houses?.length ||
    s.stairs?.length ||
    s.quays?.length ||
    s.railway ||
    s.fields ||
    s.slipway
      ? contactField(256, p)
      : null;
  const district = buildDistrict(
    s.houses,
    s.level,
    // A door may open on a terrace made by hand.
    s.quays?.length
      ? (x, z) => max(surfaceAt(x, z), deck(s.quays, x, z))
      : surfaceAt,
    shadeFoot,
    known,
    spill?.put,
    stage,
    new Set(
      gardenGates(s.houses ?? [], s.paths ?? [], false, p).map(({ h }) => h.id),
    ),
  );
  district.push(...castStairs(s.stairs, surfaceAt, shadeFoot, known));
  district.push(...castQuays(s.quays, known, shadeFoot));
  district.push(...castRailway(s.railway, p, surfaceAt, known, shadeFoot));
  district.push(
    ...castSlipway(s.slipway, surfaceAt, s.level, known, shadeFoot),
  );
  const steps = terraces(s, p, surfaceAt, blocked);
  district.push(...castDrystone(s, p, steps, known, shadeFoot));
  const crops = cultivate(s, p, steps, surfaceAt, blocked, shadeFoot);
  const ways = connections(
    s,
    surfaceAt,
    shadeFoot,
    bedRevision,
    known?.ways,
    stage,
  );
  ways.courtyard = courtPacket(
    garden.courts,
    s.paths ?? [],
    known?.court,
    shadeFoot,
    p,
  );
  // The actual piles, not the deck footprint, obstruct moving water.
  for (const [x, z, D, height] of ways.piers ?? []) {
    const diameter = Math.max(0.405, D);
    if (s.type === 4) boulders.push([x, z, diameter, height]);
    const u = p.u(x),
      v = p.v(z),
      r = cells * (0.25 + 0.54 * D);
    for (
      let j = max(0, Math.floor(v - r));
      j <= min(nz - 1, Math.ceil(v + r));
      j++
    )
      for (
        let i = max(0, Math.floor(u - r));
        i <= min(nx - 1, Math.ceil(u + r));
        i++
      ) {
        const idx = i + nx * j;
        terrain[idx] = max(
          terrain[idx],
          min(0.88, D * 2.7) * (1 - ((i - u) ** 2 + (j - v) ** 2) / (r * r)),
        );
      }
  }
  // Bare rock comes after houses and roads, which were laid on the ground as it
  // was modelled, and before everything that grows, which stands on the rock.
  const floorAt = surfaceAt,
    roof = lidOf(s, p, hillside);
  if (roof) {
    // Over a cave everything stands on the hill, not on the floor below.
    const hill = Float32Array.from(grid, (y, k) => roof.top.get(k) ?? y);
    surfaceAt = gridSampler(hill, p);
  }
  const rock = (rockOf(s)?.scan ? clad : cliff)(s, surfaceAt, blocked, (x, z) =>
    inMouth(s.railway, x, z, 1.4),
  );
  if (rock.mesh) surfaceAt = rock.stand;
  if (rock.tops) breakers(rock.tops, grid, terrain, s.level, p);
  for (const { x, z, wide } of rock.rubble ?? [])
    shadeFoot(x, z, 0.1 + 1.15 * wide, 0.9);
  const alluvial = s.bed === 4;
  const tropics = s.type < 2;
  const growth = (s.growth ?? 74) / 100;
  function scatter(i) {
    // Scramble the first two LCG outputs so the shrubs don't fall on a lattice.
    let h = Math.imul(i + 491 * s.seed, 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return (h ^ (h >>> 16)) >>> 0;
  }

  let seed = s.seed;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const groups = extents.map(() => []),
    m = new Object3D();
  function exposed(x, z) {
    return (
      hypot(
        surfaceAt(x - 0.35, z) - surfaceAt(x + 0.35, z),
        surfaceAt(x, z - 0.35) - surfaceAt(x, z + 0.35),
      ) > 0.61
    );
  }
  function add(i, c, x, y, z, w, h, d, az = 0, tilt = 0, bankRole = null) {
    if (
      (s.houses?.length || s.paths?.length) &&
      // Palms are admitted as a whole at the root before growPalm.
      // Testing individual fronds here amputates the crown above a path.
      i !== 10 &&
      i !== 12 &&
      i < treeStart &&
      y + 0.68 * h > s.level - 0.08 &&
      lots(x, z, i >= 15 ? w * 0.41 : 0.19 * w)
    ) {
      if (i < 15) rand();
      return;
    }
    const isRock =
      i === 0 || (i >= 3 && i <= 5) || (i >= 15 && i <= 20) || i === ledgeSlot;
    // No loose block holds on a wall.
    if (rockOf(s)?.sheer && isRock && y > s.level + 0.3) {
      const r = max(0.5, 0.5 * w);
      if (
        hypot(
          surfaceAt(x + r, z) - surfaceAt(x - r, z),
          surfaceAt(x, z + r) - surfaceAt(x, z - r),
        ) >
        2 * r
      ) {
        if (i < 15) rand();
        return;
      }
    }
    if (torrent && isRock && !bankRole) {
      // Keep the entire inclined block clear of the stream, including
      // split stones and fragments with offset centres at the mouth.
      const reach = max(0.82, 0.87 * max(w, d) + 0.47 * h);
      if (torrent.wet(x, z, reach + 0.1)) {
        if (i < 15) rand();
        return;
      }
    }
    if (
      s.type === 4 &&
      isRock &&
      w > 0.33 &&
      y + 0.53 * h > s.level - 0.54 * w &&
      y - 0.5 * h < s.level + 0.03
    )
      boulders.push([x, z, Math.sqrt(w * d), y + 0.51 * h - s.level]);
    if (i === 13 || i === 14)
      shadeFoot(x, z, 0.085 + w * 0.44, i === 13 ? 0.67 : 0.48);
    if (i === 9 || i === 11) shadeFoot(x, z, 0.06 + 0.42 * w, 0.77);
    if (i === 1) shadeFoot(x, z, 0.06 + w * 0.27, 0.52);
    if (i === 12) shadeFoot(x, z, 0.63, 0.98);
    if (reefPart(i) && !isRock) shadeFoot(x, z, w * 0.94, 0.48);
    if (coast(s) && i >= 3 && i <= 5 && Math.abs(y - s.level) < 0.92 + 0.5 * h)
      shadeFoot(x, z, 0.009 + w * 0.77, 0.79, 0.009 + d * 0.63, az);
    else if (isRock)
      shadeFoot(
        x,
        z,
        0.036 + w * 0.91,
        0.986,
        0.036 + d * (i === 0 ? 0.89 : 0.77),
        az,
      );
    if (
      isRock &&
      (!(alluvial || tropics) || w > 0.33) &&
      y + 0.65 * h > s.level - (alluvial ? 0.16 : 0.4) &&
      y - 0.55 * h < s.level + 0.55
    ) {
      const cx = p.u(x),
        cz = p.v(z),
        radius = cells * ((alluvial ? 0.19 : 0.46) + 0.56 * Math.max(w, d));
      for (
        let v = Math.max(0, Math.floor(cz - radius));
        v <= Math.min(nz - 1, cz + radius);
        v++
      )
        for (
          let u = Math.max(0, Math.floor(cx - radius));
          u <= Math.min(nx - 1, cx + radius);
          u++
        ) {
          const idx = u + nx * v;
          terrain[idx] = Math.max(
            terrain[idx],
            1 - ((u - cx) ** 2 + (v - cz) ** 2) / (radius * radius),
          );
        }
    }
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.set(0, az, tilt, "YXZ");
    m.updateMatrix();
    groups[i].push([
      m.matrix.clone(),
      new Color(c).multiplyScalar(
        i >= 15 || bankRole
          ? 0.85 + 0.25 * (0.5 + 0.5 * sin(27.4 * x + z * 13.85))
          : 0.69 + rand() * 0.55,
      ),
      bankRole === "moss",
    ]);
    return true;
  }
  // Banks of reef: one colony beside the other, small ones among large ones.
  const banked = s.landform === 8;
  if (banked) {
    const gap = 0.7;
    for (let i = 0, v = -p.hz + 0.6; v < p.hz - 0.5; v += gap)
      for (let u = -p.hx + 0.6; u < p.hx - 0.5; u += gap, i++) {
        const h = scatter(i + 7001),
          x = min(p.hx - 0.5, u + ((h & 255) / 255) * 0.7),
          z = min(p.hz - 0.5, v + (((h >>> 8) & 255) / 255) * 0.7),
          cover = reefAt(x, z, s.seed);
        if (cover < 0.15) continue;
        const y = surfaceAt(x, z),
          d = s.level - y;
        if (d < 0.9) continue;
        // Turf, sponges and old limestone darken the floor between colonies.
        shadeFoot(x, z, 1.3, 0.48 * min(1, 1.6 * cover));
        if (cover < 0.1 + 0.55 * (((h >>> 16) & 255) / 255)) continue;
        seed = h;
        const chance = rand(),
          b = min(0.5 * d, 0.24 + 0.34 * chance + 0.6 * chance ** 7);
        formReef(add, s, rand, i, x, y, z, b, d, h, surfaceAt, true);
      }
  }
  if (s.bed !== 5)
    for (let i = 0; i < 1350 * p.share; i++) {
      seed =
        alluvial || !tropics ? scatter(i) : (s.seed * 1557 + i * 34139) >>> 0;
      let x = across(rand(), 1.5),
        z = along(rand(), 1.5),
        y = surfaceAt(x, z),
        d = s.level - y,
        b = rand() ** 3 * 1.65 + 0.16;
      if (alluvial && (y < 1.46 || y < s.level + 0.81)) continue;
      if (
        alluvial &&
        sin(0.39 * x + 0.21 * z) + cos(0.42 * z) + rand() * 0.85 < 0.1
      )
        continue;
      if (i % 100 >= s.density && d > 0) continue;
      if (d > 0 && sin(0.31 * x - 0.15 * z) + cos(z * 0.27) < -0.65) continue;
      if (banked && d > 1.1) continue;
      if (d > 1.45 && s.bed === 0 && sin(0.47 * x) + cos(0.53 * z) > 0.45) {
        b = min(d * 0.62, 0.81 + b * 0.75);
        formReef(add, s, rand, i, x, y, z, b, d, scatter(i), surfaceAt);
      } else if (
        d > 0.15 &&
        (s.bed === 4 || s.bed === 3 || s.bed === 2 || i % 4 === 0)
      ) {
        const gravel = s.bed === 3 || s.bed === 4;
        let scale = gravel ? 0.93 + 0.29 * sin(x * 0.53 + z * 0.41) : 1.23;
        for (let j = 0; j < (gravel ? 5 : 1); j++) {
          let u = x + rand() * 1.25,
            v = z + rand() * 1.25,
            size = b * scale * (j === 0 ? 1 : 0.1 + rand() * 0.45);
          add(
            gravel && rand() * 100 < s.round ? 3 + ((i + j) % 3) : 0,
            [0x7d8072, 0x9d8b72, 0x525d57, 0x514f48, 0xbeb9a3][(j + i) % 5],
            u,
            surfaceAt(u, v),
            v,
            size,
            size * (gravel ? 0.51 : 0.83),
            size * 0.87,
            rand() * 6,
            rand() * 0.46,
          );
        }
      }
      // Preserve the rank of the shoreline rock in older lake scenes
      // when the former six-leaf placeholder would have consumed the stream.
      if (d > 0.3 && d < 0.48 && s.bed === 3 && i % 3 === 0)
        for (let k = 0; k < 18; k++) rand();
      if (
        !alluvial &&
        !tropics &&
        Math.abs(d) < 0.48 &&
        sin(x * 0.6 + z * 0.5) > 0.15
      )
        add(0, 0x97876d, x, y, z, b * 1.3, b * 0.89, b, i, rand() * 0.6);
    }
  if (alluvial) {
    // Stable pebble beds irrespective of water level. Sample the edited mesh
    // itself so small stones rest on the ground even on steep slopes.
    const colors = [
      0x988b78, 0xc0ad98, 0x696964, 0x605a50, 0xafa79a, 0x867c6d, 0xc5beae,
    ];
    for (let i = 0; i < 6200 * p.share; i++) {
      seed = scatter(i + 14000);
      const x = across(rand(), 1),
        z = along(rand(), 1),
        y = surfaceAt(x, z);
      const patch =
        sin(0.62 * x + 0.23 * z) +
        cos(0.68 * z - 0.27 * x) +
        0.46 * sin(x * 1.8 - z);
      if (y > 1.3 + 0.28 * patch || rand() * 100 >= s.density) continue;
      if (y < -1.65 && (y < -5 || i % 2)) continue;
      const coarse = rand() ** 3;
      const diameter =
        (y < -1.65 ? 0.87 : 0.21) + coarse * (patch > 0.82 ? 1.26 : 0.56);
      // A bed is all stones: the shallows, which the eye reaches, more than the
      // pools.
      const number = y < -1.65 ? 4 : patch < -0.56 ? 4 : 9;
      for (let l = 0; l < number; l++) {
        const a = rand() * 6.283,
          r = rand() * 0.84;
        const u = x + r * cos(a),
          v = z + r * sin(a),
          h = surfaceAt(u, v);
        const size = l ? 0.085 + rand() ** 2 * 0.34 : diameter;
        if (h > 1.75) continue;
        const c = colors[Math.floor(rand() * colors.length)];
        add(
          rand() * 100 < s.round ? 3 + ((i + l) % 3) : 0,
          c,
          u,
          h + size * 0.046,
          v,
          size,
          size * (0.37 + 0.27 * rand()),
          size * (0.78 + 0.38 * rand()),
          a,
          (rand() - 0.5) * 0.49,
        );
      }
    }
  }
  if (tropics) {
    // Ground cover comes in patches, with solitary windward tufts. The
    // underwater reef and the tide must not reroll the plantation.
    if (s.bed !== 5)
      for (let i = 0; i < 2420 * p.share; i++) {
        seed = scatter(i + 4237);
        const x = across(rand(), 1.5),
          z = along(rand(), 1.5);
        const y = surfaceAt(x, z),
          rise = y - s.level;
        const group =
          0.48 * sin(0.59 * x + 0.28 * z) +
          0.61 * cos(0.81 * z - 0.33 * x) +
          0.27 * sin(2 * x + z);
        if (
          rise > 0.58 + 0.2 * group &&
          growth > 0 &&
          rand() < growth * (0.69 + 0.38 * group)
        ) {
          const spread = 0.46 + rand() * 0.77;
          const vigour = 0.28 + 0.64 * rand() + 0.17 * group;
          const plants = 2 + Math.floor(rand() * 7);
          for (let j = 0; j < plants; j++) {
            const a = j * 2.4 + rand() * 0.3,
              r = spread * rand();
            const u = x + r * cos(a),
              v = z + r * sin(a),
              h = surfaceAt(u, v);
            if (h < s.level + 0.46 || exposed(u, v)) continue;
            const size = 0.12 + vigour * (0.46 + 0.76 * rand());
            const w = size * (0.81 + 0.89 * rand());
            const kind =
              h - s.level > 1.53 && (i + j * 7) % 7 === 0
                ? 11
                : group + 0.27 * sin(i * 1.37) > 0.27
                  ? 13
                  : 14;
            const colors =
              kind === 14
                ? [0x939c48, 0xb5b368, 0xad984e, 0x768234, 0x7f8833]
                : [0x689143, 0x8e9d45, 0x557431, 0x416640, 0x75852c];
            if (garden.bare(u, v)) {
              // Keep the same random stream for the rest of the patch.
              rand();
              rand();
              rand();
              continue;
            }
            add(
              kind,
              colors[(i + j) % 5],
              u,
              h + (kind === 11 ? -0.01 : kind === 13 ? 0.019 : 0.079) * size,
              v,
              w,
              size,
              0.88 * w,
              a + rand(),
              rand() * 0.23,
            );
          }
        }
        // Wind rows of coral rubble, with satellites grounded on either
        // side of the waterline and real contact shadows at the foot.
        if (Math.abs(rise + 0.04) > 0.72 || group < 0.48 || i % 3 === 0)
          continue;
        seed = scatter(i + 19951);
        const r0 = 0.22 + 0.72 * rand() ** 3;
        for (let l = 0; l < 6; l++) {
          const a = rand() * 2 * PI,
            r = l ? 0.12 + rand() * 0.96 : 0;
          const u = x + r * cos(a),
            v = z + r * sin(a),
            w = l ? 0.069 + 0.225 * rand() ** 2 : r0;
          const h = surfaceAt(u, v);
          add(
            3 + ((i + l) % 3),
            [0xb19c85, 0xb7af97, 0x696b60, 0xe5d1b3, 0x817366][(i + 2 * l) % 5],
            u,
            h - 0.018 * w,
            v,
            w * (1 + 0.29 * rand()),
            w * (0.44 + rand() * 0.47),
            w,
            a,
            0.41 * (rand() - 0.5),
          );
        }
      }
    // Palms stand in clumps; on the pirates' bay, to the sides of ship and camp.
    const clumps =
      s.landform === 8
        ? bayPalms
        : [
            [-14, -7],
            [13, -11],
          ];
    const clumped = s.landform === 8 ? 18 : s.islands * 9;
    if (!s.treeKind)
      for (let i = 0; i < clumped; i++) {
        const side = i < 9 ? 0 : 1,
          j = i % 9;
        seed = scatter(320 + i);
        const a = j * 2.4 + side * 0.82;
        const [u, v] = clumps[side];
        const x = u + cos(a) * (1.56 + rand() * 4.1);
        const z = v + sin(a) * (1.1 + rand() * 3.03);
        const y = surfaceAt(x, z);
        if (
          p.margin(x, z) < 1 ||
          garden.reserved(x, z) ||
          lots(x, z, 0.22 * (s.treeSize ?? 100) * 0.01) ||
          taken?.(x, z, 0.6) ||
          y < s.level + 0.62 ||
          exposed(x, z) ||
          (j + rand()) / 9 >= growth
        )
          continue;
        // A single tapered trunk bends back towards the vertical. Its lean,
        // height and scar colour vary independently of the shape of the crown.
        const scale = (s.treeSize ?? 100) * 0.01;
        const H = (3.54 + rand() * 4.19) * scale;
        const az = -a + 0.95 * (rand() - 0.5),
          w = (0.81 + rand() * 0.48) * scale;
        growPalm(x, y, z, i, H, az, w, scale, rand, add, shadeFoot);
      }
  }
  const allTrees = wildTrees(s, surfaceAt, rock.mesh ? rock.barren : undefined);
  const trees = allTrees.filter(
    (t) =>
      !garden.reserved(t.x, t.z) &&
      (!torrent || !torrent.wet(t.x, t.z, t.size * 0.84)) &&
      !overReach(s.houses, lots)(t.x, t.z, min(0.9, 0.26 * t.wide)),
  );
  const shade = gardenShade(
    s,
    ways.courtyard?.sites,
    allTrees,
    trees,
    garden,
    surfaceAt,
    filled,
    extents,
  );
  trees.push(...shade);
  growTrees(trees, add, shadeFoot);
  // Removed sedges were on dry land. Preserve their places in the
  // near/far progression, without allocating a matrix or drawing one.
  const croppedSedges = [];
  const skipTint = (kind) => {
    if (kind === 9) croppedSedges.push(groups[kind].length);
    rand();
    return false;
  };
  growMeadow(
    s,
    surfaceAt,
    allTrees,
    garden.crop(
      taken
        ? (kind, hue, x, y, z, ...rest) =>
            taken(x, z, 0.3) ? skipTint(kind) : add(kind, hue, x, y, z, ...rest)
        : add,
      skipTint,
    ),
    garden.meadowBed,
  );
  const planted = garden.emit(add, shadeFoot, skipTint);
  const scrub = growScrub(
    s,
    surfaceAt,
    rock.mesh ? rock.barren : () => false,
    overReach(s.houses, filled),
    shadeFoot,
  );
  const jungle = growJungle(
    s,
    surfaceAt,
    rock.mesh ? rock.barren : () => false,
    overReach(s.houses, filled),
    shadeFoot,
  );
  const ivy =
    jungle?.strands ??
    hangingIvy(s, surfaceAt) ??
    curtains(s, surfaceAt, overReach(s.houses, filled));
  const { props, lamps } = setOut(s, district, surfaceAt, shadeFoot, [
    ...(ways.standing ?? []),
    ...indoors(district, known),
    ...loose(s, floorAt, foot.put),
    ...(jungle?.trunks ?? []),
    ...crevices(s),
    ...crops,
    ...quarried(s, p, surfaceAt, shadeFoot),
  ]);
  let blocks = rock.mesh ? rock.blocks.length : outcrops(s, surfaceAt, add);
  if (torrent) {
    // outcrops counts candidates, excluding shoreline gravel. Report
    // retained blocks when some candidates were vetoed by the stream.
    blocks = groups.slice(15, 21).reduce((n, g) => n + g.length, 0);
    torrent.scatter(surfaceAt, garden.bare, add);
  }
  plantRibbons(s, surfaceAt, add, foot.at);
  const { pads, flowers } = floatingSites(s, surfaceAt, foot.at, garden);
  // Diffuse ground darkening is independent of the time of day.
  for (let i = 0; i < pads.length; i += 11) {
    const d = s.level - pads[i + 7];
    shadeFoot(
      pads[i],
      pads[i + 1],
      pads[i + 2] * (2.2 + Math.min(1, d)),
      0.15 / (1 + 0.53 * d),
    );
  }
  for (const [m] of groups[2])
    shadeFoot(m.elements[12], m.elements[14], 0.17, 0.57);
  // Avoid feeding sub-decimetre ground litter back into spawning, boat
  // navigation or the river solver. Its contact still reaches the soil.
  const bank = bankPopulation(
    s,
    grid,
    surfaceAt,
    // A spring may cross a plot without a building. Disable the
    // clearing-only shortcut in those plots when checking shoots.
    torrent ? (x, z) => garden.bare(x, z) : garden.bare,
    groups,
    shadeFoot,
    lots,
  );
  // Geometry is immutable. Packet contains only the matrices, colours,
  // footprint field and wakes which depend on this particular ground.
  const packets = groups.map((g, i) => {
    if (!g.length) return null;
    const matrices = new Float32Array(g.length * 16);
    const colors = new Float32Array(g.length * 3);
    const bounds = extents[i];
    let dry = 0,
      submerged = g.length;
    const thresholds =
      i === 9 && croppedSedges.length ? new Uint8Array(g.length) : null;
    let moss,
      rank = 0,
      hidden = 0;
    for (const [a, c, tuft] of g) {
      const e = a.elements;
      const topY =
        e[13] +
        e[1] * (e[1] < 0 ? bounds[0] : bounds[3]) +
        e[5] * (e[5] < 0 ? bounds[1] : bounds[4]) +
        e[9] * (e[9] < 0 ? bounds[2] : bounds[5]);
      const j = topY >= s.level - 0.001 ? dry++ : --submerged;
      if (thresholds) {
        while (hidden < croppedSedges.length && croppedSedges[hidden] <= rank)
          hidden++;
        // Submerged items are packed backwards after the dry group.
        thresholds[j] = sedgeDetail(
          j + (j < dry ? hidden : croppedSedges.length),
        );
        rank++;
      }
      a.toArray(matrices, j * 16);
      c.toArray(colors, j * 3);
      // j is the final dry-first index, including the reversed submerged end.
      if (tuft) (moss ??= new Uint8Array(g.length))[j] = 1;
    }
    return {
      matrices,
      colors,
      dry,
      moss,
      ...(thresholds ? { thresholds } : {}),
    };
  });
  const pack = layPack(s, surfaceAt);
  return {
    pads,
    bank,
    pack: pack && { mesh: pack.mesh, field: pack.field, size: pack.size },
    ways,
    flowers,
    packets,
    scrub,
    ivy,
    jungle: jungle?.leaves,
    canopy: jungle?.canopy,
    creeper: jungle?.mats,
    props,
    lamps,
    district,
    boulders,
    obstacles: terrain,
    footprints: foot.data,
    clasts: pebbleIndex(s, packets, bank),
    exposure: torrent?.exposure,
    glow: ways.hasAsphalt
      ? streetGlow(ways.mesh?.fixtures, s.level, p)
      : undefined,
    spill: s.paths?.some((p) => p.paving === 3)
      ? poolColours(spill?.data, district, ways, known, surfaceAt)
      : spill?.data,
    blocks,
    cliff: rock.mesh
      ? {
          mesh: rock.mesh,
          sink: rock.sink,
          tops: rock.tops,
          scan: rockOf(s).scan,
        }
      : null,
    treeCount: groups
      .slice(treeStart)
      .reduce((a, b) => a + b.length, groups[12].length),
    planted,
  };
}

// What each house has asked for, from its own axes to those of the plate. A house
// that has not changed arrives without its mesh: then the page remembers.
function indoors(district, known) {
  return district.flatMap(({ h, y, mesh }) => {
    const { world, phi } = frame(h);
    const list = mesh ? mesh.objects : known?.objects?.[h.id],
      fixtures = mesh ? mesh.fixtures : known?.fixtures?.[h.id];
    const c = Math.cos(phi),
      s = Math.sin(phi);
    return (list ?? []).map(
      ([name, u, up, v, turn, scale, ex, ez, ...rest]) => {
        const [x, z] = world(u, v);
        // What leans on a roof turns with the house.
        const lean = [ex * c + ez * s, ez * c - ex * s];
        const [r, g, b, p, q, t] = houseLight(h, [u, up, v], fixtures),
          way = [p * c + t * s, q, t * c - p * s],
          [chance = 0.5, long = 1] = rest;
        return [
          ...[name, x, y + up, z, turn + phi, scale, ...lean, chance, long],
          ...[r, g, b, ...way],
        ];
      },
    );
  });
}

export function populationBuffers({
  tops,
  ways,
  bank,
  pads,
  flowers,
  packets,
  scrub,
  ivy,
  jungle,
  canopy,
  creeper,
  props,
  lamps,
  footprints,
  clasts,
  exposure,
  obstacles,
  district = [],
  glow,
  spill,
  cliff: rock,
  pack,
}) {
  const list = [
    ...bankBuffers(bank),
    footprints.buffer,
    obstacles.buffer,
    pads.buffer,
    flowers.buffer,
  ];
  if (exposure) list.push(exposure.buffer);
  if (scrub) list.push(scrub.buffer);
  if (ivy) list.push(ivy.buffer);
  if (jungle) list.push(jungle.buffer, canopy.buffer, creeper.buffer);
  if (props) list.push(props.buffer);
  if (lamps) list.push(lamps.buffer);
  if (rock)
    list.push(
      ...Object.values(rock.mesh).flatMap((a) => a.buffer ?? []),
      rock.sink.buffer,
      rock.tops.buffer,
    );
  if (pack)
    list.push(
      pack.field.buffer,
      ...Object.values(pack.mesh).map((a) => a.buffer),
    );
  if (clasts) list.push(clasts.buffer);
  const court = ways?.courtyard?.mesh;
  if (court)
    list.push(court.vertices.buffer, court.indices.buffer, court.panes.buffer);
  if (ways?.mask) list.push(ways.mask.buffer);
  if (tops) list.push(tops.buffer);
  if (ways?.mesh)
    list.push(
      ways.mesh.vertices.buffer,
      ways.mesh.indices.buffer,
      ways.mesh.panes.buffer,
    );
  if (ways?.mesh?.flux)
    list.push(ways.mesh.flux.buffer, ways.mesh.incoming.buffer);
  if (glow) list.push(glow.buffer);
  if (spill) list.push(spill.buffer);
  for (const p of packets)
    if (p) {
      list.push(p.matrices.buffer, p.colors.buffer);
      if (p.moss) list.push(p.moss.buffer);
      if (p.thresholds) list.push(p.thresholds.buffer);
    }
  for (const { mesh } of district)
    if (mesh) {
      list.push(mesh.vertices.buffer, mesh.indices.buffer, mesh.panes.buffer);
      if (mesh.flux) list.push(mesh.flux.buffer, mesh.incoming.buffer);
    }
  return list;
}
