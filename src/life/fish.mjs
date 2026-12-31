import { plateOf } from "../render/ground-ray.mjs";
// Positions in metres. The heading follows the snout, not the velocity over
// ground: a trout can look upstream while being carried slightly downstream.
const { cos, sin, atan2, abs, min, max, sqrt, floor, hypot, PI } = Math;
const whole = 2 * PI;
const clamp = (a, b, c) => min(c, max(a, b));
const smooth = (a, b, x) => {
  const u = clamp(0, (x - a) / (b - a), 1);
  return u * u * (3 - 2 * u);
};
const wrap = (a) => atan2(sin(a), cos(a));
export const fishKinds = [
  "Carpe koi",
  "Trote fario",
  "Chirurghi blu",
  "Sgombri",
];
export const speciesFor = (s) =>
  s.fish === 2 && s.type === 3 ? 0 : [2, 2, 3, 1, 1][s.type];
export function fishChoices(type) {
  return [
    "Nessuno",
    fishKinds[speciesFor({ type })],
    ...(type === 3 ? [fishKinds[0]] : []),
  ];
}
export const meanLength = [0.708, 0.369, 0.27, 0.374];
export const fishLimit = 32;
export const tall = [0.204, 0.154, 0.28, 0.144];
const scale = (s) => clamp(0.65, (s.fishSize ?? 100) * 0.01, 1.35);
function random(seed) {
  let x = (seed + 0x9e3779b9) >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}
function velocityAt(flow, x, z, rate, out, p) {
  if (!flow) {
    out[0] = out[1] = 0;
    return;
  }
  const stride = p.nx;
  const u = p.u(x),
    v = p.v(z);
  const i = floor(u),
    j = floor(v),
    k = 4 * (j * stride + i),
    a = u - i,
    b = v - j;
  for (let l = 0; l < 2; l++) {
    const t = k + l,
      h = t + 4 * stride;
    out[l] =
      rate *
      ((flow[t] * (1 - a) + flow[t + 4] * a) * (1 - b) +
        (flow[h] * (1 - a) + flow[h + 4] * a) * b);
  }
}

