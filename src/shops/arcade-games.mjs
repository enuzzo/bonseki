// Five small games that play themselves, for the cabinets of an arcade. Each one
// is a real game: it has rules, it makes mistakes, it loses and starts again.
// A game draws into its own layer of bytes, first row on top, RGBA.
export const WIDE = 112,
  TALL = 96,
  // Steps in a second. A tube of those years was not much faster.
  RATE = 20;
export const METEORS = 0,
  ROAD = 1,
  SLALOM = 2,
  DROPS = 3,
  SPARKS = 4,
  GAMES = 5;
const { abs, floor, max, min, round, sign, sin } = Math;

function chanceOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Letters three dots wide and five tall, a row to a digit.
const glyphs = {
  0: "75557",
  1: "26227",
  2: "71747",
  3: "71717",
  4: "55711",
  5: "74717",
  6: "74757",
  7: "71222",
  8: "75757",
  9: "75717",
  A: "25755",
  C: "74447",
  D: "65556",
  E: "74647",
  G: "74557",
  I: "72227",
  K: "55655",
  M: "57755",
  N: "65555",
  O: "75557",
  P: "75744",
  R: "75655",
  S: "74717",
  T: "72222",
  H: "55755",
  V: "55552",
  X: "55255",
};

function brush(bytes) {
  const dot = (x, y, c) => {
    x = floor(x);
    y = floor(y);
    if (x < 0 || y < 0 || x >= WIDE || y >= TALL) return;
    const k = 4 * (y * WIDE + x);
    bytes[k] = c >> 16;
    bytes[k + 1] = (c >> 8) & 255;
    bytes[k + 2] = c & 255;
    bytes[k + 3] = 255;
  };
  const box = (x, y, w, h, c) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) dot(x + i, y + j, c);
  };
  const ball = (x, y, r, c) => {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++)
        if (i * i + j * j <= r * r + 0.4 * r) dot(x + i, y + j, c);
  };
  const line = (x, y, u, v, c) => {
    const n = max(1, abs(u - x), abs(v - y));
    for (let i = 0; i <= n; i++)
      dot(x + ((u - x) * i) / n, y + ((v - y) * i) / n, c);
  };
  // A picture of characters, each the key of a colour.
  const stamp = (x, y, rows, ink) =>
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        if (ink[row[i]] !== undefined) dot(x + i, y + j, ink[row[i]]);
    });
  const text = (x, y, word, c) => {
    for (const letter of String(word)) {
      const rows = glyphs[letter];
      if (rows)
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 3; i++)
            if (rows[j] & (4 >> i)) dot(x + i, y + j, c);
      x += 4;
    }
  };
  return { dot, box, ball, line, stamp, text };
}
const score = (n) => String(n % 100000).padStart(5, "0");

