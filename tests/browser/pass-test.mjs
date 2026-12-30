// Temporary WebGL timers in a fresh test profile only. Raw pass IDs are
// local to a run. Identify passes by calls and primitives, not by ID.
// Samples in this instrumented run must not be used for FPS claims.
import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b) => {
    const page = await b.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: 2,
    });
    const bad = [];
    page.on("pageerror", (e) => bad.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") bad.push(e.text().slice(-300));
    });
    await page.addInitScript((detail) => {
      // The pass profiler owns TIME_ELAPSED_EXT for the entire recording.
      localStorage.setItem("isola.render", "1");
      const P = WebGL2RenderingContext.prototype;
      const set = P.bindFramebuffer,
        draw = P.drawElements,
        arrays = P.drawArrays,
        instanced = P.drawElementsInstanced;
      let id = 0,
        fb = 0,
        active = false,
        q = null,
        ext,
        labels = new WeakMap(),
        screen = 0;
      const log = [],
        pending = [],
        timing = [];
      P.bindFramebuffer = function (t, obj) {
        if (t !== this.READ_FRAMEBUFFER) {
          if (!obj) fb = 0;
          else {
            if (!labels.has(obj)) labels.set(obj, ++id);
            fb = labels.get(obj);
          }
        }
        return set.call(this, t, obj);
      };
      for (const [name, fn] of Object.entries({
        drawElements: draw,
        drawArrays: arrays,
        drawElementsInstanced: instanced,
      }))
        P[name] = function (...args) {
          if (active) {
            if (!log[screen]) log[screen] = [];
            const s = log[screen];
            if (detail || !s.length || s.at(-1).id !== fb) {
              let tag = { id: fb, kind: name, draws: 0, tri: 0 };
              s.push(tag);
              if (ext) {
                if (q) this.endQuery(ext.TIME_ELAPSED_EXT);
                q = this.createQuery();
                this.beginQuery(ext.TIME_ELAPSED_EXT, q);
                pending.push([tag, q]);
              }
            }
            let item = s.at(-1);
            item.draws++;
            item.tri +=
              (args[name === "drawArrays" ? 2 : 1] / 3) *
              (name === "drawElementsInstanced" ? args[4] : 1);
          }
          const res = fn.apply(this, args);
          if (active && fb === 0) {
            if (q) {
              this.endQuery(ext.TIME_ELAPSED_EXT);
              q = null;
            }
            screen++;
          }
          return res;
        };
      const raf = () => new Promise(requestAnimationFrame);
      window.profile = async (n) => {
        const gl = document.querySelector("canvas").getContext("webgl2");
        ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
        const start = screen;
        active = true;
        for (let i = 0; i < n; i++) await raf();
        active = false;
        for (let i = 0; pending.length && i < 120; i++) {
          await raf();
          while (
            pending.length &&
            gl.getQueryParameter(pending[0][1], gl.QUERY_RESULT_AVAILABLE)
          ) {
            const [item, timer] = pending.shift();
            item.ms = gl.getQueryParameter(timer, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(timer);
          }
        }
        const summary = {};
        const current = log.slice(start, screen);
        for (const row of current) {
          for (const entry of row) {
            const id = detail
              ? [entry.id, entry.kind, Math.round(entry.tri)].join(".")
              : entry.id;
            const target = (summary[id] ||= {
              calls: [],
              triangles: [],
              times: [],
            });
            target.calls.push(entry.draws);
            target.triangles.push(entry.tri);
            if (entry.ms) target.times.push(entry.ms);
          }
        }
        const median = (arr) =>
          arr.sort((a, b) => a - b)[Math.floor(arr.length / 2)];
        const broken = ext && gl.getParameter(ext.GPU_DISJOINT_EXT);
        if (!ext || broken || pending.length)
          throw Error("Tempi GPU non disponibili o non validi");
        return {
          timer: !!ext,
          disjoint: broken,
          frames: current.length,
          mean: (
            current.reduce(
              (sum, row) => sum + row.reduce((x, o) => x + (o.ms || 0), 0),
              0,
            ) / current.length
          ).toFixed(3),
          samples: Object.entries(summary).map(([id, t]) => [
            id,
            t.calls.length,
            median(t.calls),
            Math.round(median(t.triangles)),
            median(t.times)?.toFixed(3),
          ]),
        };
      };
    }, !!process.env.DETAIL);
    const url =
      "http://127.0.0.1:" +
      server.httpServer.address().port +
      (process.env.PLACE
        ? "/?acqua&luogo=" + encodeURIComponent(process.env.PLACE)
        : "/?acqua&scatto=caraibi");
    if (process.env.RIVER)
      await page.addInitScript(
        () =>
          (localStorage["isola.prova.caraibi.09"] = JSON.stringify({
            seed: 1,
            type: 4,
            bed: 4,
            depth: 4,
            level: 0,
            tide: 2,
            current: 1.25,
            wind: 4,
            hour: 14,
            clarity: 50,
            cloud: 10,
            weather: 0,
            tilt: 22,
            boatMode: 0,
          })),
      );
    await page.goto(url);
    await page.waitForFunction(
      () => parseInt(document.querySelector("#meter")?.textContent) > 0,
      null,
      { timeout: 85000 },
    );
    await page.waitForTimeout(1400);
    if (bad.length) throw new Error(bad);
    if (process.env.TRACES) {
      await page.getByTitle("Rivela").click();
      await page
        .locator(".revealBody")
        .getByRole("button", { name: "Flusso", exact: true })
        .click();
      await page.waitForTimeout(1400);
    }
    console.log(
      "Chiome",
      await page.locator("canvas").getAttribute("data-crowns"),
    );
    console.log("close", await page.evaluate(() => window.profile(42)));
    await page.mouse.move(700, 400);
    await page.mouse.down();
    const result = page.evaluate(() => window.profile(63));
    await page.mouse.move(980, 470, { steps: 63 });
    await page.mouse.up();
    console.log("orbit", await result);
    if (bad.length) throw new Error(bad);
  });
} finally {
  await server.close();
}
