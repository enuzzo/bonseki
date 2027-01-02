// The desk. It plays the score (score.mjs) the way a film mix is built:
//
//   source -> strip (treble, level, two ears) -> its group -> master
//                  \-> the room, fed by distance ->/
//
// A strip belongs to one point of the place and follows the ears as they move.
// Six groups with a fader each, one short room, a limiter at the end.
import { noise, gesture } from "./acoustic-gestures.mjs";
import { heard, clearTo } from "./ears.mjs";
import { score } from "./score.mjs";
import { mark, takes } from "./takes.mjs";
import { answer } from "./hollow.mjs";

const { sqrt, log, max, min, abs, floor, PI, hypot } = Math;
const db = (v) => 10 ** (v / 20);
export const faders = {
  water: db(0),
  boat: db(0),
  air: db(0),
  life: db(0),
  town: db(-3),
  weather: db(-2),
  master: db(5.4),
  // What a cave gives back, against a source one metre away.
  hall: db(-15),
};
const ahead = 0.16; // seconds of events written in advance
const voices = 28; // gestures sounding at once
const still = db(-64); // quieter than this is not worth a voice

function filter(ctx, type, hz, q = 0) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  f.Q.value = q;
  return f;
}
function gain(ctx, value) {
  const g = ctx.createGain();
  g.gain.value = value;
  return g;
}