// Through a field of meteors, with a rival ahead or behind.
function meteors(random) {
  const sky = Array.from({ length: 46 }, () => [
    random() * WIDE,
    random() * TALL,
    1 + floor(random() * 3),
  ]);
  const ship = ["..w..", "..w..", ".wcw.", ".wcw.", "wwwww", "w.r.w"];
  let rocks, x, rival, points, hurt, t;
  const begin = () => {
    rocks = [];
    x = WIDE / 2;
    rival = 30;
    points = hurt = t = 0;
  };
  begin();
  return {
    step() {
      t++;
      for (const s of sky)
        if ((s[1] += s[2] * 1.5) >= TALL) {
          s[1] = 0;
          s[0] = random() * WIDE;
        }
      if (t % 6 === 0)
        rocks.push({
          x: 6 + random() * (WIDE - 12),
          y: -8,
          r: 2 + floor(random() * 5),
          v: 2.2 + random() * 1.8,
          u: random() - 0.5,
        });
      for (const k of rocks) {
        k.y += k.v;
        k.x += k.u;
      }
      rocks = rocks.filter((k) => k.y < TALL + 8);
      rival += sin(t * 0.07) * 1.1;
      if (hurt) {
        if (++hurt > 34) begin();
        return;
      }
      points += 7;
      // It looks for the emptiest lane, a little late, as people do.
      const danger = (at) =>
        rocks.reduce(
          (sum, k) => {
            const ahead = 78 - k.y;
            if (ahead < -6 || ahead > 46) return sum;
            const gap = abs(k.x + (k.u * ahead) / k.v - at) - k.r - 4;
            return sum + (gap < 0 ? 60 : gap < 6 ? 8 : 0) / (8 + abs(ahead));
          },
          abs(at - WIDE / 2) * 0.004,
        );
      let best = x,
        least = danger(x) - 0.12;
      for (let at = 8; at <= WIDE - 8; at += 4) {
        const d = danger(at) + abs(at - x) * 0.006;
        if (d < least) {
          least = d;
          best = at;
        }
      }
      x += max(-2.4, min(2.4, best - x));
      if (
        rocks.some((k) => abs(k.x - x) < k.r + 1.5 && abs(k.y - 80) < k.r + 2)
      )
        hurt = 1;
    },
    paint(p) {
      p.box(0, 0, WIDE, TALL, 0x07051d);
      for (const [a, b, v] of sky)
        p.box(a, b, 1, v, [0x3b3a78, 0x6d78c8, 0xd6e6ff][v - 1]);
      for (const k of rocks) {
        p.ball(k.x, k.y, k.r, 0x7a4a3c);
        p.ball(k.x - 1, k.y - 1, max(1, k.r - 2), 0xc98a5c);
        p.line(k.x, k.y - k.r - 2, k.x - k.u * 3, k.y - k.r - 7, 0xff7a2c);
      }
      p.stamp(rival + 24, 62 + 9 * sin(t * 0.05), ship, {
        w: 0x5be08a,
        c: 0x0c3f2a,
        r: 0xffd24a,
      });
      if (!hurt) {
        p.stamp(x - 2, 77, ship, { w: 0xf4f4ff, c: 0x28b8ff, r: 0xff5a2c });
        p.box(x - 1, 83, 3, 2 + (t % 3) * 2, t % 2 ? 0xffc83c : 0xff5a2c);
      } else if (hurt < 18) {
        p.ball(
          x,
          80,
          1 + floor(hurt * 0.7),
          hurt % 4 < 2 ? 0xfff0a0 : 0xff6a20,
        );
      }
      p.box(0, 0, WIDE, 8, 0x1b0f4a);
      p.text(3, 2, score(points), 0xffe05a);
      p.text(WIDE - 23, 2, "SPEED", 0x52e0ff);
      if (hurt > 18 && hurt % 6 < 4) p.text(38, 44, "GAME", 0xffffff);
      if (hurt > 18 && hurt % 6 < 4) p.text(58, 44, "OVER", 0xffffff);
    },
  };
}

