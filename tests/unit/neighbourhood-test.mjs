import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { joinery, MAT } from "../../src/buildings/joinery.mjs";
import { wallCamera } from "../../src/shops/camera-sign.mjs";
import { maple } from "../../src/plants/potted-maple.mjs";
import { roofTable } from "../../src/shops/tea.mjs";
import {
  arcadeWindow,
  shopSign,
  shopEditions,
  bladeSign,
  counterArt,
  prizeShop,
} from "../../src/shops/editions.mjs";
import {
  signInks,
  extraNames,
  kanbanRows,
  festival,
} from "../../src/shops/mise.mjs";
import { issue } from "../../src/shops/records.mjs";
import { screen } from "../../src/shops/game-cabinets.mjs";
import { kindOf, unpackSet } from "../../src/props/props.mjs";
import {
  vending,
  machineFor,
  lantern,
  stool,
  panel,
} from "../../src/shops/shop-props.mjs";
import {
  neonQuarter,
  storefronts,
  varyShops,
} from "../../src/places/yokocho.mjs";
import {
  home,
  eave,
  obstacle,
  foundation,
  frame,
} from "../../src/streets/lot.mjs";
import { connections, grade } from "../../src/streets/crossing.mjs";
import { treeStart, treeForms } from "../../src/plants/arboretum.mjs";
import {
  gridSampler,
  populate,
  populationBuffers,
} from "../../src/land/populate.mjs";
import { buildHome, buildDistrict } from "../../src/buildings/architecture.mjs";
import {
  poolColours,
  streetGlow,
  glowSize,
  glowLayers,
} from "../../src/render/contact.mjs";
import { MathUtils } from "three";
import { elevation } from "../../src/land/bathymetry.mjs";
import { fitsPlant } from "../../src/plants/garden.mjs";
import { littleTokyo } from "../support/little-tokyo.mjs";
import { seaState } from "../../src/water/seaState.mjs";
import {
  onEdge,
  roadArea,
  pathAt,
  strokePoints,
} from "../../src/streets/ways.mjs";
import {
  streets,
  frontage,
  encroaches,
  along,
  throughStreets,
} from "../../src/streets/neighbourhood.mjs";
import { roadDefaults, trackField } from "../../src/streets/ways.mjs";
import { streetViews, storefrontView } from "../../src/places/street-views.mjs";
import {
  readFrame,
  readState,
  decodeProject,
  encodeProject,
} from "../../src/app/project-file.mjs";
const noop = () => {},
  flat = () => 1.02;
