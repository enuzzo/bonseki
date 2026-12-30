import { cascadeField } from "./cascades.mjs";
import { populate, populationBuffers } from "../land/populate.mjs";
import { shoalTops } from "./soundings.mjs";
import { reefSkin } from "../reef/reef-skin.mjs";
import { surfaceWriter } from "./river.mjs";
import { current } from "./current.mjs";
import { surveyPassage } from "../boat/pilot.mjs";
import { bakeShoreMap } from "../ultra/water/shoreMap";
let writer, token, solids;
let skinSent = false;
const footprints = new WeakMap();
self.onmessage = ({
  data: { field, id, river, coast, seed, batch, recycle, population, passage },
}) => {
  if (passage) {
    self.postMessage({ passage: surveyPassage(passage) });
    return;
  }
  if (population) {
    if (population.solids) solids = population.solids;
    // Resolve the water and its banks in one revision. No extra round
    // trip or second copy of the elevation grid on slider changes.
    const { grid, s } = population;
    // Geometry needs the fixed bed. Transfer only the live cascade
    // map to the renderer. Both fields share the same drainage survey.
    const banks = s.springs?.length ? new Float32Array(4 * grid.length) : null;
    const basin = s.springs?.length
      ? cascadeField(
          grid.map((y) => y - s.level),
          s.springs,
          banks,
        )
      : null;
    if (basin) {
      population.cascade = basin.map;
      population.banks = banks;
    }
    const packet = populate(population);
    packet.tops = shoalTops(
      packet.packets,
      solids,
      packet.ways.piers,
      footprints,
    );
    const buffers = populationBuffers(packet);
    if (basin) {
      packet.basin = basin;
      buffers.push(basin.map.buffer);
    }
    if (!skinSent && population.s.bed === 0) {
      packet.skin = reefSkin();
      buffers.push(packet.skin.buffer);
      skinSent = true;
    }
    self.postMessage(
      { population: { number: population.generation, packet } },
      buffers,
    );
    return;
  }
  if (batch !== undefined) {
    if (id === token && writer) {
      const frame = writer(batch, recycle);
      self.postMessage({ id, frame }, [frame.data.buffer]);
    }
    return;
  }
  writer = null;
  token = id;
  if (coast) {
    const map = bakeShoreMap(
      (x, z) =>
        field[Math.round((z + 32) * 2.5) * 161 + Math.round((x + 32) * 2.5)],
      64,
      128,
    );
    const travel = map.travel.image.data;
    self.postMessage({ id, travel }, [travel.buffer]);
  }
  if (river) {
    const { result } = current(field);
    writer = surfaceWriter(result, seed);
    const frame = writer(0);
    self.postMessage({ id, flow: result, frame }, [frame.data.buffer]);
  }
};
