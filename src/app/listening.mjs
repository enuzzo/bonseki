import { survey } from "../sound/score.mjs";
import { desk } from "../sound/desk.mjs";
import recordings from "../sound/takes.mp3";

// A one-use handoff between two places explicitly selected in the same
// tab. No preference on a fresh visit, in a project file or in undo.
const handoff = "bonseki.ascolto";
export function listening(api, indicate, warn) {
  let ctx,
    engine,
    sites,
    timer,
    expiry,
    file,
    hull,
    wanted = false;
  // Where the boat is, and how fast it goes over the water.
  function boat() {
    if (!api.state.boatMode) return (hull = undefined);
    const [x, z] = api.location(),
      t = performance.now() / 1000;
    if (hull && t - hull.t > 0.01) {
      const pace = Math.hypot(x - hull.x, z - hull.z) / (t - hull.t);
      // A boat put down elsewhere has not sailed there.
      hull.speed += ((pace < 12 ? pace : 0) - hull.speed) * 0.3;
    }
    return (hull = { x, z, t, speed: hull?.speed ?? 0 });
  }
  function silence() {
    clearInterval(timer);
    clearTimeout(expiry);
    engine?.volume(false);
  }
  function release() {
    silence();
    engine?.stop();
    engine = undefined;
    if (ctx) {
      ctx.onstatechange = null;
      if (ctx.state !== "closed") ctx.close().catch(() => {});
      ctx = undefined;
    }
  }
  function off(immediate = false) {
    wanted = false;
    indicate(false);
    silence();
    if (immediate || !engine) release();
    else expiry = setTimeout(release, 62);
  }
  function fail() {
    off(true);
    warn("Audio non disponibile. Riprova con il pulsante Suono.");
  }
  function update() {
    if (!wanted || document.hidden || !ctx || ctx.state !== "running") return;
    const field = api.soundField();
    if (sites?.revision !== field.revision) sites = survey(api.state, field);
    engine.advance(api.state, api.pose(), sites, { boat: boat() });
  }
  function change() {
    silence();
    if (!wanted || !ctx || document.hidden) return;
    if (ctx.state === "running") {
      try {
        file ??= fetch(recordings).then((r) => {
          if (!r.ok) throw Error("No recordings");
          return r.arrayBuffer();
        });
        // Decoding empties the buffer it is given.
        engine ??= desk(
          ctx,
          api.state.seed,
          file.then((b) => b.slice(0)),
        );
        update();
        engine.volume(true);
        timer = setInterval(update, 90);
        indicate(true);
      } catch {
        fail();
      }
    } else if (ctx.state === "closed") fail();
    else {
      // Autoplay may refuse a handoff, e.g. after navigating to a new
      // document on mobile. Never let a pending resume surprise a visitor.
      expiry = setTimeout(() => off(true), 750);
    }
  }
  function start() {
    if (document.hidden) return;
    try {
      wanted = true;
      const Context = window.AudioContext || window.webkitAudioContext;
      const a = (ctx ??= new Context({ latencyHint: "playback" }));
      a.onstatechange = change;
      if (a.state !== "running")
        a.resume().catch(() => {
          if (wanted && a === ctx) fail();
        });
      change();
    } catch {
      fail();
    }
  }
  function visibility() {
    if (!wanted) return;
    if (document.hidden) {
      silence();
      if (ctx) ctx.suspend().catch(() => off(true));
    } else start();
  }
  function leave() {
    off(true);
  }
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", leave);
  try {
    const next = JSON.parse(sessionStorage.getItem(handoff));
    sessionStorage.removeItem(handoff);
    if (next?.url === location.href && Date.now() < next.until) start();
  } catch {
    /* Optional. The sound button works without storage. */
  }
  return {
    toggle() {
      if (wanted) off();
      else start();
    },
    carry(url) {
      if (!wanted || ctx?.state !== "running") return;
      try {
        sessionStorage.setItem(
          handoff,
          JSON.stringify({
            url: new URL(url, location.href).href,
            until: Date.now() + 30000,
          }),
        );
      } catch {
        /* Same as above. */
      }
      engine?.volume(false);
    },
    dispose() {
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", visibility);
      leave();
    },
  };
}