const state = readState(neonQuarter());
const { houses, paths } = state;
assert.equal(houses.length, 24);
assert.equal(paths.length, 7);
assert.equal(state.hour, 22.25);
assert.equal(houses.filter((h) => h.corner).length, 16);
assert.deepEqual(neonQuarter().houses, houses);
assert.deepEqual(readState(state), state);
const route = (id, points, paving = 3) => ({
  ...roadDefaults,
  id,
  points,
  paving,
});
// The dry approaches meet the cut. Preserve inner junctions and lots,
// along with round caps in existing projects.
for (const city of [readState(littleTokyo()), state]) {
  assert.deepEqual(readState(city), city);
  if (city !== state) {
    const mild = seaState(city);
    assert(mild.amp > 0 && mild.amp < 0.18 && mild.shelter > 0.9);
    // Opening a saved mirror scene must never opt into ripples.
    const mirror = readState({ ...city, tide: 0 });
    assert.equal(seaState(mirror).amp, 0);
    assert.equal(seaState(mirror).shelter, 0);
    assert.equal(seaState(state).shelter, 0);
  }
  const net = streets(city.paths);
  const hits = roadArea(city.paths);
  const copy = structuredClone(city.paths);
  throughStreets(copy);
  assert.deepEqual(copy, city.paths);
  // Survey the same 40 cm grid as the ground worker, including stamps.
  const heights = Float32Array.from({ length: 161 * 161 }, (_, i) => {
    const x = (i % 161) * 0.4 - 32,
      z = Math.floor(i / 161) * 0.4 - 32;
    let y = elevation(city, x, z);
    for (const [u, v, r, , tool, strength, soft, target] of city.marks) {
      if (tool === 4)
        y +=
          strength *
          (target - y) *
          (1 - MathUtils.smoothstep(Math.hypot(u - x, v - z) / r, 1 - soft, 1));
    }
    return y;
  });
  const bed = gridSampler(heights);
  // Survey all end sections, including both kerbs. At a bridge approach
  // it is the deck, not the bed below it, that must stay on the street.
  const neon = city === state;
  let wetExits = 0;
  let exits = 0,
    spans = 0;
  for (const way of city.paths) {
    const { q: samples, bridges } = grade(way, bed, city.level);
    if (neon && way.width >= 2.6) {
      for (const p of samples) {
        if (p.lifted) continue;
        for (const side of [-1, 1]) {
          const edge = side * (way.width / 2 + 1.055);
          assert(
            Math.abs(bed(p.x + edge * p.dz, p.z - edge * p.dx) - p.floor) <
              0.022,
            "Banchina senza appoggio sulla strada " + way.id + " a " + p.at,
          );
        }
      }
    }
    for (const [a, b] of bridges) {
      spans++;
      if (samples[a].outlet) {
        assert(samples[b].outlet);
        assert(a === 0 || b === samples.length - 1);
        assert(
          samples
            .slice(a, b + 1)
            .every((p) => p.outlet && p.lifted && p.y > city.level + 0.74),
        );
      } else {
        assert(Math.abs(samples[a].y - samples[a - 1].floor) < 0.06);
        assert(Math.abs(samples[b].y - samples[b + 1].floor) < 0.06);
      }
    }
    for (const p of [samples[0], samples.at(-1)]) {
      if (!onEdge([p.x, p.z])) continue;
      exits++;
      assert(Math.abs(Math.max(Math.abs(p.x), Math.abs(p.z)) - 32) < 1e-5);
      assert.equal(pathAt(city.paths, [p.x, p.z]).way.id, way.id);
      if (p.outlet) {
        wetExits++;
        const inward = p.at === 0 ? samples : [...samples].reverse();
        const joint = inward.findIndex((t) => !t.outlet);
        assert(joint > 1);
        assert(Math.abs(inward[joint].floor - p.y) < 0.018);
      }
      for (const offset of [-1, 0, 1]) {
        const d = offset * (way.width * 0.5 + 0.27);
        const x = p.x - p.dz * d,
          z = p.z + p.dx * d;
        const y = bed(x, z);
        assert(p.outlet ? y < city.level : y > city.level + 0.16);
      }
    }
  }
  assert.equal(exits, 8);
  assert.equal(spans, neon ? 4 : 3);
  assert.equal(wetExits, neon ? 4 : 0);
  if (neon) {
    const extents = Array.from({ length: treeStart + treeForms }, () => [
      -0.5, -0.5, -0.5, 0.5, 0.5, 0.5,
    ]);
    const packet = populate({ s: city, grid: heights, extents });
    const { ways, glow } = packet;
    const transfers = populationBuffers(packet);
    assert(glow && transfers.filter((b) => b === glow.buffer).length === 1);
    assert.deepEqual(glow, streetGlow(ways.mesh.fixtures, city.level));
    const { waterfront } = ways;
    assert(waterfront && waterfront.posts >= 5);
    const visit = streetViews(city, null, null, null, null, waterfront);
    const pier = visit.find((v) => v.name === "Lanterne sul canale");
    assert(pier && visit.length === streetViews(city).length + 1);
    const { eye, target, pin } = readFrame(pier);
    assert(bed(eye[0], eye[2]) < city.level);
    assert(Math.hypot(eye[0] - 26.7, eye[1] - 4.2, eye[2] + 28) < 0.001);
    assert.deepEqual(target, waterfront.target);
    assert.deepEqual(pin, waterfront.pin);
    const repeat = connections(city, bed, noop, 0, ways);
    assert(repeat.cached);
    assert.deepEqual(repeat.waterfront, waterfront);
    const bare = city.paths.map((path) => ({ ...path, rail: false }));
    assert.equal(
      connections({ ...city, paths: bare }, bed, noop).waterfront,
      null,
    );
    // The corner has both relief and the correct mask for its wet edge.
    const dose = (x, z) =>
      ways.mask[
        (Math.floor((x + 32) * 16) + 1024 * Math.floor((z + 32) * 16)) * 4 + 1
      ];
    const corners = net.nodes.filter((n) => n.degree === 4);
    assert.equal(corners.length, 4);
    for (const n of corners) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const v = 1.79;
          assert(dose(n.x + i * v, n.z + j * v) > 131);
          assert(dose(n.x + i * 2.15, n.z + j * 2.15) < 120);
        }
    }
    // Include the fitted pots, lamps and all measured slopes in this
    // budget. The flat fixture below only tests the ordinary kerbs.
    console.log(
      "Banchine e incroci sul rilievo",
      ways.mesh.indices.length / 3,
      "triangoli,",
      ways.piers.length,
      "appoggi",
    );
    assert(ways.mesh.vertices.every(Number.isFinite));
    assert(ways.piers.length >= 8);
    assert(roadVertices(ways.mesh, MAT.terracotta).length > 0);
    const deck = roadVertices(ways.mesh, MAT.asphalt);
    assert(
      deck.length > 0 &&
        deck.every(
          ([x, y, z]) =>
            Math.max(Math.abs(x), Math.abs(z)) < 32.0001 &&
            y > city.level + 0.74,
        ),
    );
    assert(
      roadVertices(ways.mesh, MAT.cutStone).some(([, y]) => y < city.level),
    );
    assert(roadVertices(ways.mesh, MAT.paper).some(([, y]) => y > 2.7));
    assert.equal(city.garden.length, 10);
    for (const mark of city.garden)
      assert(fitsPlant(mark, city.level, bed, hits));
  }
  assert(!city.houses.some((h) => encroaches(h, net, 0)));
  assert(
    !city.garden.some(([k, x, z]) => (k <= 5 || k === 11) && hits(x, z, 0.3)),
  );
}
const slope = {
  ...route(1, [
    [22, -20],
    [32, 0],
  ]),
  width: 3,
};
assert(roadArea([slope])(32, 2.4));
assert(pathAt([slope], [32, 2.4], 0));
assert(!roadArea([slope])(32, 3.8));
const slopedTexture = trackField([slope], 256);
assert(slopedTexture[4 * (255 + 256 * 137) + 1] > 128);
const closed = {
  ...slope,
  points: [
    [22, -20],
    [30, 0],
  ],
};
assert(!roadArea([closed])(30, 2.4));
assert(!pathAt([closed], [30, 2.4]));
assert(!onEdge(strokePoints(slope.points, 3, 1).at(-1)));
console.log(
  "Tokyo · 12 uscite asciutte e 4 su ponte, taglio in diagonale, sentiero e fondo cieco conservati",
);
const plan = streets(paths);
// Connected graph. Four finite faces, six T's off the ring and in the two
// alleys. A simple hit count cannot distinguish two roads that meet twice.
const E = [...plan.roads.values()].reduce((s, r) => s + r.cuts.length - 1, 0);
assert.equal(E - plan.nodes.length + 1, 4);
assert.deepEqual(
  plan.nodes.map((n) => n.degree).sort(),
  [1, 1, 1, 1, 1, 1, 1, 1, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4],
);
for (const r of plan.roads.values())
  for (const { node, at } of r.cuts) {
    const [x, z] = along(r, at);
    assert(Math.hypot(x - node.x, z - node.z) < 0.003);
  }
