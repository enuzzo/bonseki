import { plate } from "../land/plate.mjs";
import { home, frame, eave, obstacle } from "./lot.mjs";
import { hashCell } from "../land/landform.mjs";
import { distance, lengths, line } from "./ways.mjs";

const { min, max, abs, atan2, PI, floor } = Math;
const cross = (x, z, dx, dz) => x * dz - z * dx;
const eps = 0.003;

// Survey the same rounded centreline as the path brush. A meeting on paper
// is a candidate for a crossing, not proof that two decks are level.
export function streets(paths, p = plate()) {
  const nodes = [],
    buckets = new Map(),
    joints = new Map();
  function meet(road, at, x, z) {
    const kx = Math.round(x * 100),
      kz = Math.round(z * 100);
    let node;
    for (let i = kx - 1; i <= kx + 1 && !node; i++)
      for (let j = kz - 1; j <= kz + 1 && !node; j++)
        node = joints
          .get(i * 10000 + j)
          ?.find((n) => Math.hypot(n.x - x, n.z - z) <= eps);
    if (!node) {
      node = { x, z, arms: [] };
      const k = kx * 10000 + kz;
      if (!joints.has(k)) joints.set(k, []);
      joints.get(k).push(node);
      nodes.push(node);
    }
    const here = max(0, min(road.length, at));
    if (!node.arms.some((p) => p.id === road.id && abs(p.at - here) <= eps)) {
      node.arms.push({ id: road.id, at: here, width: road.width });
      road.cuts.push({ at: here, node });
    }
  }
  function junction(a, b) {
    const d = cross(a.u, a.v, b.u, b.v);
    const x = b.x - a.x,
      z = b.z - a.z;
    if (abs(d) < 1e-6) return; // collinear continuations share their endpoint
    const t = cross(x, z, b.u, b.v) / d;
    if (t < -eps || t > a.len + eps) return;
    const s = cross(x, z, a.u, a.v) / d;
    if (s < -eps || s > b.len + eps) return;
    const px = a.x + a.u * t,
      pz = a.z + a.v * t;
    meet(a.road, a.at + t, px, pz);
    meet(b.road, b.at + s, px, pz);
  }
  const roads = new Map();
  for (const path of paths) {
    const points = line(path, p);
    if (points.length < 2) continue;
    const stations = lengths(points);
    const road = {
      id: path.id,
      width: path.width,
      length: stations.at(-1),
      cuts: [],
      points,
      stations,
    };
    roads.set(road.id, road);
    meet(road, 0, ...points[0]);
    meet(road, road.length, ...points.at(-1));
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [x1, z1] = points[i],
        len = stations[i] - stations[i - 1];
      if (len < 1e-6) continue;
      const a = {
        road,
        x,
        z,
        u: (x1 - x) / len,
        v: (z1 - z) / len,
        at: stations[i - 1],
        len,
        i,
      };
      const seen = new Set();
      for (
        let gx = floor((min(x, x1) - eps) / 4);
        gx <= floor((max(x, x1) + eps) / 4);
        gx++
      )
        for (
          let gz = floor((min(z, z1) - eps) / 4);
          gz <= floor((max(z, z1) + eps) / 4);
          gz++
        ) {
          const cell = gx * 1024 + gz;
          if (!buckets.has(cell)) buckets.set(cell, []);
          const list = buckets.get(cell);
          for (const b of list) {
            if (seen.has(b) || (b.road === road && i - b.i < 2)) continue;
            seen.add(b);
            junction(a, b);
          }
          list.push(a);
        }
    }
  }
  for (const n of nodes)
    n.degree = n.arms.reduce(
      (k, a) =>
        k + 1 + Number(a.at > eps && a.at < roads.get(a.id).length - eps),
      0,
    );
  for (const road of roads.values()) road.cuts.sort((a, b) => a.at - b.at);
  return { roads, nodes };
}