export function desk(ctx, seed, file) {
  const random = noise(Math.imul(seed + 637, 73183));
  const white = ctx.createBuffer(
    1,
    floor(6.137 * ctx.sampleRate),
    ctx.sampleRate,
  );
  const w = white.getChannelData(0);
  for (let i = 0; i < w.length; i++) w[i] = 2 * random() - 1;

  const out = gain(ctx, 0),
    ceiling = ctx.createDynamicsCompressor(),
    surface = filter(ctx, "lowpass", 18000, -3),
    iris = gain(ctx, 1),
    sum = filter(ctx, "highpass", 42, -3);
  ceiling.threshold.value = -10;
  ceiling.knee.value = 6;
  ceiling.ratio.value = 10;
  ceiling.attack.value = 0.003;
  ceiling.release.value = 0.16;
  sum
    .connect(surface)
    .connect(iris)
    .connect(ceiling)
    .connect(out)
    .connect(ctx.destination);
  const groups = {};
  for (const id of ["water", "boat", "air", "life", "town", "weather"]) {
    groups[id] = gain(ctx, faders[id]);
    groups[id].connect(sum);
  }
  // The room out of doors: three returns from different sides and no tail.
  const room = gain(ctx, 0);
  for (const [side, delay, level] of [
    [-0.8, 0.031, 1],
    [0.75, 0.053, 0.8],
    [-0.2, 0.089, 0.5],
  ]) {
    const d = ctx.createDelay(0.12),
      pan = ctx.createStereoPanner();
    d.delayTime.value = delay;
    pan.pan.value = side;
    room
      .connect(d)
      .connect(filter(ctx, "lowpass", 2400, -4))
      .connect(gain(ctx, level))
      .connect(pan)
      .connect(sum);
  }

  // A cave, made when a place first has one. Standing in it, its answer is all round;
  // from outside it comes out of the mouth.
  let hall = null;
  function dig(cave) {
    const into = gain(ctx, faders.hall),
      dull = filter(ctx, "lowpass", 3400, -4),
      walls = ctx.createConvolver(),
      round = gain(ctx, 0),
      out = gain(ctx, 1);
    const [l, r] = answer(cave, ctx.sampleRate, noise(7919)),
      b = ctx.createBuffer(2, l.length, ctx.sampleRate);
    b.getChannelData(0).set(l);
    b.getChannelData(1).set(r);
    walls.normalize = false;
    walls.buffer = b;
    into.connect(dull).connect(walls);
    walls.connect(round).connect(groups.water);
    walls.connect(out);
    const mouth = strip("water");
    out.connect(mouth.input);
    return { into, round, mouth, cave };
  }

  // The recordings arrive after the first sound, and nothing waits for them.
  const bank = new Map();
  let ended = false;
  if (file)
    file
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((all) => {
        if (ended) return;
        const rate = all.sampleRate,
          x = all.getChannelData(0);
        let m = 0;
        while (m < rate * 0.2 && abs(x[m]) < 0.3) m++;
        const shift = m / rate - mark;
        for (const [name, list] of Object.entries(takes))
          bank.set(
            name,
            list.map(([from, long]) => {
              const at = max(0, Math.round((from + shift) * rate)),
                b = ctx.createBuffer(1, Math.round(long * rate), rate);
              b.getChannelData(0).set(x.subarray(at, at + b.length));
              return b;
            }),
          );
      })
      // Without the file a place only has fewer voices.
      .catch(() => {});
  function pick(names, last) {
    const list = [];
    for (const name of names.split(" ")) {
      if (name[0] === "~") {
        const kind = name.slice(1);
        for (let i = 0; i < 7; i++) {
          const key = kind + i;
          if (!bank.has(key)) bank.set(key, [gesture(ctx, kind, i)]);
          list.push(bank.get(key)[0]);
        }
      } else list.push(...(bank.get(name) ?? []));
    }
    if (!list.length) return null;
    // Never the same take twice running.
    const b = list[floor(random() * list.length)];
    return b === last && list.length > 1
      ? list[(list.indexOf(b) + 1) % list.length]
      : b;
  }

  let now = null, // the score being played
    houses = [];
  function strip(bus, here) {
    const tone = filter(ctx, "lowpass", 18000, -3),
      level = gain(ctx, 0),
      join = ctx.createChannelMerger(2),
      send = gain(ctx, 0);
    const ear = [0, 1].map((i) => {
      const g = gain(ctx, Math.SQRT1_2),
        d = ctx.createDelay(0.002);
      level.connect(g).connect(d).connect(join, 0, i);
      return { g: g.gain, d: d.delayTime };
    });
    tone.connect(level);
    // The cave takes the source as it is, before the distance to the ears.
    let input = tone,
      lead = null;
    if (hall && !here) {
      input = gain(ctx, 1);
      lead = gain(ctx, 0);
      input.connect(tone);
      input.connect(lead).connect(hall.into);
    }
    if (!here) level.connect(send).connect(room);
    join.connect(groups[bus]);
    let first = true;
    const glide = (param, v, t, soft) =>
      first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, soft);
    return {
      input,
      set(p, amount, t) {
        if (here) glide(level.gain, amount, t, 0.3);
        else {
          const h = heard(
            now.ear,
            p,
            clearTo(now.ear, p, houses) * (p.clear ?? 1),
          );
          if (lead) glide(lead.gain, amount * (p.hall ?? 0), t, 0.1);
          this.near = h.gain;
          glide(level.gain, amount * h.gain, t, 0.07);
          glide(tone.frequency, h.tone, t, 0.09);
          glide(ear[0].g, h.left, t, 0.05);
          glide(ear[1].g, h.right, t, 0.05);
          glide(ear[0].d, max(0, h.late), t, 0.05);
          glide(ear[1].d, max(0, -h.late), t, 0.05);
          glide(send.gain, 0.3 * min(4, h.echo / max(h.gain, 1e-3)), t, 0.1);
        }
        first = false;
      },
      drop() {
        join.disconnect();
        send.disconnect();
        lead?.disconnect();
      },
    };
  }

  // A bed is a sound that lasts: filtered noise, or a recorded texture whose
  // pieces overlap at random, so that it never comes round again.
  const beds = new Map();
  function open(b, t) {
    const s = strip(b.bus, b.here);
    if (b.take) return { ...s, piece: null, until: 0, idle: 0 };
    if (b.song) return { ...s, next: t + random() * b.every, idle: 0 };
    const src = ctx.createBufferSource(),
      tone = filter(ctx, "bandpass", b.hz, b.q);
    src.buffer = white;
    src.loop = true;
    src.playbackRate.value = 0.79 + random() * 0.43;
    src.connect(tone).connect(s.input);
    src.start(t, random() * white.duration);
    return { ...s, src, tone, idle: 0 };
  }
  function weave(a, b, t) {
    const list = bank.get(b.take);
    if (!list || a.until > t + 1) return;
    const buffer = list[0],
      long = 5 + random() * 3,
      cross = 1.6,
      at = max(t, a.until - cross);
    const src = ctx.createBufferSource(),
      env = gain(ctx, 0);
    src.buffer = buffer;
    src.playbackRate.value = 0.94 + random() * 0.12;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(1, at + cross);
    env.gain.setValueAtTime(1, at + long - cross);
    env.gain.linearRampToValueAtTime(0, at + long);
    src.connect(env).connect(a.input);
    src.start(
      at,
      random() * max(0, buffer.duration - long * 1.07),
      long * 1.07,
    );
    src.onended = () => env.disconnect();
    a.piece = src;
    a.until = at + long;
  }
  // A cricket keeps its own time, a little loosely, and now and then misses.
  function sing(a, b, t) {
    a.next = max(a.next, t);
    while (a.next < t + 2 * ahead) {
      if (random() > 0.05) {
        const src = ctx.createBufferSource(),
          push = gain(ctx, 0.75 + 0.25 * random());
        src.buffer = a.last = pick("~" + b.song, a.last);
        src.playbackRate.value = b.pitch * (0.996 + 0.008 * random());
        src.connect(push).connect(a.input);
        src.start(a.next);
        src.onended = () => push.disconnect();
      }
      a.next += b.every * (0.93 + 0.14 * random());
    }
  }
  function lay(t) {
    let power = 0;
    for (const a of beds.values()) a.wanted = false;
    for (const b of now.beds) {
      let a = beds.get(b.id);
      if (!a) beds.set(b.id, (a = open(b, t)));
      a.wanted = true;
      a.at = b;
      a.idle = 0;
      let amount = (b.share ?? 1) * (b.gain ?? 0);
      if (a.tone) {
        // The power of white noise goes with the width of the filter.
        amount =
          (b.share ?? 1) *
          b.rms *
          sqrt(3 * (1 + (ctx.sampleRate * b.q) / (PI * b.hz)));
        a.tone.frequency.setTargetAtTime(b.hz, t, 0.1);
      } else if (b.song) sing(a, b, t);
      else weave(a, b, t);
      a.set(b, amount, t);
      const own = (b.share ?? 1) * (b.rms ?? 0.1 * b.gain);
      power += (own * (a.near ?? 1)) ** 2;
      if (now.hall) power += (own * (b.hall ?? 0) * faders.hall) ** 2;
    }
    // Ears open up in a quiet place, as an iris does in the dark: a valley seen
    // from a hundred metres is faint, not mute. Never more than 13 dB, and
    // nothing at the water's edge.
    const wide = min(db(13), max(1, (0.015 / sqrt(power + 1e-9)) ** 0.5));
    iris.gain.setTargetAtTime(wide, t, 1.2);
    for (const [id, a] of beds)
      if (!a.wanted) {
        a.set(a.at, 0, t);
        if (++a.idle > 30) {
          a.src?.stop();
          a.drop();
          beds.delete(id);
        }
      }
  }

  // Gestures. The wait before the next is counted in units of its own rate, so
  // that a gust changes the wait and a turn of the camera does not restart it.
  const clocks = new Map(),
    lines = new Map(),
    playing = new Set();
  function where(points) {
    // Mostly the near ones: they are the ones the ears can tell apart.
    let best = null,
      most = -1;
    for (let i = 0; i < min(points.length, 48); i++) {
      const p = points[floor(random() * points.length)],
        d = hypot(p.x - now.ear.x, p.y - now.ear.y, p.z - now.ear.z),
        k = ((p.strength ?? 1) * random() ** 0.35) / (4 + d);
      if (k > most) [best, most] = [p, k];
    }
    return best;
  }
  function play(e, c, t) {
    if (e.line) {
      // Whoever shares a line waits for the others to finish.
      if (t < (lines.get(e.line) ?? 0)) return;
    }
    const p = { ...e, ...where(e.points) },
      amount = e.gain * (0.55 + 0.45 * random());
    if (
      playing.size >= voices ||
      amount * heard(now.ear, p).gain * 0.16 < still
    )
      return;
    const buffer = pick(e.takes, c.last);
    if (!buffer) return;
    c.last = buffer;
    const s = strip(e.bus),
      src = ctx.createBufferSource(),
      rate =
        (e.pitch ?? 1) *
        (e.bus === "life" ? 0.985 + random() * 0.03 : 0.9 + random() * 0.2);
    src.buffer = buffer;
    src.playbackRate.value = rate;
    src.connect(s.input);
    s.set(p, amount, t);
    src.start(t);
    if (e.line) lines.set(e.line, t + buffer.duration / rate + 0.4 + random());
    const v = { s, p, amount, src };
    playing.add(v);
    src.onended = () => {
      playing.delete(v);
      s.drop();
    };
  }
  let next = ctx.currentTime;
  function call(from, to) {
    for (const e of now.events) {
      let c = clocks.get(e.kind);
      if (!c)
        clocks.set(
          e.kind,
          (c = { left: -log(1 - random()) * 0.7, last: null }),
        );
      const total = (to - from) * e.rate;
      let used = 0;
      while (c.left < total - used) {
        used += c.left;
        play(e, c, from + used / e.rate);
        c.left = (e.least ?? 0.02) * e.rate - log(1 - random());
      }
      c.left -= total - used;
    }
  }
  return {
    // Called several times a second with the camera of the moment.
    advance(state, pose, sites, live) {
      if (ended) return;
      const t = ctx.currentTime;
      now = score(state, pose, sites, live, t);
      houses = sites.houses;
      surface.frequency.setTargetAtTime(now.under ? 620 : 18000, t, 0.08);
      room.gain.setTargetAtTime(now.echo, t, 0.3);
      if (now.hall) {
        if (!hall) hall = dig(now.hall.cave);
        hall.round.gain.setTargetAtTime(now.hall.inside, t, 0.15);
        hall.mouth.set(now.hall.mouth, 1 - now.hall.inside, t);
      }
      lay(t);
      for (const v of playing) v.s.set(v.p, v.amount, t);
      // A throttled tab does not replay its backlog of ripples.
      next = max(next, t);
      if (next < t + ahead) call(next, (next = t + ahead));
    },
    volume(active) {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(
        active ? faders.master : 0,
        t,
        active ? 0.35 : 0.012,
      );
    },
    get voices() {
      return { beds: beds.size, gestures: playing.size };
    },
    stop() {
      if (ended) return;
      ended = true;
      for (const { src } of beds.values()) src?.stop();
      for (const { src } of playing) src.stop();
      playing.clear();
      beds.clear();
      out.disconnect();
    },
  };
}