const cross = [
  route(7, [
    [-14, 0],
    [14, 0],
  ]),
  route(2, [
    [0, 14],
    [0, -14],
  ]),
];
assert.equal(streets(cross).nodes.filter((n) => n.degree === 4).length, 1);
const bend = route(3, [
  [-14, 9],
  [2, -10],
  [8, -13],
]);
const net = streets([cross[0], bend]);
assert.equal(net.nodes.filter((n) => n.degree === 4).length, 1);
assert(encroaches(home({ angle: 39 }), net));
assert(!encroaches(home({ angle: 39, x: 19, z: 22 }), net));
const fronts = frontage([cross[0]], 43, [
  [7, 1, 7, 5, 5, 2, 1],
  [7, -1, 7, 4, 4, 2, 2],
]);
for (const h of fronts) {
  const pt = frame(h).world(0, h.d * 0.5);
  assert(Math.abs(pt[1]) < Math.abs(h.z));
}
assert.throws(() => frontage(cross, 3, [[7, 1, 14, 4, 4, 2, 1]]), /strada/);
assert.throws(() => frontage(cross, 3, [[2, -1, -1, 4, 4, 2, 1]]), /fuori/);
const sameSpace = ({ x, z, id, w, d, floors, angle, corner }) => [
  x,
  z,
  id,
  w,
  d,
  floors,
  angle,
  corner,
];
const mix = (group) =>
  Array.from(
    { length: 8 },
    (_, i) => group.filter((h) => h.shop === i + 1).length,
  );
assert.equal(festival.cell, counterArt.cabinet + 1);
assert.equal(kanbanRows * 8, festival.cell + 8);
assert.equal(extraNames.length, 7);
let signature = new Set();
// The glass face stays continuous at the borders and on the reverse.
// Changing the length beyond the typeset page only grows blank margins.
for (const tall of [false, true]) {
  const id = tall ? 17 : 3;
  const axis = Number(tall);
  function proof(long) {
    const g = joinery(91, true);
    panel(g, 0, 0, 0, tall ? 0.64 : long, tall ? long : 0.64, id, true);
    const { vertices: v } = g.finish();
    const seen = [new Map(), new Map()];
    for (let j = 0; j < v.length; j += 13) {
      if (v[j + 11] !== MAT.sign) continue;
      assert.equal(v[j + 12], id);
      const back = v[j + 5] < 0;
      const coords = seen[Number(back)];
      const texture = v[j + 9 + axis];
      const position = v[j + axis] * (back && !tall ? -1 : 1);
      if (coords.has(texture))
        assert(Math.abs(coords.get(texture) - position) < 1e-6);
      coords.set(texture, position);
    }
    const front = [...seen[0]].sort((a, b) => a[0] - b[0]);
    assert.equal(front.length, 6);
    assert.equal(front[0][0], 0);
    assert.equal(front[5][0], 1);
    assert(Math.abs(front[5][1] - front[0][1] - (long - 0.076)) < 1e-6);
    for (const [u, x] of front) assert(Math.abs(seen[1].get(u) - x) < 1e-6);
    const lengths = front.slice(1).map(([, x], i) => x - front[i][1]);
    assert(lengths.every((x) => x > 0));
    return lengths;
  }
  const short = proof(4),
    long = proof(6);
  for (let j = 0; j < 5; j++)
    assert(Math.abs(long[j] - short[j] - (j % 2)) < 1e-6);
}