// A road by night towards a setting sun.
function road(random) {
  const horizon = 42;
  let way = 0,
    bend = 0,
    aim = 0,
    x = 0,
    shift = 0,
    points = 0,
    t = 0;
  const hues = [0xffc62c, 0x38d0ff, 0xff5a7a, 0x7cf07c];
  let cars = [1, 2.1, 3.3].map((z, i) => ({
    z: 20 * z,
    lane: (i % 3) - 1,
    hue: hues[i],
  }));
  const hills = Array.from({ length: WIDE * 2 }, (_, i) =>
    round(5 + 3 * sin(i * 0.11) + 2.4 * sin(i * 0.29 + 1)),
  );
  const row = (z) => horizon + 54 / (0.06 * z + 1);
  const middle = (y) => {
    const d = (TALL - y) / (TALL - horizon);
    return WIDE / 2 + bend * d * d * 46 - x * 30 * (1 - d);
  };
  return {
    step() {
      t++;
      way += 1.9;
      points += 11;
      if (t % 70 === 0) aim = [-1, -0.5, 0, 0.5, 1][floor(random() * 5)];
      bend += (aim - bend) * 0.05;
      shift += bend * 1.1;
      for (const c of cars) {
        c.z -= 1.15;
        if (c.z < 0) {
          points += 500;
          c.z = 62 + random() * 24;
          c.lane = floor(random() * 3) - 1;
          c.hue = hues[floor(random() * hues.length)];
        }
      }
      const near = cars.filter((c) => c.z < 30).sort((a, b) => a.z - b.z)[0];
      const want = near
        ? near.lane > 0
          ? -0.7
          : near.lane < 0
            ? 0.7
            : 0.9
        : 0;
      x += max(-0.09, min(0.09, want - x));
    },
    paint(p) {
      for (let y = 0; y < horizon; y++) {
        const k = y / horizon;
        p.box(
          0,
          y,
          WIDE,
          1,
          (round(36 + 210 * k * k) << 16) |
            (round(10 + 60 * k * k) << 8) |
            round(74 + 60 * k),
        );
      }
      const sun = (((WIDE / 2 - shift * 0.12) % 150) + 150) % 150;
      for (let j = -13; j <= 13; j++)
        if (j < 2 || (j + 20) % 4 > 1)
          p.box(
            sun - Math.sqrt(169 - j * j),
            30 + j,
            2 * Math.sqrt(169 - j * j),
            1,
            j < -3 ? 0xffe25a : 0xff8a3c,
          );
      for (let i = 0; i < WIDE; i++) {
        const k =
          (((i + round(shift * 0.5)) % hills.length) + hills.length) %
          hills.length;
        p.box(i, horizon - hills[k], 1, hills[k], 0x2a0f4c);
        if (k % 7 === 2) p.dot(i, horizon - 2, 0xffd24a);
      }
      for (let y = horizon; y < TALL; y++) {
        const z = (54 / (y - horizon + 0.8) - 1) / 0.06,
          half = 3 + ((y - horizon) / (TALL - horizon)) * 48,
          c = middle(y),
          band = floor((z + way) / 6) % 2;
        p.box(0, y, WIDE, 1, band ? 0x0d4a4a : 0x0a3a42);
        p.box(c - half, y, 2 * half, 1, band ? 0x3a3552 : 0x332e4a);
        const curb = max(1, half * 0.07);
        p.box(c - half, y, curb, 1, band ? 0xff4a6a : 0xfff0f0);
        p.box(c + half - curb, y, curb, 1, band ? 0xff4a6a : 0xfff0f0);
        if (band)
          for (const s of [-1, 1])
            p.box(c + s * half * 0.33, y, max(1, half * 0.03), 1, 0xffe9a0);
      }
      const car = (cx, y, w, hue, mine) => {
        const h = max(2, w * 0.55);
        p.box(cx - w / 2, y - h * 0.55, w, h * 0.55, hue);
        p.box(
          cx - w * 0.34,
          y - h,
          w * 0.68,
          h * 0.5,
          mine ? 0xb8ecff : 0x20203a,
        );
        p.box(
          cx - w / 2,
          y - h * 0.4,
          max(1, w * 0.18),
          max(1, h * 0.2),
          0xff2a2a,
        );
        p.box(
          cx + w / 2 - max(1, w * 0.18),
          y - h * 0.4,
          max(1, w * 0.18),
          max(1, h * 0.2),
          0xff2a2a,
        );
        p.box(cx - w / 2, y - 1, max(1, w * 0.22), 1, 0x08060f);
        p.box(
          cx + w / 2 - max(1, w * 0.22),
          y - 1,
          max(1, w * 0.22),
          1,
          0x08060f,
        );
      };
      for (const c of [...cars].sort((a, b) => b.z - a.z)) {
        const y = row(c.z),
          half = 3 + ((y - horizon) / (TALL - horizon)) * 48;
        if (y < TALL + 6)
          car(middle(y) + c.lane * half * 0.62, y, half * 0.44, c.hue);
      }
      car(WIDE / 2 + bend * 2, TALL - 4 + (t % 2) * 0.6, 21, 0xff3d5e, true);
      p.text(3, 3, score(points), 0xffffff);
      p.text(WIDE - 15, 3, 180 + floor(40 * (1 - abs(bend))), 0x6af0ff);
    },
  };
}

