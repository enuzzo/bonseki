// What a cave does to sound. Whoever stands in it hears the world through its mouth:
// a source outside comes from the nearest point of the opening, by a longer way and
// duller; one inside fills the whole room, as loud at the back as in the middle.
// Pure numbers: the desk makes the room itself from `answer`.
import { cavesOf, inCave } from "../land/cave.mjs";
import { fade } from "./ears.mjs";
const { PI, abs, acos, hypot, max, min, exp } = Math;
const ramp = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// In which cave a point is, under its vault and not in the trees over it.
export function within(s, p) {
  const at = inCave(s, p.x, p.z);
  return at && p.y < s.level + at.vault + 0.6 ? at : null;
}

// Seconds the cave takes to fall silent (Sabine): wet rock and water give nearly
// everything back, what reaches the mouth never returns.
export function decay({ width: w, depth: d, height: h }) {
  const volume = 0.7 * w * d * h,
    walls = 2 * w * d + 2 * d * h + w * h;
  return min(4, (0.161 * volume) / (0.03 * walls + 0.79 * w * h));
}

// The answer of the cave to a clap, one list of samples for each ear: a few separate
// returns from the near walls, then a tail that loses its treble first.
export function answer(cave, rate, random) {
  const long = decay(cave),
    n = Math.ceil(rate * long * 0.85);
  return [0, 1].map((side) => {
    const out = new Float32Array(n);
    let low = 0,
      lower = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        // Half of the treble is gone after a fifth of the time.
        k = 0.05 + 0.5 * exp((-5 * t) / long);
      low += k * (2 * random() - 1 - low);
      lower += k * (low - lower);
      out[i] =
        lower *
        exp((-6.9 * t) / long) *
        ramp(0.012, 0.055, t) *
        (1 - ramp(0.75, 0.85, t / long));
    }
    for (let j = 0; j < 6; j++) {
      const way = (cave.width * (0.45 + 0.34 * j)) / 343,
        at = Math.round(rate * way * (0.93 + 0.14 * random()) + side * 7);
      for (let i = 0; i < 24 && at + i < n; i++)
        out[at + i] += 0.5 * 0.72 ** j * (2 * random() - 1) * (1 - i / 24);
    }
    let power = 0;
    for (const v of out) power += v * v;
    return out.map((v) => v / Math.sqrt(power));
  });
}

// Where the vault drips: points on the floor or the water under it.
export function drips(s, height, count = 7) {
  return (cavesOf(s) ?? []).flatMap((c) =>
    Array.from({ length: count }, (_, i) => {
      const a = c.depth * (0.14 + (0.72 * (i + 0.5)) / count),
        b = c.half(a) * (((i * 0.618) % 1) * 1.5 - 0.75),
        [x, z] = c.world(a, b);
      return { x, y: max(s.level, height(x, z)), z };
    }),
  );
}

// The way sound takes to these ears. `null` where there is no cave, so that the
// other places never pass through here.
export function passage(s, ear) {
  const caves = cavesOf(s);
  if (!caves) return null;
  const here = within(s, ear);
  // The cave one hears: the one that holds the ears, or else the nearest.
  const cave =
    here?.cave ??
    caves.reduce((a, c) =>
      hypot(c.x0 - ear.x, c.z0 - ear.z) < hypot(a.x0 - ear.x, a.z0 - ear.z)
        ? c
        : a,
    );
  const sill = s.level + 0.3;
  // Metres of the ears past the mouth, and beside or over its opening.
  const [in0, off] = cave.local(ear.x, ear.z),
    aside = max(0, abs(off) - cave.half(0), ear.y - s.level - cave.height);
  // The point of the mouth nearest to the straight line between two others.
  function gate(from, to) {
    const [a, b] = cave.local(from.x, from.z),
      [u, v] = cave.local(to.x, to.z),
      // The shortest way through the plane of the mouth, whichever side they are on.
      t = abs(a) / (abs(a) + abs(u) || 1),
      side = 0.9 * cave.half(0),
      across = max(-side, min(side, b + (v - b) * t)),
      top = s.level + 0.85 * max(1, cave.vault(0, across)),
      y = max(sill, min(top, from.y + (to.y - from.y) * t)),
      [x, z] = cave.world(0, across);
    return { x, y, z };
  }
  const span = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  function route(p, how) {
    const there = within(s, p);
    if (there?.cave === here?.cave) {
      if (here) return { ...p, hall: 1 };
      // Out of doors on both sides: the cave only answers what sounds before it.
      const d = span(
        p,
        gate(p, { x: cave.world(3, 0)[0], y: p.y, z: cave.world(3, 0)[1] }),
      );
      return d > 14 ? p : { ...p, hall: 0.6 * fade(d, how.near, how.roll) };
    }
    // From the one cave to the other there is no way worth hearing.
    if (there && there.cave !== cave) return { ...p, clear: 0 };
    const g = gate(ear, p),
      near = span(ear, g) || 1e-3,
      rest = span(g, p),
      straight = span(ear, p) || 1e-3,
      // How sharply the sound has to turn at the edge of the rock.
      turn = acos(
        max(
          -1,
          min(
            1,
            (near * near + rest * rest - straight * straight) /
              (2 * near * rest || 1),
          ),
        ),
      ),
      bend = PI - turn,
      deep = (here ?? there).a,
      stretch = (near + rest) / near;
    // The ears turn towards the opening and hear the length of the way. On the sill
    // itself the rock hides nothing yet: three metres decide.
    const k = ramp(0, 3, hypot(in0, aside)),
      to = (v) => p[v] + (ear[v] + (g[v] - ear[v]) * stretch - p[v]) * k;
    return {
      ...p,
      x: to("x"),
      y: to("y"),
      z: to("z"),
      clear:
        1 -
        k *
          (1 - (1 - 0.85 * ramp(0, 1.7, bend)) * (1 - 0.55 * ramp(0, 9, deep))),
      hall: here ? 0.6 * fade(rest, how.near, how.roll) : 1,
    };
  }
  const [x, z] = cave.world(0, 0);
  return {
    route,
    cave,
    // 1 well under the vault, 0 a step before the mouth.
    inside:
      here || (in0 > -1.5 && in0 < 3 && aside === 0) ? ramp(-1.5, 3, in0) : 0,
    // What leaves the cave leaves it from here.
    mouth: {
      x,
      y: s.level + 0.4 * cave.height,
      z,
      near: 3,
      roll: 0.9,
      wide: 4,
    },
  };
}