export function shoal(height, blocked = () => false) {
  // The plate can be laid again between one shoal and the next.
  let p = plateOf(height),
    anchor = null,
    kind = 0,
    pool = [],
    state,
    rocks = null,
    signature = "",
    waterline = 0,
    clock = 0;
  const water = [0, 0],
    find = (x, z, r = 0) => {
      if (p.margin(x, z) < 0.2 + r || blocked(x, z, r)) return 64;
      let floorY = height(x, z);
      if (rocks) {
        const u = p.u(x) + 0.5,
          v = p.v(z) + 0.5;
        const a = floor(u - r * p.density),
          b = floor(u + r * p.density),
          c = floor(v - r * p.density),
          d = floor(v + r * p.density);
        for (let j = c; j <= d; j++)
          for (let i = a; i <= b; i++)
            floorY = max(floorY, rocks[j * p.nx + i]);
      }
      return floorY;
    };
  // Cover the complete swept body including the tail and pectoral fins.
  function floorUnder(x, z, dir, length) {
    const dx = cos(dir) * length,
      dz = sin(dir) * length;
    if (p.margin(x, z) < 0.22 + 0.72 * length) return 64;
    let y = -60;
    const r = 0.2 * length;
    for (const f of [-0.61, -0.3, 0, 0.2, 0.39]) {
      const px = x + dx * f,
        pz = z + dz * f;
      y = max(
        y,
        find(px, pz, r),
        height(px - dz * 0.2, pz + dx * 0.2),
        height(px + dz * 0.2, pz - dx * 0.2),
      );
    }
    return y;
  }
  const surge = (s) =>
    s.type === 4
      ? 0.065
      : [0, 0.064, 0.136, 0.37, 0.635][s.tide ?? 1] *
        [0.63, 0.43, 1, 0.34, 0.2][s.type] *
        clamp(0.5, (s.waveHeight ?? 100) / 100, 1.7);
  function room(f) {
    const margin = tall[kind] * f.length + 0.045;
    f.upper = waterline - margin - min(0.81, surge(state));
    f.skin = margin + 0.032;
  }
  function chooseSite(s) {
    if (s.school && clear(s.school[0], s.school[1], s))
      return s.school.slice(0, 2);
    let best = Infinity,
      centre = null;
    // Prefer an open shallows on the camera side of the centre.
    for (let i = 0; i < 740; i++) {
      const r = 1.16 * sqrt(i),
        x = r * sin(i * 2.39996),
        z = r * cos(i * 2.39996) - 3;
      if (r * 0.68 > best) break;
      if (!clear(x, z, s)) continue;
      let dry = 0;
      for (let j = 0; j < 8; j++) {
        const a = j * PI * 0.25;
        if (find(x + cos(a) * 1.48, z + sin(a) * 1.48, 0.2) > waterline - 0.76)
          dry++;
      }
      let cost =
        r * 0.68 +
        1.53 * dry +
        min(4, abs(waterline - find(x, z) - 1.5)) * 0.66;
      if (cost < best) {
        best = cost;
        centre = [x, z];
      }
    }
    return centre;
  }
  function clear(x, z, s) {
    const k = speciesFor(s),
      r = meanLength[k] * scale(s);
    return (
      Number.isFinite(x + z) &&
      p.margin(x, z) >= 0.5 + 0.76 * r &&
      max(
        find(x, z, 0.58 * r),
        height(x + r * 0.6, z),
        height(x - r * 0.6, z),
        height(x, z + r * 0.6),
        height(x, z - r * 0.6),
      ) <
        s.level - 0.205 - 2 * tall[k] * r - surge(s)
    );
  }
  function place(f, retry = false) {
    if (!anchor) return false;
    const seed = f.id * 1938931 + state.seed * 161 + f.attempt * 299877;
    const rnd = random(seed);
    for (let i = 0; i < 98; i++) {
      const d =
        (0.72 + min(4.6, 0.184 * pool.length) + 0.044 * i) * sqrt(rnd());
      const a = whole * rnd();
      const x = anchor[0] + d * cos(a),
        z = anchor[1] + d * sin(a);
      let dir = whole * rnd();
      if (kind === 3) dir = 0.67 + 0.35 * dir;
      if (kind === 1 && state.type === 4) dir = -(0.22 + 0.35 * rnd()) * PI;
      const bed = floorUnder(x, z, dir, f.length);
      if (bed + f.skin + 0.08 >= f.upper) continue;
      if (
        pool.some(
          (o) =>
            o !== f &&
            (o.x - x) ** 2 + (o.z - z) ** 2 <
              (0.51 * (o.length + f.length) + 0.12) ** 2,
        )
      )
        continue;
      f.x = x;
      f.z = z;
      f.dir = dir;
      f.y = max(bed + f.skin, f.upper - 0.035 - f.sub * 0.43);
      f.floor = bed;
      f.rate = 0;
      f.pitch = 0;
      f.turn = 0;
      f.stationX = x;
      f.stationZ = z;
      f.flowX = f.flowZ = f.vx = f.vz = 0;
      f.fade = retry ? 0 : 1;
      f.invalid = false;
      return true;
    }
    return false;
  }
  function populate(s, fields) {
    p = plateOf(height);
    state = s;
    const next = speciesFor(s),
      id = [s.seed, s.type, next, s.school?.[0], s.school?.[1]].join("/");
    const changed = signature !== id;
    if (changed) {
      signature = id;
      pool = [];
      anchor = null;
      kind = next;
      clock = 0;
    }
    waterline = s.level;
    rocks = fields;
    const want = clamp(
      0,
      s.fish ? Math.round(s.fishCount ?? 12) : 0,
      fishLimit,
    );
    if (!want) {
      pool = [];
      anchor = null;
      return;
    }
    if (changed || !anchor || !clear(anchor[0], anchor[1], s))
      anchor = chooseSite(s);
    if (!anchor) {
      pool = [];
      return;
    }
    for (let i = pool.length - 1; i >= 0; i--) {
      const f = pool[i];
      if (f.id >= want) {
        pool.splice(i, 1);
        continue;
      }
      f.length = f.base * scale(s);
      room(f);
      f.floor = floorUnder(f.x, f.z, f.dir, f.length);
      if (f.floor + f.skin >= f.upper) {
        f.attempt++;
        if (!place(f, true)) {
          pool.splice(i, 1);
          continue;
        }
      }
      f.y = clamp(f.floor + f.skin, f.y, f.upper);
    }
    if (pool.length >= want) return;
    for (let i = 0; i < want; i++) {
      if (pool.some((f) => f.id === i)) continue;
      const rnd = random(84112 + state.seed * 7151 + 10937 * (i + 1));
      const base = meanLength[kind] * (0.76 + 0.49 * rnd());
      const f = {
        id: i,
        base,
        length: base * scale(s),
        phase: rnd() * whole,
        seed: rnd(),
        sub: rnd(),
        stroke: rnd() * 0.66,
        speed: base * (0.21 + 0.4 * rnd()),
        fins: rnd() * whole,
        push: rnd(),
        attempt: 0,
        turn: 0,
        rate: 0,
      };
      room(f);
      if (place(f)) pool.push(f);
    }
    pool.sort((a, b) => a.id - b.id);
  }
  function advance(dt, s, flow = null, boat = null) {
    state = s;
    let n = min(6, Math.ceil(dt * 45));
    if (!n || !pool.length) return;
    for (let i = 0; i < n; i++) move(dt / n, flow, boat);
  }
  function move(h, flow, boat) {
    clock += h;
    const activity = (state.activity ?? 66) * 0.01,
      river = state.type === 4,
      trout = kind === 1,
      schooling = kind === 3 || kind === 2;
    const vitality =
      (0.45 + 0.84 * activity) * (state.season === 4 && !schooling ? 0.48 : 1);
    for (const f of pool) {
      const x = f.x,
        z = f.z,
        l = f.length;
      const dx = cos(f.dir),
        dz = sin(f.dir);
      const phase = f.seed * 121.51;
      const q = clock * (0.82 + 0.31 * f.seed);
      const hvx = anchor[0] - x,
        hvz = anchor[1] - z;
      const radius = schooling ? 5.7 : 4.1;
      const range = hypot(hvx, hvz);
      const weight = smooth(radius * 0.36, radius * 1.25, range);
      let tx = 0.61 * dx + hvx * weight,
        tz = 0.61 * dz + hvz * weight;
      const drift =
        0.54 * sin(phase + q * 0.53) + 0.265 * sin(2.6 * phase + q * 1.36);
      tx -= dz * drift;
      tz += dx * drift;
      if (schooling) {
        tx += 0.62 * cos(0.327 * clock + 9.3) + 0.36 * cos(clock * 0.68);
        tz += 0.62 * sin(0.327 * clock + 9.3) + 0.36 * sin(clock * 0.68);
      }
      let ax = 0,
        az = 0,
        cohereX = 0,
        cohereZ = 0,
        weights = 0;
      for (const g of pool) {
        if (f === g) continue;
        const u = x - g.x,
          v = z - g.z,
          d2 = u * u + v * v;
        if (d2 > 8) continue;
        const d = sqrt(max(d2, 1e-8)),
          w = max(0, 1 - d * 0.37);
        const m = 0.5 * (l + g.length),
          avoid = 1 - smooth(0.53 * m, 1.12 * m + 0.34, d);
        const pressure =
          (2.65 * avoid + 0.8 * max(0, m - d)) *
          (1 - smooth(m * 0.25, m * 0.68, abs(f.y - g.y)));
        tx += (u * pressure) / d;
        tz += (v * pressure) / d;
        if (schooling) {
          ax += w * cos(g.dir);
          az += w * sin(g.dir);
          cohereX -= u * w;
          cohereZ -= v * w;
          weights += w;
        }
      }
      if (schooling && weights > 0) {
        tx += (ax * 1.24 + 0.38 * cohereX) / weights;
        tz += (az * 1.24 + 0.38 * cohereZ) / weights;
      }
      let alarm = 0;
      if (boat) {
        const u = x - boat.x,
          v = z - boat.y;
        const along = clamp(-3, u * boat.z + v * boat.w, 3);
        const sx = u - along * boat.z,
          sz = v - along * boat.w;
        const dist = hypot(sx, sz);
        alarm = 1 - smooth(0.92, 3.8, dist);
        tx += sx * alarm * 2.84;
        tz += sz * alarm * 2.84;
      }
      let hazard = 0;
      const limit = f.upper - f.skin;
      const stride = max(0.74, l * 1.42) + min(0.63, f.speed * 0.5);
      for (let k = -2; k <= 2; k++) {
        const a = f.dir + 0.67 * k,
          u = cos(a),
          v = sin(a);
        const px = x + u * stride,
          pz = z + v * stride;
        const danger = smooth(
          limit - 0.39,
          limit + 0.02,
          max(
            find(px, pz, l * 0.26),
            find((x + px) * 0.5, (z + pz) * 0.5, l * 0.18),
          ),
        );
        if (!danger) continue;
        const action = k === 0 ? 2.45 : 1.75;
        tx -= action * danger * u;
        tz -= action * danger * v;
        hazard = max(hazard, danger * (k === 0 ? 1 : 0.55));
      }
      velocityAt(flow, x, z, river ? state.current : 0, water, p);
      const speed = hypot(water[0], water[1]);
      // Trout seek low-velocity pockets and face the local stream. Use a
      // water-relative target, so their small station corrections are visible.
      let streamSpeed = 0;
      if (river) {
        const sw = 0.51 + 0.07 * sin(phase + clock * 0.45);
        const strength =
          (1 - 0.86 * hazard) * (1 - 0.66 * alarm) * smooth(0.08, 0.38, speed);
        const length = max(0.03, hypot(tx, tz));
        const targetX = clamp(
          -0.26,
          0.33 * (f.stationX - x) + 0.105 * sin(0.5 * q + phase),
          0.26,
        );
        const targetZ = clamp(
          -0.26,
          0.33 * (f.stationZ - z) + 0.105 * cos(0.4 * q + phase),
          0.26,
        );
        const slow = min(1, (1.6 * l + 0.19) / max(0.001, speed * sw));
        const currentX = water[0] * sw * slow,
          currentZ = water[1] * sw * slow;
        f.flowX = currentX;
        f.flowZ = currentZ;
        tx =
          (tx / length) * (1 - strength) + strength * (targetX - currentX) * 3;
        tz =
          (tz / length) * (1 - strength) + strength * (targetZ - currentZ) * 3;
        streamSpeed = hypot(currentX - targetX, currentZ - targetZ) * strength;
      }
      const change = wrap(atan2(tz, tx) - f.dir);
      const maxRate =
        (trout ? 2.77 : 2.08) * (0.82 + 0.21 * vitality + 0.32 * alarm);
      f.rate +=
        (clamp(-maxRate, change * 1.89, maxRate) - f.rate) *
        (1 - Math.exp(-7 * h));
      const dir = wrap(f.dir + h * f.rate);
      // A short effort followed by gliding. Do not externally translate
      // a fish with a frozen tail, including when holding station.
      const hz =
        (1.03 + 0.74 * vitality + 0.45 * alarm + 0.31 * f.sub) *
        (schooling ? 1.18 : 1);
      if ((f.stroke -= h) <= 0) {
        const beat = sin(phase + q * 1.82) > 0.15 ? 1 : 0.5;
        f.stroke =
          beat / hz +
          0.41 +
          (0.66 + 0.26 * cos(q + 0.6 * phase)) * (1.55 - vitality);
        f.push = beat / hz;
      }
      const burst = (f.push -= h) > 0 ? 1 : 0;
      const effort = min(
        1,
        0.08 +
          0.9 * burst +
          0.62 * alarm +
          abs(f.rate) * 0.25 +
          streamSpeed * 0.96 +
          (schooling ? 0.34 : 0),
      );
      f.bend =
        (f.bend ?? effort) +
        (effort - (f.bend ?? effort)) * (1 - Math.exp(-h * 9));
      f.phase = (f.phase + whole * hz * h * (0.48 + 0.55 * f.bend)) % whole;
      f.fins = (f.fins + whole * (1.34 + 0.42 * effort) * h) % whole;
      const targetSpeed =
        l *
        ((schooling ? 0.78 : 0.22) +
          0.09 * f.sub +
          0.67 * burst +
          alarm * 1.41) *
        vitality;
      let cruise =
        streamSpeed > 0 ? streamSpeed + targetSpeed * 0.09 : targetSpeed;
      cruise *= 1 - 0.62 * hazard;
      f.speed += (cruise - f.speed) * (1 - Math.exp(-h * (burst ? 4.6 : 1.47)));
      let vx = cos(dir) * f.speed + f.flowX,
        vz = sin(dir) * f.speed + f.flowZ;
      if (river && hazard > 0) {
        vx -= f.flowX * hazard;
        vz -= f.flowZ * hazard;
      }
      let nx = x + vx * h,
        nz = z + vz * h;
      // Keep different fish in separate volumes while still allowing them
      // to cross at different depths.
      for (const g of pool) {
        if (g === f) continue;
        const d = (l + g.length) * 0.265;
        if (abs(g.x - nx) > d || abs(g.z - nz) > d || abs(g.y - f.y) > 0.86 * d)
          continue;
        const u = nx - g.x,
          v = nz - g.z,
          n = hypot(u, v) || 0.00001;
        const radius = sqrt(max(0, d * d - 1.36 * (g.y - f.y) ** 2));
        if (n < radius) {
          const dv = min(radius - n, 1.04 * h);
          nx += (u * dv) / n;
          nz += (v * dv) / n;
        }
      }
      let floorY = floorUnder(nx, nz, dir, l);
      if (floorY + f.skin > f.upper) {
        nx = x;
        nz = z;
        floorY = floorUnder(x, z, dir, l);
        if (floorY + f.skin > f.upper) {
          f.rate = -Math.sign(f.rate || 1) * 1.5;
          floorY = f.floor;
        } else f.dir = dir;
        f.speed *= 0.68;
      } else f.dir = dir;
      f.vx = (nx - x) / h;
      f.vz = (nz - z) / h;
      f.x = nx;
      f.z = nz;
      f.floor = floorY;
      const sink =
        (state.season === 4 ? 0.36 : 0) +
        0.16 * f.sub +
        0.1 +
        0.17 * sin(0.43 * q + phase) +
        0.055 * cos(q + phase * 2) +
        (schooling ? 0.13 : 0) +
        0.56 * alarm;
      const y = max(floorY + f.skin, f.upper - max(0.017, sink));
      const lastY = f.y;
      f.y = clamp(
        floorY + f.skin,
        f.y + (y - f.y) * (1 - Math.exp(-h * 1.35)),
        f.upper,
      );
      f.pitch +=
        (clamp(-0.28, (f.y - lastY) / (h * max(0.42, f.speed)), 0.29) -
          f.pitch) *
        (1 - Math.exp(-h * 3.4));
      f.turn +=
        (clamp(-1, f.rate * 0.48, 1) - f.turn) * (1 - Math.exp(-h * 5.2));
      f.fade = min(1, f.fade + 2 * h);
    }
  }
  return {
    populate,
    advance,
    clear,
    floorUnder,
    get fish() {
      return pool;
    },
    get kind() {
      return kind;
    },
    get anchor() {
      return anchor;
    },
  };
}