// Down a snowy slope between the gates.
function slalom(random) {
  let trees, gates, x, track, points, t, missed;
  const begin = () => {
    trees = Array.from({ length: 12 }, () => ({
      x: random() * WIDE,
      y: random() * TALL,
    }));
    gates = [0, 1, 2].map((i) => ({
      x: 30 + random() * 50,
      y: 50 + i * 38,
      red: i % 2,
    }));
    x = WIDE / 2;
    track = [];
    points = t = missed = 0;
  };
  begin();
  let lean = 0;
  return {
    step() {
      t++;
      const v = 2.3;
      const next = gates.filter((g) => g.y > 30).sort((a, b) => a.y - b.y)[0];
      const want = max(-2.1, min(2.1, (next.x - x) * 0.13));
      lean += (want - lean) * 0.3;
      x += lean;
      track.push([x, 31]);
      for (const q of track) q[1] -= v;
      if (track.length > 16) track.shift();
      for (const k of trees)
        if ((k.y -= v) < -10) {
          k.y = TALL + random() * 20;
          k.x = random() < 0.5 ? random() * 24 : WIDE - random() * 24;
        }
      for (const g of gates) {
        const before = g.y;
        g.y -= v;
        if (before > 30 && g.y <= 30)
          abs(g.x - x) < 8 ? (points += 100) : missed++;
        if (g.y < -8) {
          g.y += 114;
          g.x = 26 + random() * 60;
          g.red ^= 1;
        }
      }
      if (t > 1100) begin();
    },
    paint(p) {
      p.box(0, 0, WIDE, TALL, 0xdcecfb);
      for (let y = 0; y < TALL; y += 6)
        p.box(
          ((y * 37 + t) % 97) | 0,
          (y + 200 * 6 - floor(t * 2.3)) % TALL,
          9,
          1,
          0xbcd4ee,
        );
      for (const [a, b] of track) {
        p.box(a - 2, b, 1, 3, 0x8fb0d8);
        p.box(a + 1, b, 1, 3, 0x8fb0d8);
      }
      for (const g of gates)
        for (const s of [-9, 8]) {
          p.box(g.x + s, g.y - 8, 1, 9, 0x30304a);
          p.box(g.x + s + 1, g.y - 8, 4, 4, g.red ? 0xf0283c : 0x2858f0);
        }
      for (const k of [...trees].sort((a, b) => a.y - b.y)) {
        for (let j = 0; j < 9; j++)
          p.box(
            k.x - j * 0.5,
            k.y - 9 + j,
            1 + j,
            1,
            j % 3 ? 0x1c7a4e : 0x0f5a3c,
          );
        p.box(k.x, k.y, 1, 2, 0x6a3c1e);
      }
      const d = sign(round(lean));
      p.box(x - 1, 23, 3, 3, 0xffc890);
      p.box(x - 1, 22, 3, 1, 0xf0283c);
      p.box(x - 2 + d, 26, 5, 4, 0xf07818);
      p.box(x - 2, 30, 2, 2, 0x282848);
      p.box(x + 1, 30, 2, 2, 0x282848);
      p.line(x - 3 - d * 2, 29, x - 2 + d * 2, 35, 0xd01848);
      p.line(x + 1 - d * 2, 29, x + 2 + d * 2, 35, 0xd01848);
      p.box(0, 0, WIDE, 8, 0x1e3c8c);
      p.text(3, 2, score(points), 0xffffff);
      p.text(WIDE - 19, 2, "TIME", 0xffe05a);
    },
  };
}