const palettes = Array.from({ length: 8 }, () => new Set());
function checkSign(h) {
  const { badge, primary, secondary } = shopSign(h);
  const t = h.shop - 1;
  palettes[t].add(primary);
  assert.deepEqual(
    shopSign({ ...h, angle: h.angle + 90, x: 0, z: 0 }),
    shopSign(h),
  );
  if (prizeShop(t, h.variant)) {
    assert.equal(badge, counterArt.capsule);
    return;
  }
  assert.equal(badge % 8, t);
  assert(
    badge >= 0 && (badge < 16 || (badge >= 80 && badge < counterArt.cabinet)),
  );
  const edition = badge < 8 ? 0 : badge < 16 ? 1 : 2;
  assert.deepEqual(signInks[t][edition].slice(3), [primary, secondary]);
}
for (const seed of [
  ...Array.from({ length: 64 }, (_, i) => i),
  802917,
  2147483647,
]) {
  const a = storefronts(seed),
    b = varyShops(a.houses, seed);
  assert.deepEqual(a.paths, paths);
  assert.deepEqual(mix(a.houses), Array(8).fill(3));
  assert.deepEqual(mix(b), mix(a.houses));
  assert.deepEqual(b.map(sameSpace), a.houses.map(sameSpace));
  assert(
    b.every(
      (h, i) =>
        h.shop !== a.houses[i].shop && h.variant !== a.houses[i].variant,
    ),
  );
  for (const [i, h] of b.entries()) {
    assert.equal(obstacle(h, b.slice(0, i)), "");
    assert(!encroaches(h, plan));
    assert([1, 2].includes(h.style));
  }
  for (const list of [a.houses, b]) {
    const editions = shopEditions(list);
    assert.deepEqual(shopEditions(list.slice().reverse()), editions);
    for (let shop = 1; shop <= 8; shop++) {
      const row = list.filter((h) => h.shop === shop);
      const badges = new Set(
        row.map((h) => shopSign({ ...h, edition: editions.get(h.id) }).badge),
      );
      assert.equal(badges.size, 3);
      for (const h of row) {
        const printed = { ...h, edition: editions.get(h.id) };
        checkSign(printed);
        for (const flip of [true, false]) {
          const blade = bladeSign(h, flip);
          if (prizeShop(shop - 1, h.variant))
            assert.equal(blade.id, counterArt.vertical);
          else assert.equal(blade.glow, signInks[shop - 1][Number(flip)][3]);
        }
      }
    }
    const range = list
      .filter((h) => h.shop === 8)
      .map((h) => h.variant % 3)
      .sort();
    assert.deepEqual(range, [0, 1, 2]);
    const names = new Set([
      "Capsule",
      "Cabinati",
      "Distributore",
      "Giradischi",
    ]);
    for (const v of streetViews({ ...a, houses: list })) {
      readFrame(v);
      if (!names.delete(v.name)) continue;
      assert(!list.some((h) => frame(h, 0.28).covers(v.eye[0], v.eye[2])));
      assert(Math.hypot(...v.eye.map((n, j) => n - v.pin[j])) > 1.3);
    }
    assert.equal(names.size, 0);
  }
  signature.add(JSON.stringify(a.houses.map((h) => h.shop)));
}
assert.equal(signature.size, 66);
// What stands at the wall of a shop is modelled: every name is in a set, nothing
// grows through the wall behind it, and a machine lights the pavement in front.
{
  const read = (set) => {
      const b = readFileSync(
        new URL(`../../src/props/${set}.bin`, import.meta.url),
      );
      return unpackSet(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    },
    roadside = read("roadside"),
    shapes = { ...roadside, ...read("vending") },
    reach = (name, axis, scale) => {
      let low = 0,
        high = 0;
      const { position } = shapes[name];
      for (let i = axis; i < position.length; i += 3) {
        low = Math.min(low, position[i]);
        high = Math.max(high, position[i]);
      }
      return [low * scale, high * scale];
    };
  for (const name of Object.keys(shapes)) assert.ok(kindOf.has(name), name);
  const seen = new Set();
  for (const t of [1, 3, 6])
    for (let v = 0; v < 12; v++) seen.add(machineFor(t, v));
  for (let t = 0; t < 8; t++) seen.add(machineFor(t, 0, true));
  assert.equal(seen.size, 7, "every machine is used somewhere");
  for (const name of seen) {
    const g = joinery(55, true),
      x = vending(g, name, 0, -1, 2),
      m = g.finish();
    assert.deepEqual(
      m.objects.map(([n]) => n),
      [name],
    );
    assert.ok(m.fixtures?.length > 0, name + " gives no light");
    const z = m.objects[0][3];
    assert.ok(z + reach(name, 2, 0.93)[0] > -0.02, name + " is in the wall");
    assert.ok(z + reach(name, 2, 0.93)[0] < 0.08, name + " leaves the wall");
    assert.ok(x + reach(name, 0, 0.93)[0] > -2.03, name + " is too wide");
  }
  for (const name of ["condenser_wall", "gas_meter", "electric_meters"])
    assert.ok(reach(name, 2, 1)[0] > -0.03, `${name} goes into the wall`);
}
for (const index of [0, 5, 17, 60]) {
  const list = Array.from({ length: 24 }, (_, j) => issue(index, j));
  assert.equal(new Set(list).size, 24);
}
{
  const g = joinery(16, true);
  screen(g, 0, 39);
  const tube = roadVertices(g.finish(), MAT.crt);
  const z = tube.map((p) => p[2]);
  assert(Math.max(...z) - Math.min(...z) > 0.04);
  assert(tube.some((p) => p[3] > 0.15) && tube.some((p) => p[3] < -0.15));
}
const views = streetViews(state);
assert.equal(views.length, 17);
assert.equal(new Set(views.map((v) => v.name)).size, views.length);
for (const v of views) {
  const shot = readFrame(v);
  assert.equal(shot.eye.length, 3);
  assert(
    !houses.some(
      (h) =>
        frame(h, 0.08).covers(shot.eye[0], shot.eye[2]) && shot.eye[1] < 10,
    ),
  );
  const { state: clone, pose } = decodeProject(
    encodeProject("Vicolo", state, shot),
  );
  assert.deepEqual(clone, state);
  assert.deepEqual(pose, shot);
}
assert.deepEqual(streetViews({ paths: [], houses: [] }), []);
assert.doesNotThrow(() =>
  streetViews({
    paths: [
      route(7, [
        [32, 32],
        [31.97, 31.84],
      ]),
    ],
    houses,
  }),
);
const original = houses[0];
const moved = home({ ...original, x: -3, z: 1, angle: original.angle + 90 });
const local = (h) => {
  const [x, , z] = storefrontView(h, true).eye;
  return frame(h).local(x, z);
};
assert(
  Math.hypot(...local(original).map((u, i) => u - local(moved)[i])) < 1e-6,
);
for (const [t, labels] of palettes.entries())
  assert.equal(labels.size, signInks[t].length + Number(t === 7));
const vacant = home({ ...original, shop: 0 });
assert(!Object.hasOwn(vacant, "shop") && !Object.hasOwn(vacant, "corner"));
assert.equal(varyShops([vacant], 12)[0], vacant);
for (const data of [
  { shop: 23 },
  { corner: 4 },
  { style: 0, shop: 3 },
  { style: 3, shop: 5 },
  { shop: 0, corner: 1 },
]) {
  assert.throws(() =>
    readState({ ...state, houses: [{ ...original, ...data }] }),
  );
}
const plain = trackField(
  [
    route(
      4,
      [
        [0, 0],
        [2, 2],
      ],
      0,
    ),
  ],
  128,
);
const mixed = trackField(
  [
    route(
      4,
      [
        [0, 0],
        [2, 2],
      ],
      0,
    ),
    ...paths,
  ],
  128,
);
assert.equal(plain.length, 128 ** 2);
assert.equal(mixed.length, 4 * 128 ** 2);
assert.deepEqual(
  mixed.filter((_, i) => !(i % 4)),
  plain,
);
const sample = (x, z, c) =>
  mixed[4 * (Math.floor((x + 32) * 2) + 128 * Math.floor((z + 32) * 2)) + c];
assert(
  sample(0, 0, 1) > 128 &&
    sample(-10, 0, 1) < 128 &&
    sample(-10, -1.7, 1) > 128,
);
assert.equal(sample(0, 0, 3), Math.round(1.34 * 42));
assert.equal(sample(20, 19, 3), Math.round(3.55 * 42));
const ways = connections(state, flat, noop);
assert.equal(ways.waterfront, null);
assert.equal(ways.streetLevel, 1.02);
assert.equal(ways.spans, 0);
assert(ways.mesh.fixtures.length >= 24);
const elevated = connections(
  { ...state, paths: [cross[0]] },
  (x, z) => (Math.abs(x) < 4 ? -1 : 1),
  noop,
);
assert(elevated.spans > 0);
// Kerbs sit on measured surfaces all the way round the turn. No
// transverse wall may block the junction or continue over open water.
function roadVertices(mesh, kind) {
  const found = [];
  for (let i = 0; i < mesh.vertices.length; i += 13) {
    if (mesh.vertices[i + 11] === kind)
      found.push(mesh.vertices.slice(i, i + 6));
  }
  return found;
}
assert(roadVertices(ways.mesh, MAT.marking).length > 0);
assert(roadVertices(ways.mesh, MAT.castIron).length > 0);
const samples = roadVertices(ways.mesh, MAT.kerb);
assert(samples.length > 128);
assert(samples.every((p) => p.every(Number.isFinite)));
assert(samples.every(([, y]) => y >= 0.994 && y <= 1.074));
assert(samples.some(([, y, , , n]) => y > 1.072 && n > 0.99));
const streetSet = (paths, bed = flat) =>
  connections({ ...state, houses: [], paths }, bed, noop).mesh;
const xing = roadVertices(streetSet(cross), MAT.kerb);
assert(
  xing.length > 0 &&
    xing.every(([x, , z]) => Math.max(Math.abs(x), Math.abs(z)) > 0.775),
);
const slopeSite = (x, z) => 1.15 + 0.006 * x - 0.012 * z;
const bends = roadVertices(streetSet([bend], slopeSite), MAT.kerb);
assert(bends.length > 0);
for (const [x, y, z] of bends) {
  const h = y - slopeSite(x, z);
  assert(h >= -0.022001 && h <= 0.031001);
}
const gap = roadVertices(
  streetSet([cross[0]], (x) => (Math.abs(x) < 4 ? -1.35 : 1.55)),
  MAT.kerb,
);
assert(gap.every(([x]) => Math.abs(x) > 4));
const none = roadVertices(streetSet([{ ...cross[0], paving: 1 }]), MAT.kerb);
assert.equal(none.length, 0);

// Sample a single light at cell centres. Green and blue are narrower
// in absolute value. The sign of the vertical direction flips above it.
{
  const offset = 32 / glowSize;
  const light = [offset, 4.5, offset, 1, 0.5, 0.125, 1 / 9];
  assert.equal(streetGlow([], 0), undefined);
  const field = streetGlow([light], 0);
  assert.equal(field.byteLength, glowSize * glowSize * glowLayers * 4);
  const cell = (h, dx = 0, dz = 0) => {
    const mid = glowSize / 2;
    const i = 4 * (mid + dx + (mid + dz + h * glowSize) * glowSize);
    return field.subarray(i, i + 4);
  };
  assert(cell(4)[0] > cell(4)[1] && cell(4)[1] > cell(4)[2]);
  const half = glowLayers / 2;
  assert(cell(half + 3)[1] > 128 && cell(half + 5)[1] < 128);
  assert(cell(half + 4, -2)[0] > 128 && cell(half + 4, 2)[0] < 128);
  assert(cell(half + 4, 0, -2)[2] > 128 && cell(half + 4, 0, 2)[2] < 128);
  assert(cell(3)[0] === cell(5)[0] && cell(4, -2)[0] === cell(4, 0, 2)[0]);
  assert(cell(4)[0] > cell(3)[0] && cell(3)[0] > cell(2)[0]);
  assert.deepEqual([...cell(1).slice(0, 3)], [0, 0, 0]);
  assert.deepEqual(streetGlow([[offset, 1.5, ...light.slice(2)]], -3), field);
  const edge = streetGlow([[-32 + offset, ...light.slice(1)]], 0);
  for (let i = 4 * (glowSize - 1); i < edge.length / 2; i += 4 * glowSize)
    assert.equal(edge[i], 0);
}

const before = buildDistrict(houses, 0, flat, noop);
const known = {
  ...Object.fromEntries(before.map((e) => [e.h.id, e.key])),
  fixtures: Object.fromEntries(before.map((e) => [e.h.id, e.mesh.fixtures])),
  ways: {
    key: ways.key,
    contacts: ways.contacts,
    piers: ways.piers,
    fixtures: ways.mesh.fixtures,
  },
};
const reuse = buildDistrict(houses, 0, flat, noop, known);
const pathsAgain = connections(state, flat, noop, 0, known.ways);
assert(pathsAgain.cached && !pathsAgain.mesh && !pathsAgain.mask);
assert.equal(streetGlow(pathsAgain.mesh?.fixtures, state.level), undefined);
assert(
  !connections(
    { ...state, level: state.level + 0.3 },
    flat,
    noop,
    0,
    known.ways,
  ).cached,
);
assert(
  !connections({ ...state, garden: [] }, flat, noop, 0, known.ways).cached,
);
assert(reuse.every((e) => !e.mesh));
const a = poolColours(null, before, ways, null, flat);
assert(a.some((v, i) => i % 4 && v > 0));
assert(!a.some((v, i) => !(i % 4) && v > 0));
assert.deepEqual(poolColours(null, reuse, pathsAgain, known, flat), a);
const changed = buildDistrict([moved], 0, flat, noop, known);
assert(!changed[0].mesh);
assert.deepEqual(
  poolColours(null, changed, {}, known, flat),
  poolColours(null, buildDistrict([moved], 0, flat, noop), {}, null, flat),
);
assert.notDeepEqual(
  poolColours(null, changed, {}, known, flat),
  poolColours(null, [before[0]], {}, null, flat),
);
// Lamp curvature must not affect stuff placed after a lamp. Check all
// normals in a rotated frame, including the seam of the paper tube.
for (const word of [0, 59, 61, 63]) {
  const a = joinery(451, true),
    b = joinery(451, true);
  a.at(0.5, 0, 0.8, 0.783, () => lantern(a, 0, 1.96, 0, 0.22, 0xffa965, word));
  for (let q = 0; q < (word ? 49 : 52); q++) b.random();
  assert.equal(a.random(), b.random());
  const { vertices } = a.finish(),
    seen = new Set();
  for (let j = 0; j < vertices.length; j += 13) {
    if (vertices[j + 11] !== MAT.paper) continue;
    const [x, y, z, nx, ny, nz, , , , u, v] = vertices.subarray(j, j + 11);
    assert(u >= 0 && u <= 1 && v >= 0 && v <= 1);
    assert(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
    assert((x - 0.5) * nx + (z - 0.8) * nz > 0);
    assert((y - 1.96) * ny >= -1e-5);
    seen.add(Math.round(u * 100));
  }
  assert(seen.size > 9);
}
// The new coping must fit the old enclosure exactly. Test the top area,
// direction, seam positions, seed budget and beam falloff along a fascia.
for (const yaw of [0, 0.517, Math.PI * 0.5]) {
  const g = joinery(298, true),
    previous = joinery(298, true);
  const W = 4.8,
    D = 6.9;
  for (const block of [g, previous])
    block.at(0.15, 0, -1.7, yaw, () => {
      block.panelLight(
        0,
        0.64,
        D * 0.5 + 0.14,
        0xffcb71,
        1.76,
        1.95,
        0.96,
        0.96,
      );
      const shell = block === g ? block.ledge : block.box;
      shell(0, -0.15, 0, W, 0.3, D, MAT.concrete, 0xaabbbc);
    });
  assert.equal(g.random(), previous.random());
  const { vertices: v, indices, flux } = g.finish();
  let area = 0,
    peak = 0,
    dim = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 13,
      b = indices[i + 1] * 13,
      c = indices[i + 2] * 13;
    if (v[a + 11] !== MAT.coping) continue;
    assert(Math.abs(v[a + 4] - 1) < 0.00001);
    const signed =
      (v[b + 2] - v[a + 2]) * (v[c] - v[a]) -
      (v[b] - v[a]) * (v[c + 2] - v[a + 2]);
    assert(signed > 0);
    area += signed * 0.5;
    for (const k of [a, b, c]) {
      const x =
        (v[k] - 0.15) * Math.cos(yaw) - (v[k + 2] + 1.7) * Math.sin(yaw);
      const z =
        (v[k] - 0.15) * Math.sin(yaw) + (v[k + 2] + 1.7) * Math.cos(yaw);
      assert(Math.abs(x) < W * 0.5 + 0.0001 && Math.abs(z) < D * 0.5 + 0.0001);
      if (z > D * 0.5 - 0.0001) {
        if (Math.abs(x) > 0.48 * W) dim = Math.max(dim, flux[(k / 13) * 3]);
        else if (Math.abs(x) < 0.22) peak = Math.max(peak, flux[(k / 13) * 3]);
      }
    }
  }
  assert(Math.abs(area - W * D) < 0.0001);
  assert(peak > 50 && dim === 0);
}
// The lightbox is opaque on the back of a wall sign. Turning the
// builder frame must carry the beam with it. A two-sided street blade
// keeps the same pole footprint and illuminates both pavements.
for (const yaw of [0, 0.49, Math.PI / 2, 4.4]) {
  const readings = (both, height = 1.6) => {
    const g = joinery(92, true);
    g.at(0.84, 1.3, -1.7, yaw, () => {
      g.panelLight(0.3, 0.4, 0, 0xfff0cc, 1.7, 3, 0.65, height, both);
      for (const [sign, dy] of [
        [1, 0],
        [-1, 0],
        [1, 0.77],
        [1, 3.8],
      ]) {
        const x = 0.3,
          y = 0.4 + dy,
          z = 0.89 * sign;
        // The small test patches face the diffuser on either side.
        g.face(
          [x, y, z],
          [x, y + 0.01, z],
          [x + 0.01 * sign, y + 0.01, z],
          [x + 0.01 * sign, y, z],
          MAT.metal,
          0x444444,
        );
      }
    });
    return g.finish();
  };
  const front = readings(false),
    blade = readings(true),
    short = readings(true, 0.23);
  assert.equal(front.fixtures.length, 1);
  assert.equal(front.fixtures[0].length, 7);
  assert.deepEqual(front.fixtures, blade.fixtures);
  assert.deepEqual(front.vertices, blade.vertices);
  assert(front.flux[0] > front.flux[12] * 2);
  assert.equal(blade.flux[0], blade.flux[12]);
  assert(blade.flux[24] > short.flux[24]);
  assert.equal(front.flux[36], 0);
}
// A table lamp must not light the paving underneath through the solid
// top. Test a rotated, off-centre 2:1 stop at two heights, with a second
// sample outside its footprint, without changing fixture packets.
for (const angle of [0, 0.49, Math.PI / 2, 4.4]) {
  const lamp = (dark) => {
    const g = joinery(179, true);
    g.at(2, 7, -0.621, angle, () => {
      g.source(
        0.12,
        1,
        0,
        0xffd790,
        2,
        4,
        dark
          ? { centre: [0.12, 0.5, 0], halfWidth: 0.42, halfDepth: 0.155 }
          : null,
      );
      for (const [x, y, z] of [
        [0.12, 0, 0],
        [0.12, 0.56, 0],
        [0.12, 0, 0.49],
        [0.61, 0, 0],
      ]) {
        g.face(
          [x, y, z],
          [x, y, z + 0.016],
          [x + 0.01, y, z + 0.016],
          [x + 0.01, y, z],
          MAT.roofPaver,
          0x444444,
        );
      }
    });
    return g.finish();
  };
  const shield = lamp(true),
    open = lamp(false);
  assert.deepEqual(open.fixtures, shield.fixtures);
  assert.deepEqual(open.vertices, shield.vertices);
  assert(shield.flux[0] < open.flux[0] * 0.25);
  assert(shield.flux[36] < open.flux[36] * 0.25);
  assert.deepEqual(open.flux.slice(12, 36), shield.flux.slice(12, 36));
}
for (const [draws, draw, layer] of [
  [
    22,
    (g) => roofTable(g, -0.1, 0.02, 0.1, 0.821, { pine: 0xad8461 }),
    MAT.varnish,
  ],
  [521, (g) => maple(g, -0.05, 0, 0.4, 2.4, true), MAT.maple],
]) {
  const a = joinery(149, true),
    b = joinery(149, true);
  draw(a);
  for (let i = 0; i < draws; i++) b.random();
  assert.equal(a.random(), b.random());
  const { vertices, pads } = a.finish();
  assert(vertices.every(Number.isFinite));
  let count = 0;
  for (let j = 0; j < vertices.length; j += 13) {
    if (vertices[j + 11] === layer) count++;
    assert(
      Math.abs(
        Math.hypot(vertices[j + 3], vertices[j + 4], vertices[j + 5]) - 1,
      ) < 1e-5,
    );
  }
  assert(count > 150);
  if (layer === MAT.varnish) {
    const mirrors = pads.filter((p) => p[10] > 0);
    assert(mirrors.length === 1 && mirrors[0][1] > 0.8);
  }
}
// Viewed square on through either side of the shop, there is a gap
// between cabinets. The jamb is narrower than the gap at the controls.
for (const s of [-1, 1])
  for (const d of [4, 4.5, 6.5, 7]) {
    const room = { shop: 8, corner: s, d };
    const joint = arcadeWindow(room);
    const end = Math.min(2.993, d * 0.65);
    assert(joint > 0.86 && joint + 0.86 < end);
    assert.equal(arcadeWindow({ ...room, shop: 1 }), 0);
    assert.equal(arcadeWindow({ ...room, corner: 0 }), 0);
  }

// The camera replaces a plaque and its supports. The position and random
// stream of merchandise further down the wall must be independent of it.
for (const [draws, make, low, high, zMax] of [
  [3, (g) => wallCamera(g, 0), 3.29, 4.27, 0.66],
]) {
  const g = joinery(351, true),
    before = joinery(351, true);
  make(g);
  for (let n = 0; n < draws; n++) before.random();
  assert.equal(g.random(), before.random());
  const { vertices, indices, panes } = g.finish();
  assert(vertices.every(Number.isFinite));
  assert.equal(panes.length, 0);
  assert(indices.length / 3 < 2200);
  let glass = 0;
  for (let j = 0; j < vertices.length; j += 13) {
    const [, y, z, nx, ny, nz] = vertices.subarray(j, j + 6);
    assert(y > low && y < high && z < zMax);
    assert(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
    if (vertices[j + 11] === MAT.pearl && nz > 0.7 && Math.abs(nx) > 0.25)
      glass++;
  }
  assert(glass > 32);
}

// Pads are attached to a local frame, including nested, rotated pieces.
// Adding the ring, the seat or an impression must preserve the layout.
{
  const a = joinery(597, true),
    b = joinery(597, true);
  a.at(2, 1, 3, Math.PI / 2, () =>
    a.at(0.5, 0.2, 0, -Math.PI / 4, () => stool(a, 0, 1, 0xc5331c)),
  );
  for (let i = 0; i < 5; i++) b.random();
  assert.equal(a.random(), b.random());
  const { pads, vertices } = a.finish();
  assert.equal(pads.length, 1);
  const [x, y, z, rx, rz, c, s] = pads[0];
  const r = Math.SQRT1_2;
  for (const diff of [x - 2 - r, y - 1.2, z - 2.5 - r, c - r, s - r])
    assert(Math.abs(diff) < 1e-6);
  assert(rx > 0 && rz > 0);
  let turned = 0;
  for (let i = 0; i < vertices.length; i += 13) {
    const [X, , Z, nx, ny, nz] = vertices.subarray(i, i + 6);
    assert(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
    if (vertices[i + 11] === MAT.vinyl && Math.abs(ny) < 0.001) {
      assert((X - x) * nx + (Z - z) * nz > 0);
      turned++;
    }
  }
  assert(turned > 32);
  const blank = joinery(1, false);
  blank.pad(0, 0, 0, 1);
  assert(!blank.finish().pads);
}
// A traditional shop has one split curtain, a modern one a long sign with its
// emblem. Neither is wider than the front it hangs from.
let curtains = 0,
  fascias = 0;
for (const { h, mesh } of before) {
  if (!h.shop || h.shop > 7) continue;
  const named = (start) =>
    (mesh.objects ?? []).filter(([name]) => name.startsWith(start));
  const cloth = named("noren_"),
    long = named("fascia_").filter(([n, , , , yaw]) => yaw === 0);
  assert.equal(cloth.length, h.style === 1 ? 1 : 0);
  curtains += cloth.length;
  // Sake, skewers and oden are written only on the shops that serve them.
  const words = named("chochin_").filter(([n]) => n !== "chochin_round");
  assert(h.shop === 1 || h.shop === 5 || !words.length);
  for (const [, x, , , , scale] of cloth)
    assert(Math.abs(x) + 1.2 * scale <= h.w / 2);
  assert(long.length > 0);
  for (const [name, x, , , , scale] of long)
    assert(
      Math.abs(x) + (name.includes("icon") ? 0.31 : 1.7) * scale <= h.w / 2,
      name,
    );
  fascias += long.length;
}
assert(curtains > 0 && fascias > curtains);

let tris = 0,
  overhang = 0,
  steam = 0;
function checkMesh(h, m) {
  const n = m.vertices.length / 13;
  assert(m.vertices.every(Number.isFinite));
  assert(m.indices.every((k) => k >= 0 && k < n));
  assert.equal(m.flux.length, n * 3);
  assert.equal(m.incoming.length, n * 4);
  for (const pad of m.pads ?? []) {
    assert.equal(pad.length, 13);
    assert(pad.slice(10).every((v) => v >= 0));
    assert(pad.every(Number.isFinite));
    const [, , , rx, rz, c, s, a, high, low] = pad;
    assert(rx > 0 && rz > 0 && a >= 0 && a <= 1 && low >= 0 && high >= low);
    assert(Math.abs(c * c + s * s - 1) < 1e-6);
  }
  assert(
    m.fixtures.every(
      (f) => f.length === 7 && f.every(Number.isFinite) && f[6] > 0,
    ),
  );
  if (h.shop === 5 || h.shop === 3 || h.shop === 1) assert(m.steam?.length > 0);
  else assert(!m.steam);
  for (const jet of m.steam ?? []) {
    const [x, y, z, { mouth: w, height: H }] = jet;
    assert(Math.abs(z) < h.d / 2 && y > 0 && w > 0);
    // Over a counter it stays under the ceiling; out of the hood of a kitchen
    // it climbs in the open, within the gap between two houses.
    const out = Math.abs(x) - h.w / 2;
    assert(out < 0 ? y + H < 2.69 : y > 2.2 && out < 0.6);
  }
  const badges = new Set();
  for (let j = 0; j < m.vertices.length; j += 13) {
    const kind = m.vertices[j + 11],
      code = m.vertices[j + 12];
    if (
      (kind === MAT.sign || kind === MAT.print) &&
      (code < 16 ||
        code === counterArt.capsule ||
        (code >= 80 && code < counterArt.cabinet))
    ) {
      badges.add(code);
    }
    overhang = Math.max(
      overhang,
      Math.abs(m.vertices[j]) - h.w / 2,
      Math.abs(m.vertices[j + 2]) - h.d / 2,
    );
  }
  // One shop, one name, on the front and round the corner.
  const names = new Set(
    (m.objects ?? [])
      .map(([name]) => name)
      .filter((n) => n.startsWith("fascia_") && !n.includes("icon")),
  );
  assert.equal(names.size, h.shop > 7 ? 0 : 1, JSON.stringify([...names]));
  assert.deepEqual([...badges], h.shop > 7 ? [shopSign(h).badge] : []);
  assert(
    overhang <= eave(h) + 0.0001,
    "aggetto " + overhang + " " + JSON.stringify(h),
  );
}
const editions = shopEditions(houses);
for (const { h, mesh } of before) {
  checkMesh({ ...h, edition: editions.get(h.id) }, mesh);
  tris += mesh.indices.length / 3;
  steam += mesh.steam?.length ?? 0;
}
for (let i = 0; i < 48; i++) {
  const h = home({
    shop: 1 + (i % 8),
    id: i + 100,
    variant: 1 + i,
    style: 1 + ((i >> 3) & 1),
    w: i < 32 ? 4 : 14,
    d: i < 32 ? 4 : 14,
    floors: (i % 4) + 1,
    corner: i >= 16 ? -1 : 1,
  });
  checkMesh(h, buildHome(h, foundation(h, flat, 0)));
}
console.log(
  "Tokyo · 4 isolati · 66 semi · 17 vedute · " +
    tris +
    " triangoli opachi, " +
    ways.mesh.indices.length / 3 +
    " stradali · " +
    steam +
    " fonti di vapore · aggetto max " +
    overhang.toFixed(3) +
    " m",
);
