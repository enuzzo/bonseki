import assert from "node:assert/strict";
import { initial } from "../../src/app/setup.mjs";
import { readState } from "../../src/app/project-file.mjs";
import { plate } from "../../src/land/plate.mjs";
import { model } from "../../src/visit/tratti.mjs";
import { current } from "../../src/water/current.mjs";
import { surfaceWriter } from "../../src/water/river.mjs";
import { roadDefaults } from "../../src/streets/ways.mjs";
import { home } from "../../src/streets/lot.mjs";

// From a garden to an avenue. The same ground, water, stones, plants, houses
// and roads have to grow on every plate, and none of it may stick out.
const sizes = [
  [10, 10],
  [20, 20],
  [46, 64],
  [120, 120],
  [240, 60],
  [60, 250],
];
const kinds = {
  prato: { type: 3, bed: 3 },
  torrente: { type: 4, bed: 4 },
  costa: { type: 0, bed: 1 },
  canale: { type: 4, bed: 5, landform: 5, depth: 3, bankRelief: 0 },
};
const [only] = process.argv.slice(2);
const stones = {};
for (const [name, traits] of Object.entries(kinds)) {
  if (only && only !== name) continue;
  for (const [width, length] of [[64, 64], ...sizes]) {
    const world = { ...initial, ...traits, width, length, seed: 11 };
    delete world.mooring;
    const p = plate(world);
    // A road from cut to cut and a house beside it, where there is room.
    world.paths = [
      {
        ...roadDefaults,
        id: 1,
        width: 2.6,
        paving: 3,
        points: [
          [-p.hx, p.hz * 0.6],
          [p.hx, p.hz * 0.6],
        ],
      },
    ];
    if (p.hz > 20) world.houses = [home({}, -p.hx + 8, p.hz * 0.6 - 9, 1)];
    const s = readState(world);
    const t = performance.now(),
      m = model(s);
    const took = performance.now() - t;
    let count = 0;
    for (const [kind, packet] of m.packets.entries()) {
      if (!packet) continue;
      assert(packet.matrices.every(Number.isFinite));
      for (let i = 0; i < packet.matrices.length; i += 16) {
        const gap = p.margin(packet.matrices[i + 12], packet.matrices[i + 14]);
        assert(gap > -1e-3, `${name} ${width}x${length} forma ${kind} ${gap}`);
        count++;
      }
    }
    for (const part of ["gravel", "shoots", "wood", "fans", "tellins"]) {
      const sites = m.bank?.[part]?.sites ?? [];
      for (let i = 0; i < sites.length; i += 8)
        assert(p.margin(sites[i], sites[i + 2]) > 0, part);
    }
    const [across, along] = p.map(1024);
    assert.equal(m.footprints.length, across * along);
    assert.equal(m.ways.mask.length, 4 * across * along);
    if (s.type === 4) {
      const { result } = current(
        m.grid.map((y) => y - s.level),
        p,
      );
      const frame = surfaceWriter(result, s.seed, p)(0);
      assert(result.every(Number.isFinite));
      assert.equal(frame.data.length % p.size, 0);
      assert(frame.data.every(Number.isFinite));
    }
    // As many things per square metre as on the plate they were tuned on.
    // A coast has two islands on any sea, so its density follows the land.
    const density = count / (p.width * p.length);
    if (width === 64) stones[name] = density;
    else if (name !== "costa" && p.share > 0.5 && stones[name] > 0.05)
      assert(
        density > stones[name] * 0.4 && density < stones[name] * 2.5,
        `${name} ${width}x${length} densità ${density} contro ${stones[name]}`,
      );
    console.log(
      name,
      `${width}x${length}`,
      "passo",
      p.pitch,
      "oggetti",
      count,
      `${density.toFixed(2)}/m²`,
      `${took.toFixed(0)} ms`,
    );
  }
}

// Streets drawn for one plate are not kept for the next.
if (!only || only === "canale") {
  const { connections } = await import("../../src/streets/crossing.mjs");
  const world = {
    ...initial,
    ...kinds.canale,
    seed: 11,
    houses: [],
    paths: [],
  };
  const lay = (size, prior) => {
    const s = readState({ ...world, ...size });
    return connections(
      s,
      () => 2,
      () => {},
      0,
      prior,
    );
  };
  const short = lay({ width: 64, length: 64 });
  assert(lay({ width: 64, length: 64 }, short).cached);
  assert(!lay({ width: 60, length: 250 }, short).cached);
}