// Coloured drops fall in pairs; four that touch burst, and what was above falls.
function drops(random) {
  const C = 6,
    R = 12,
    S = 7,
    X = 10,
    Y = 8,
    hues = [0, 0xff4664, 0x38c8ff, 0xffd03c, 0x62e070];
  let grid, pair, next, points, chain, burst, over;
  const colour = () => 1 + floor(random() * 4);
  const begin = () => {
    grid = new Uint8Array(C * R);
    next = [colour(), colour()];
    pair = null;
    points = chain = over = 0;
    burst = null;
  };
  begin();
  const floorOf = (g, c) => {
    let r = R - 1;
    while (r >= 0 && g[r * C + c]) r--;
    return r;
  };
  function groups(g) {
    const seen = new Uint8Array(C * R),
      found = [];
    for (let i = 0; i < C * R; i++) {
      if (!g[i] || seen[i]) continue;
      const all = [i];
      seen[i] = 1;
      for (const k of all) {
        const c = k % C;
        for (const [to, ok] of [
          [k - 1, c > 0],
          [k + 1, c < C - 1],
          [k - C, k >= C],
          [k + C, k < C * (R - 1)],
        ])
          if (ok && !seen[to] && g[to] === g[i]) {
            seen[to] = 1;
            all.push(to);
          }
      }
      found.push(all);
    }
    return found;
  }
  // Where the pair does most good, give or take a whim.
  function plan([a, b]) {
    let best = null;
    for (let turn = 0; turn < 4; turn++)
      for (let c = 0; c < C; c++) {
        const d = turn === 1 ? c + 1 : turn === 3 ? c - 1 : c;
        if (d < 0 || d >= C) continue;
        const g = grid.slice();
        const first = turn === 2 ? [d, b] : [c, a],
          second = turn === 2 ? [c, a] : [d, b];
        let high = R;
        let fits = true;
        for (const [col, hue] of [first, second]) {
          const r = floorOf(g, col);
          if (r < 1) fits = false;
          else {
            g[r * C + col] = hue;
            high = min(high, r);
          }
        }
        if (!fits) continue;
        const worth =
          groups(g).reduce((n, q) => n + min(q.length, 5) ** 2, 0) +
          high * 0.9 -
          (c === 2 && high < 4 ? 8 : 0) +
          random() * 5;
        if (!best || worth > best.worth) best = { worth, c, turn };
      }
    return best;
  }
  function settle() {
    let moved = false;
    for (let r = R - 2; r >= 0; r--)
      for (let c = 0; c < C; c++) {
        const k = r * C + c;
        if (grid[k] && !grid[k + C]) {
          grid[k + C] = grid[k];
          grid[k] = 0;
          moved = true;
        }
      }
    return moved;
  }
  const other = (p) => [
    p.c + (p.turn === 1 ? 1 : p.turn === 3 ? -1 : 0),
    p.r + (p.turn === 0 ? -1 : p.turn === 2 ? 1 : 0),
  ];
  const free = (c, r) =>
    c >= 0 && c < C && r < R && (r < 0 || !grid[r * C + c]);
  return {
    step() {
      if (over) {
        if (++over > 50) begin();
        return;
      }
      if (burst) {
        if (--burst.left) return;
        for (const k of burst.cells) grid[k] = 0;
        burst = null;
        return;
      }
      if (pair) {
        const p = pair;
        p.age++;
        if (p.goal && p.age % 3 === 0) {
          const old = { ...p };
          if (p.turn !== p.goal.turn) p.turn = (p.turn + 1) % 4;
          else p.c += sign(p.goal.c - p.c);
          const [c, r] = other(p);
          if (!free(p.c, p.r) || !free(c, r)) Object.assign(p, old);
        }
        const there = !p.goal || (p.turn === p.goal.turn && p.c === p.goal.c);
        if (there || p.age % 6 === 0) {
          const [c, r] = other(p);
          if (free(p.c, p.r + 1) && free(c, r + 1)) p.r++;
          else {
            if (p.r >= 0) grid[p.r * C + p.c] = p.a;
            if (r >= 0) grid[r * C + c] = p.b;
            pair = null;
            chain = 0;
          }
        }
        return;
      }
      if (settle()) return;
      const cells = groups(grid)
        .filter((q) => q.length > 3)
        .flat();
      if (cells.length) {
        chain++;
        points += cells.length * 10 * chain;
        burst = { cells, left: 9 };
        return;
      }
      if (grid[2] || grid[C + 2]) {
        over = 1;
        return;
      }
      pair = { a: next[0], b: next[1], c: 2, r: 0, turn: 0, age: 0 };
      pair.goal = plan(next);
      next = [colour(), colour()];
    },
    paint(p) {
      p.box(0, 0, WIDE, TALL, 0x2a1458);
      for (let j = 0; j < TALL; j += 8)
        for (let i = (j / 8) % 2 ? 4 : 0; i < WIDE; i += 8)
          p.box(i, j, 2, 2, 0x3a1e74);
      p.box(X - 2, Y - 2, C * S + 4, R * S + 4, 0xf0c05a);
      p.box(X, Y, C * S, R * S, 0x0c0822);
      const bead = (x, y, hue) => {
        p.ball(x + 3, y + 3, 3, hues[hue]);
        p.box(x + 1, y + 1, 2, 2, 0xffffff);
        p.dot(x + 4, y + 3, 0x180820);
      };
      for (let k = 0; k < C * R; k++) {
        if (!grid[k]) continue;
        const x = X + (k % C) * S,
          y = Y + floor(k / C) * S;
        if (burst?.cells.includes(k))
          burst.left % 4 < 2
            ? p.ball(x + 3, y + 3, 3, 0xffffff)
            : p.box(x + 2, y + 2, 3, 3, hues[grid[k]]);
        else if (over) p.ball(x + 3, y + 3, 3, 0x6a6a80);
        else bead(x, y, grid[k]);
      }
      if (pair) {
        bead(X + pair.c * S, Y + pair.r * S, pair.a);
        const [c, r] = other(pair);
        if (r >= 0) bead(X + c * S, Y + r * S, pair.b);
      }
      p.box(62, 8, 42, 24, 0x0c0822);
      p.text(75, 11, "NEXT", 0x9a8ae0);
      bead(79, 18, next[1]);
      bead(79, 25, next[0]);
      p.text(73, 42, score(points), 0xffe05a);
      if (chain > 1 && burst) {
        p.text(70, 56, "CHAIN", 0xff6aa0);
        p.text(82, 64, chain, 0xffffff);
      }
      if (over && over % 10 < 7) {
        p.text(73, 56, "GAME", 0xffffff);
        p.text(73, 63, "OVER", 0xffffff);
      }
      // The little one beside the board, who jumps at every burst.
      const hop = burst ? abs(sin(burst.left * 0.7)) * 5 : 0;
      p.ball(83, 84 - hop, 6, 0x38c8ff);
      p.box(80, 82 - hop, 2, 3, 0xffffff);
      p.box(85, 82 - hop, 2, 3, 0xffffff);
      p.dot(81, 83 - hop, 0x101030);
      p.dot(86, 83 - hop, 0x101030);
      p.box(82, 87 - hop, 3, burst ? 2 : 1, 0x8a1030);
    },
  };
}

