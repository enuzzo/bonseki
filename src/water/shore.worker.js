import { plate, travelSize } from "../land/plate.mjs";
import { cascadeField } from "./cascades.mjs";
import { populate, populationBuffers } from "../land/populate.mjs";
import { overRock, shoalTops } from "./soundings.mjs";
import { reefSkin } from "../reef/reef-skin.mjs";
import { surfaceWriter } from "./river.mjs";
import { current } from "./current.mjs";
import { rockOf } from "../land/lithology.mjs";
import { facesOf, learnFaces } from "../land/scans.mjs";
import { bookOf, learnBook } from "../land/strata.mjs";
import { surveyPassage } from "../boat/pilot.mjs";
import { bakeShoreMap } from "../ultra/water/shoreMap";
let writer, token, solids;
let skinSent = false;
const footprints = new WeakMap();
const scans = {
  granite: new URL("../land/scans/granite.bin", import.meta.url),
  basalt: new URL("../land/scans/basalt.bin", import.meta.url),
  macigno: new URL("../land/scans/macigno.bin", import.meta.url),
};
const asked = new Set();
self.onmessage = ({
  data: {
    field,
    size,
    id,
    river,
    coast,
    seed,
    batch,
    recycle,
    population,
    passage,
  },
}) => {
  if (passage) {
    self.postMessage({ passage: surveyPassage(passage) });
    return;
  }
  // Scanned rock travels only to the places made of it. If it does not arrive
  // the place still opens, on bare ground.
  const record = population && rockOf(population.s),
    scan = (record?.beds || population?.s.faces?.length) && record?.scan;
  if (scan && !(facesOf(scan) ?? bookOf(scan)) && !asked.has(scan)) {
    asked.add(scan);
    fetch(scans[scan])
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((buffer) => (record.beds ? learnBook : learnFaces)(scan, buffer))
      .catch((e) => console.warn("Roccia non caricata", e))
      .then(() => self.onmessage({ data: { population } }));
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
          plate(s),
        )
      : null;
    if (basin) {
      population.cascade = basin.map;
      population.banks = banks;
    }
    const packet = populate(population);
    packet.tops = overRock(
      shoalTops(
        packet.packets,
        solids,
        packet.ways.piers,
        footprints,
        plate(s),
      ),
      packet.cliff?.tops,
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
  const p = plate(size);
  token = id;
  if (coast) {
    // Wave fronts are traced on a square. It covers the longer side.
    const side = Math.max(p.width, p.length);
    const map = bakeShoreMap(
      (x, z) => field[p.node(x, z)],
      side,
      travelSize(p),
    );
    const travel = map.travel.image.data;
    self.postMessage({ id, travel }, [travel.buffer]);
  }
  if (river) {
    const { result } = current(field, p);
    writer = surfaceWriter(result, seed, p);
    const frame = writer(0);
    self.postMessage({ id, flow: result, frame }, [frame.data.buffer]);
  }
};
