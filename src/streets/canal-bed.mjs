// The planted strip between the railing of a canal and the kerb of its lane.
// Along the Meguro the cherries do not come out of the paving: they stand in a
// bed of clipped satsuki, with dark things that like shade behind it.
import { hashCell } from "../land/landform.mjs";

const { floor, max, min, round } = Math;
const BAY = 1;
// Metres from the face of the wall: the coping ends at 0.4, the kerb begins at
// 1.76.
const rows = { shade: 0.72, hedge: 1.31, border: 1.71, soil: [0.8, 1.32] };
// The hedges sit in the earth up to where their twigs close.
const HEDGE = -0.03;
const END = 0.7;

// run: stations of the wall with nothing in the way; at(p, w) a point w metres
// into the street, on the ground; turn(p) looks away from the water.
export function plantBed(g, run, { side, at, turn, seed, foot }) {
  const length = run.at(-1).at - run[0].at;
  if (length < 3 * END + BAY) return;
  const station = (d) => {
      const u = max(0, min(length, d)) + run[0].at,
        step = run[1].at - run[0].at,
        i = min(run.length - 2, floor((u - run[0].at) / step)),
        t = (u - run[i].at) / step,
        [a, b] = [run[i], run[i + 1]];
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        dx: a.dx,
        dz: a.dz,
      };
    },
    // Counted along the whole quay, or every bed would begin alike.
    first = round(run[0].at),
    chance = (i, q) => (hashCell(first + i, q + 7 * side, seed) % 1000) / 1000,
    lay = (name, from, to, w, y, flip = false) => {
      const ends = [at(station(from), w, y), at(station(to), w, y)];
      g.bay(name, ...(side > 0 === !flip ? ends.reverse() : ends), BAY);
    };
  const inner = length - 2 * END,
    n = max(1, round(inner / BAY)),
    cut = (i) => END + (inner * i) / n;
  for (let i = -1; i <= n; i++)
    for (const [k, w] of rows.soil.entries())
      lay(
        "soil",
        cut(i) + 0.3 * (i < 0),
        cut(i + 1) - 0.3 * (i === n),
        w,
        0.045,
        k === 1,
      );
  let last = "";
  for (let i = 0; i < n; i++) {
    const a = cut(i),
      b = cut(i + 1),
      dice = chance(i, 1),
      name = dice < 0.2 ? "hedge_c" : dice < 0.52 ? "hedge_b" : "hedge_a";
    // Two thin ones never stand side by side.
    last = name === last && name !== "hedge_a" ? "hedge_a" : name;
    lay(last, a, b, rows.hedge, HEDGE);
    const mid = station((a + b) / 2),
      [x, , z] = at(mid, rows.hedge, 0);
    foot?.(x, z, 0.62, 0.62, 0.36);
    // Edgings go by stretches of some metres, as the ward has had the money.
    const edging = hashCell(floor((first + i) / 9), 3 * side, seed) % 5;
    if (edging < 2) lay("bamboo_hoops", a, b, rows.border, 0.03);
    else if (edging < 4) lay("tamaryu", a, b, rows.border - 0.03, 0.045);
    // Behind, in the shade, one kind keeps to itself for a while.
    const kind = ["aspidistra", "tamaryu", "fatsia", "aspidistra", "nandina"][
      hashCell(floor((first + i) / 4), 5 * side, seed) % 5
    ];
    if (chance(i, 2) < (kind === "tamaryu" ? 0.95 : 0.62)) {
      const p = station(a + (b - a) * (0.25 + 0.5 * chance(i, 3)));
      g.object(
        kind,
        ...at(
          p,
          rows.shade + (kind === "tamaryu" ? -0.08 : 0.06 * chance(i, 4)),
          0.045,
        ),
        turn(p) + (kind === "tamaryu" ? 0 : 6.28 * chance(i, 5)),
        (kind === "nandina" ? 0.8 : 0.72) + 0.3 * chance(i, 6),
        chance(i, 7),
      );
    }
  }
  for (const [d, half] of [
    [cut(n) + END / 2, 0],
    [END / 2, 1],
  ]) {
    // The rounded end closes towards its own +x: turned about where it must.
    const p = station(d),
      away = side > 0 === (half === 1);
    g.object(
      "hedge_end",
      ...at(p, rows.hedge, HEDGE),
      turn(p) + (away ? 0 : Math.PI),
      1,
      chance(half, 8),
    );
  }
}

// Keeps the runs of stations where the test holds.
export function runsOf(q, free) {
  const out = [];
  let run = [];
  for (const p of [...q, null])
    if (p && free(p)) run.push(p);
    else {
      if (run.length > 1) out.push(run);
      run = [];
    }
  return out;
}