// Extend only outward-facing arms and outside corners, after surveying
// the lots. A narrow lane joining a through road must stop at its T.
// The editable centreline ends at the cut. The surface continues beyond
// it when rasterised. Project files keep their normal world bounds.
export function throughStreets(paths, network, p = plate()) {
  network ??= streets(paths, p);
  for (const way of paths) {
    const road = network.roads.get(way.id);
    if (!road || way.paving < 3) continue;
    for (const start of [true, false]) {
      const cut = road.cuts.at(start ? 0 : -1);
      const [x, z] = road.points.at(start ? 0 : -1);
      const [u, v] = road.points.at(start ? 1 : -2);
      const dx = x - u,
        dz = z - v;
      if (cut.node.degree > 2 || x * dx + z * dz <= 0) continue;
      const edge = (a, dir, half) =>
        dir ? (half * Math.sign(dir) - a) / dir : Infinity;
      const t = min(edge(x, dx, p.hx), edge(z, dz, p.hz));
      if (t <= 0) continue;
      const end = [x + t * dx, z + t * dz].map((c) => +c.toFixed(3));
      if (start) way.points.unshift(end);
      else way.points.push(end);
    }
  }
}

export function along(road, at) {
  const { points, stations } = road;
  const t = min(road.length, max(0, at));
  let i = 1;
  while (i < points.length - 1 && t > stations[i]) i++;
  const [x, z] = points[i - 1],
    [u, v] = points[i];
  const f = (t - stations[i - 1]) / max(1e-9, stations[i] - stations[i - 1]);
  return [x + (u - x) * f, z + (v - z) * f];
}

// Exact segment vs. expanded oriented lot. Sampling only the four corners
// misses a narrow lane passing diagonally through the centre of a house.
export function encroaches(h, network, space = eave(h)) {
  const box = frame(h, space);
  for (const road of network.roads.values()) {
    const r = road.width / 2;
    let [x, z] = box.local(...road.points[0]);
    for (let i = 1; i < road.points.length; i++) {
      const [u, v] = box.local(...road.points[i]);
      const t = abs((u - x) * z - (v - z) * x);
      if (
        min(x, u) < box.a + r &&
        max(x, u) > -box.a - r &&
        min(z, v) < box.b + r &&
        max(z, v) > -box.b - r &&
        t <= (box.a + r) * abs(v - z) + (box.b + r) * abs(u - x)
      )
        return true;
      x = u;
      z = v;
    }
  }
  return false;
}

// street id, side, station along that street, lot width and depth,
// floors, architecture, surface finish, optional setback. The result
// is a list of ordinary, independently editable homes in world space.
export function frontage(paths, seed, parcels, p = plate()) {
  return build(streets(paths, p), seed, parcels, p);
}
// The same for a street that grows one lot at a time: what already stands
// is not surveyed again.
export function build(network, seed, parcels, p = plate(), standing = []) {
  const houses = standing.slice();
  for (const [
    id,
    side,
    at,
    w,
    d,
    floors,
    style,
    finish = 0,
    front = 1.13,
  ] of parcels) {
    const route = network.roads.get(id);
    if (!route || abs(side) !== 1 || at < 0 || at > route.length)
      throw Error("Fronte fuori strada · " + id + " / " + at);
    const [x, z] = along(route, at);
    const [a, b] = along(route, at - w * 0.46),
      [c, e] = along(route, at + w * 0.46);
    const variant =
      1 + (hashCell(Math.round(x * 100), Math.round(z * 100), seed) % 99);
    const angle = (atan2((e - b) * side, (a - c) * side) * 180) / PI;
    const lot = home({
      id: houses.length + 1,
      angle,
      w,
      d,
      floors,
      style,
      variant,
      finish,
    });
    const { s, c: co } = frame(lot),
      setback = route.width / 2 + front + lot.d / 2;
    const h = home(lot, x - s * setback, z - co * setback);
    const error =
      obstacle(h, houses, null, p) || (encroaches(h, network) ? "strada" : "");
    if (error)
      throw Error("Lotto " + h.id + " · " + id + " / " + at + " · " + error);
    houses.push(h);
  }
  return houses;
}