// Gems in rows of three call down the lightning.
function sparks(random) {
  const N = 8,
    S = 10,
    X = 5,
    Y = 10,
    hues = [0, 0xff3c5a, 0x3ce0ff, 0xffd23c, 0x6cf06c, 0xc86cff],
    lights = [0, 0xffa0b0, 0xc8f8ff, 0xfff4b0, 0xd0ffd0, 0xecc8ff];
  let grid, cursor, move, struck, points, clock;
  const gem = () => 1 + floor(random() * 5);
  function lines(g) {
    const out = new Set();
    for (const [step, side] of [
      [1, N],
      [N, 1],
    ])
      for (let a = 0; a < N; a++)
        for (let b = 0; b < N - 2; b++) {
          const k = a * side + b * step;
          if (g[k] && g[k] === g[k + step] && g[k] === g[k + 2 * step])
            for (let i = 0; i < 3; i++) out.add(k + i * step);
        }
    return [...out];
  }
  function swaps() {
    const good = [];
    for (let k = 0; k < N * N; k++)
      for (const to of [k % N < N - 1 ? k + 1 : -1, k + N]) {
        if (to < 0 || to >= N * N) continue;
        const g = grid.slice();
        [g[k], g[to]] = [g[to], g[k]];
        const n = lines(g).length;
        if (n) good.push([k, to, n]);
      }
    return good;
  }
  const begin = () => {
    do {
      grid = Uint8Array.from({ length: N * N }, gem);
      while (lines(grid).length) for (const k of lines(grid)) grid[k] = gem();
    } while (!swaps().length);
    cursor = [3, 3];
    move = struck = null;
    points = 0;
    clock = 1;
  };
  begin();
  return {
    step() {
      clock -= 0.0011;
      if (struck) {
        if (--struck.left) return;
        for (const k of struck.cells) grid[k] = 0;
        struck = null;
        return;
      }
      if (grid.includes(0)) {
        for (let c = 0; c < N; c++)
          for (let r = N - 1; r >= 0; r--) {
            const k = r * N + c;
            if (grid[k]) continue;
            for (let q = r; q > 0; q--) grid[q * N + c] = grid[(q - 1) * N + c];
            grid[c] = gem();
            break;
          }
        return;
      }
      const cells = lines(grid);
      if (cells.length) {
        points += cells.length * 50;
        clock = min(1, clock + 0.02 * cells.length);
        struck = { cells, left: 10 };
        return;
      }
      if (clock <= 0) return begin();
      if (!move) {
        const good = swaps();
        if (!good.length) return begin();
        const [a, b] = good[floor(random() * good.length)];
        move = { a, b, wait: 8 };
      }
      const c = move.a % N,
        r = floor(move.a / N);
      if (cursor[0] !== c) cursor[0] += sign(c - cursor[0]);
      else if (cursor[1] !== r) cursor[1] += sign(r - cursor[1]);
      else if (!--move.wait) {
        const { a, b } = move;
        [grid[a], grid[b]] = [grid[b], grid[a]];
        move = null;
      }
    },
    paint(p) {
      p.box(0, 0, WIDE, TALL, 0x0a1438);
      p.box(X - 2, Y - 2, N * S + 3, N * S + 3, 0x3c5cc8);
      for (let k = 0; k < N * N; k++) {
        const slide =
          move && move.wait < 5
            ? (5 - move.wait) * 2 * (k === move.a ? 1 : k === move.b ? -1 : 0)
            : 0;
        const flat = move && move.b === move.a + 1;
        const x = X + (k % N) * S,
          y = Y + floor(k / N) * S;
        p.box(x, y, S - 1, S - 1, (k + floor(k / N)) % 2 ? 0x101c4c : 0x0c163e);
        const g = grid[k];
        if (!g) continue;
        const u = x + 4 + (flat ? slide : 0),
          v = y + 4 + (flat ? 0 : slide),
          white = struck?.cells.includes(k) && struck.left % 4 < 2;
        for (let j = -3; j <= 3; j++) {
          const w = g % 2 ? 3 - abs(j) : min(3, 4 - abs(j));
          p.box(u - w, v + j, 2 * w + 1, 1, white ? 0xffffff : hues[g]);
        }
        p.box(u - 1, v - 2, 2, 2, white ? 0xffffff : lights[g]);
      }
      const cx = X + cursor[0] * S - 1,
        cy = Y + cursor[1] * S - 1;
      for (const [x, y, w, h] of [
        [cx, cy, S + 1, 1],
        [cx, cy + S, S + 1, 1],
        [cx, cy, 1, S + 1],
        [cx + S, cy, 1, S + 1],
      ])
        p.box(x, y, w, h, 0xffffff);
      if (struck && struck.left > 2) {
        // From the top of the glass down to the gems, never twice the same way.
        const k = struck.cells[struck.cells.length >> 1];
        let x = X + (k % N) * S + 4,
          y = Y;
        const end = Y + floor(k / N) * S + 4;
        while (y < end) {
          const u = x + round(random() * 8 - 4),
            v = min(end, y + 5);
          p.line(x, y, u, v, 0xffffff);
          p.line(x + 1, y, u + 1, v, 0x6cf0ff);
          x = u;
          y = v;
        }
      }
      p.text(5, 2, score(points), 0xffe05a);
      p.box(92, 10, 14, 80, 0x3c5cc8);
      p.box(93, 11, 12, 78, 0x060c24);
      const h = round(76 * max(0, clock));
      p.box(94, 88 - h, 10, h, clock > 0.3 ? 0x3ce0ff : 0xff3c5a);
    },
  };
}

// All five, in one block of bytes: layer after layer.
export function arcade(seed = 1) {
  const size = WIDE * TALL * 4,
    bytes = new Uint8Array(size * GAMES);
  const games = [meteors, road, slalom, drops, sparks].map((make, i) => ({
    ...make(chanceOf(seed * 7919 + i * 104729)),
    brush: brush(bytes.subarray(i * size, (i + 1) * size)),
  }));
  // Nobody finds five machines all at their first second.
  games.forEach((g, i) => {
    for (let k = 0; k < 160 + 90 * i; k++) g.step();
  });
  const paint = () => games.forEach((g) => g.paint(g.brush));
  paint();
  return {
    bytes,
    step(n = 1) {
      for (let k = 0; k < n; k++) for (const g of games) g.step();
      paint();
    },
  };
}
