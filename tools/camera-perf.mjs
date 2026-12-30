import { preview } from "vite";
import { withChrome } from "../tests/support/browser-test.mjs";
import { findPlace } from "../src/places/places.mjs";
import { caribbean } from "../src/places/camera-scene.mjs";
import { strict as assert } from "node:assert";

// Time only frames which actually drew to the default framebuffer. No
// screenshots, synchronous pixel reads or paused clock during these samples.
const dpr = Number(process.env.DPR || 1);
// For short comparisons of rendering headroom only. A 60 Hz presentation
// test uses the default browser flags and is reported separately.
const uncapped = process.env.UNSYNC === "1";
const args = uncapped
  ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"]
  : [];
if (uncapped) console.log("Misura senza sincronizzazione verticale");
const time = Number(process.env.DURATION || 5500);
const part = process.env.PART;
if (part && !["camera", "zoom", "edit", "brush", "follow"].includes(part))
  throw Error("Fase ignota");
const warmup = Number(process.env.WARMUP || 1450);
assert(warmup >= 400 && warmup <= 15000);
const width = Number(process.env.WIDTH || 1376),
  height = Number(process.env.HEIGHT || 997);
const place = findPlace(process.env.PLACE);
if (process.env.PLACE && !place) throw new Error("Luogo sconosciuto");
if (part === "zoom") assert(place && process.env.POSE, "Indicare PLACE e POSE");
const river = place ? place.state.type === 4 : process.env.RIVER === "1";
const base = place
  ? place.state
  : river
    ? {
        ...caribbean,
        type: 4,
        bed: 4,
        current: 1.25,
        tide: 3,
        wind: 12,
        clarity: 42,
      }
    : caribbean;
const preset = {
  ...base,
  edges: Number(process.env.EDGES || base.edges || 0),
  ...JSON.parse(process.env.PATCH || "{}"),
};
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b) => {
    const page = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-800));
    });
    const direct =
      !!place && !process.env.PATCH && !process.env.POSE && !process.env.EDGES;
    await page.addInitScript(
      ({ settings, pose, direct, trace, preview, fixedStroke }) => {
        localStorage.setItem("isola.render", preview);
        if (!direct) {
          localStorage["isola.lab1"] = JSON.stringify(settings);
          if (pose) localStorage["isola.lab1.camera"] = JSON.stringify(pose);
        }
        window.addEventListener(
          "isola-ready",
          () => (window.firstImageMs = performance.now()),
          { once: true },
        );
        const gl = WebGL2RenderingContext.prototype;
        const calls = {};
        window.footprint = calls;
        if (trace) {
          // Record the worker round trip without instrumenting production or
          // duplicating the transferred arrays. Keep only the latest reading.
          const send = Worker.prototype.postMessage;
          const pending = new WeakMap();
          const heard = new WeakSet();
          window.addEventListener(
            "pointerup",
            () => {
              window.upTime = performance.now();
              window.lastPacket = null;
            },
            true,
          );
          Worker.prototype.postMessage = function (data, ...args) {
            if (data?.population) {
              const from = performance.now();
              pending.set(this, [
                data.population.generation,
                from,
                window.upTime,
              ]);
              if (!heard.has(this)) {
                heard.add(this);
                const accept = this.onmessage;
                this.onmessage = (e) => {
                  const p = pending.get(this);
                  if (!p || e.data?.population?.number !== p[0])
                    return accept.call(this, e);
                  const arrived = performance.now();
                  accept.call(this, e);
                  window.lastPacket = {
                    generation: p[0],
                    toWorkerMs: p[2] == null ? null : +(p[1] - p[2]).toFixed(1),
                    roundTripMs: +(arrived - p[1]).toFixed(1),
                    applyMs: +(performance.now() - arrived).toFixed(1),
                  };
                  pending.delete(this);
                };
              }
            }
            return send.call(this, data, ...args);
          };
        }
        if (trace)
          for (const name of [
            "createProgram",
            "deleteProgram",
            "createTexture",
            "deleteTexture",
            "createBuffer",
            "deleteBuffer",
            "createFramebuffer",
            "deleteFramebuffer",
            "createRenderbuffer",
            "deleteRenderbuffer",
          ]) {
            const fn = gl[name];
            const kind = name.slice(6);
            calls[kind] = 0;
            gl[name] = function (...args) {
              const result = fn.apply(this, args);
              if (name.startsWith("create") && result) calls[kind]++;
              else if (name.startsWith("delete") && args[0]) calls[kind]--;
              return result;
            };
          }
        let main = true,
          drew = false;
        const bind = gl.bindFramebuffer;
        gl.bindFramebuffer = function (t, obj) {
          if (t !== this.READ_FRAMEBUFFER) main = obj === null;
          return bind.call(this, t, obj);
        };
        const draw = gl.drawElements;
        gl.drawElements = function (...args) {
          if (main) drew = true;
          return draw.apply(this, args);
        };
        let active;
        window.addEventListener(
          "pointerdown",
          (e) => {
            active = e.pointerId;
          },
          true,
        );
        window.addEventListener(
          "pointerup",
          () => {
            active = null;
          },
          true,
        );
        const timestamps = [];
        function measure(t) {
          if (drew) timestamps.push(t);
          drew = false;
          requestAnimationFrame(measure);
        }
        requestAnimationFrame(measure);
        window.measured = timestamps;
        // Use a real down / up pair and drive intermediate samples by elapsed
        // wall time, so slower renderers follow precisely the same trajectory.
        window.path = (kind, duration) =>
          new Promise((resolve) => {
            const el = document.querySelector("canvas");
            const startDistance = el.vesselTravel;
            let start = performance.now();
            let index = 0;
            let wheel = 0;
            function motion(t) {
              // Repeat the exact same input sequence for paired latency
              // runs. Normal frame-rate tests keep their wall-time path.
              const f =
                kind === "brush" && fixedStroke
                  ? ++index / 40
                  : Math.min(1, (t - start) / duration);
              if (kind === "zoom") {
                // Integrate the same input even if presentation skips a frame.
                const delta = -450 * (1 - Math.cos(Math.PI * Math.max(0, f)));
                el.dispatchEvent(
                  new WheelEvent("wheel", {
                    deltaY: delta - wheel,
                    clientX: innerWidth / 2,
                    clientY: innerHeight / 2,
                    bubbles: true,
                    cancelable: true,
                  }),
                );
                wheel = delta;
              } else if (kind && active != null) {
                const a = 2 * Math.PI * f;
                const garden = kind === "garden";
                const x =
                  innerWidth * (garden ? 0.74 : 0.5) +
                  (kind === "orbit" ? 97 : garden ? 87 : 164) * Math.sin(a);
                const y =
                  innerHeight * (garden ? 0.476 : 0.45) +
                  (kind === "orbit" ? 8 : 52) * Math.sin(2 * a);
                el.dispatchEvent(
                  new PointerEvent("pointermove", {
                    pointerId: active,
                    pointerType: "mouse",
                    isPrimary: true,
                    buttons: 1,
                    button: -1,
                    clientX: x,
                    clientY: y,
                    bubbles: true,
                    cancelable: true,
                  }),
                );
              }
              if (f < 1) requestAnimationFrame(motion);
              else
                resolve({
                  samples: timestamps.filter((t) => t >= start),
                  boatMeters:
                    startDistance == null
                      ? null
                      : +(el.vesselTravel - startDistance).toFixed(2),
                });
            }
            requestAnimationFrame(motion);
          });
      },
      {
        settings: preset,
        pose: place
          ? { ...place.pose, ...JSON.parse(process.env.POSE || "{}") }
          : null,
        direct,
        trace: !!process.env.RESOURCES,
        fixedStroke: process.env.FIXED_STROKE === "1",
        preview: process.env.PREVIEW ?? "0",
      },
    );
    await page.goto(
      "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua" +
        (direct ? "&luogo=" + place.id : ""),
    );
    await page.waitForFunction(
      () => window.measured.length > 45 && window.firstImageMs > 0,
      null,
      {
        timeout: 60000,
      },
    );
    if (river)
      await page.waitForFunction(
        () => document.querySelector("canvas").dataset.flow === "ready",
      );
    if (process.env.TRACES || process.env.COURSE) {
      const mode = process.env.COURSE ? "Rotta" : river ? "Flusso" : "Creste";
      await page.getByTitle("Rivela", { exact: true }).click();
      await page
        .locator(".revealBody")
        .getByRole("button", { name: mode, exact: true })
        .click();
      console.log("Rivela", mode);
    }
    console.log(
      await page.title(),
      place?.id || "",
      "primo quadro ms",
      await page.evaluate(() => Math.round(window.firstImageMs)),
      ["Caraibi", "Laguna", "Oceano", "Lago", "Fiume"][preset.type],
      "profilo",
      preset.landform || 0,
      await page.evaluate(() => {
        const c = document.querySelector("canvas"),
          g = c.getContext("webgl2"),
          ext = g.getExtension("WEBGL_debug_renderer_info");
        return [
          innerWidth,
          innerHeight,
          devicePixelRatio,
          c.width,
          c.height,
          c.dataset.samples,
          c.dataset.preview,
          c.dataset.tier,
          c.dataset.outcrops,
          ext && g.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        ];
      }),
    );
    if (preset.houses?.length) {
      const plots = await page
        .locator("canvas")
        .evaluate((c) =>
          [
            c.dataset.houses,
            c.dataset.visibleHouses,
            c.dataset.bricks,
            c.dataset.trees,
          ].map(Number),
        );
      console.log("Case, visibili, triangoli, alberi", plots);
      assert.equal(plots[0], preset.houses.length);
      // A street close-up culls houses behind the camera. Keep the
      // full-district assertion unless the pose has its own known count.
      const expected = process.env.EXPECT_VISIBLE;
      if (expected !== undefined) {
        assert(process.env.POSE, "Indicare la posa del dettaglio");
        assert(
          Number.isInteger(+expected) && +expected > 0 && +expected <= plots[0],
        );
      }
      assert.equal(plots[1], expected === undefined ? plots[0] : +expected);
    }
    if (preset.lilies > 0) {
      const sites = await page
        .locator("canvas")
        .evaluate((c) =>
          [c.dataset.pads, c.dataset.flowers, c.dataset.reeds].map(Number),
        );
      console.log("Ninfee, fiori, rosette", sites);
      // Density is the probability of a colony in a suitable shallow.
      // A steep lake may have none. Keep that case explicit in the run.
      assert(sites.every((n) => Number.isInteger(n) && n >= 0));
      if (process.env.EXPECT_LILIES === "0")
        assert.deepEqual(sites.slice(0, 2), [0, 0]);
      else assert(sites[0] > 0 && sites[1] > 0);
    }
    if (preset.paths?.length) {
      const sites = await page
        .locator("canvas")
        .evaluate((c) =>
          [
            c.dataset.paths,
            c.dataset.spans,
            c.dataset.piers,
            c.dataset.pathTriangles,
          ].map(Number),
        );
      console.log("Sentieri, ponti, appoggi bagnati, triangoli", sites);
      assert.equal(sites[0], preset.paths.length);
      if (process.env.SPANS) assert(sites[1] >= Number(process.env.SPANS));
    }
    if (preset.fish) {
      const size = await page
        .locator("canvas")
        .evaluate((c) => +c.dataset.fish);
      console.log("Pesci", size);
      assert.equal(size, preset.fishCount ?? 12);
    }
    if (preset.season === 1 || preset.season === 3) {
      const n = await page.locator("canvas").evaluate((c) => +c.dataset.petals);
      console.log("Sorgenti", n);
      if (
        preset.leafMass === 0 ||
        (preset.blossom === 0 && preset.season === 1)
      )
        assert.equal(n, 0);
      else if (preset.leafFall && preset.treeKind === 4) assert(n > 300);
    }
    const dev = await page.context().newCDPSession(page);
    await dev.send("Performance.enable");
    const tasks = async () =>
      (await dev.send("Performance.getMetrics")).metrics.find(
        (m) => m.name === "TaskDuration",
      ).value;
    let openingPrograms;
    if (process.env.WARM_PROGRAMS)
      assert(process.env.RESOURCES, "WARM_PROGRAMS richiede RESOURCES");
    async function footprint(label) {
      if (!process.env.RESOURCES) return;
      if (process.env.MEMORY) {
        await dev.send("HeapProfiler.collectGarbage");
        const stats = await dev.send("Memory.getDOMCounters");
        console.log("dopo GC", label, JSON.stringify(stats));
      }
      const { metrics } = await dev.send("Performance.getMetrics");
      const state = Object.fromEntries(metrics.map((m) => [m.name, m.value]));
      const reading = await page.evaluate(() => ({
        ...window.footprint,
        contextLost: document
          .querySelector("canvas")
          .getContext("webgl2")
          .isContextLost(),
      }));
      assert(!reading.contextLost);
      if (process.env.WARM_PROGRAMS) {
        assert(reading.Program > 0);
        openingPrograms ??= reading.Program;
        assert.equal(
          reading.Program,
          openingPrograms,
          "Nuovo programma grafico durante " + label,
        );
      }
      console.log(
        "risorse",
        label,
        JSON.stringify({
          ...reading,
          JSusedMiB: +(state.JSHeapUsedSize / 1048576).toFixed(2),
          JSallocatedMiB: +(state.JSHeapTotalSize / 1048576).toFixed(2),
          nodes: state.Nodes,
          listeners: state.JSEventListeners,
        }),
      );
    }
    await footprint("avvio");
    async function run(label, kind) {
      await page.waitForTimeout(warmup);
      if (kind === "pan") await page.keyboard.down("Space");
      if (kind && kind !== "zoom") {
        await page.mouse.move(
          width * (kind === "garden" ? 0.74 : 0.5),
          height * (kind === "garden" ? 0.476 : 0.45),
        );
        await page.mouse.down();
      }
      const t = await tasks();
      const { samples, boatMeters } = await page.evaluate(
        ([k, dt]) => window.path(k, dt),
        [kind, time],
      );
      const busy = (await tasks()) - t;
      if (kind === "brush" || kind === "garden")
        await page.evaluate(() => {
          const el = document.querySelector("canvas");
          const start = performance.now();
          const previous = el.dataset.generation;
          window.settled = 0;
          function read() {
            if (
              el.dataset.population === "ready" &&
              el.dataset.generation !== previous
            ) {
              window.settled = performance.now() - start;
              if (window.lastPacket && window.upTime) {
                window.lastPacket.toFrameMs = +(
                  performance.now() - window.upTime
                ).toFixed(1);
              }
            } else if (performance.now() - start < 3000)
              requestAnimationFrame(read);
          }
          requestAnimationFrame(read);
        });
      if (kind && kind !== "zoom") await page.mouse.up();
      if (kind === "brush" || kind === "garden") {
        // Include the interval crossing pointerup, independent of how fast
        // React, the GPU, the flow worker or the next frame recover.
        await page.waitForTimeout(1000);
        const settled = await page.evaluate(() => window.settled);
        if (process.env.RESOURCES) {
          const packet = await page.evaluate(() => window.lastPacket);
          if (packet) console.log("popolamento", JSON.stringify(packet));
        }
        assert(settled > 0, "Population not applied after stroke");
        const after = await page.evaluate(
          (t) => window.measured.filter((v) => v >= t),
          samples.at(-1),
        );
        const first = after.slice(1).map((t, i) => +(t - after[i]).toFixed(2));
        console.log(
          "rilascio",
          JSON.stringify({
            newObjectsMs: +settled.toFixed(1),
            first: first.slice(0, 8),
            worst: Math.max(...first),
            over20: first.filter((t) => t > 20).length,
            frames: first.length,
            mainThreadMs: +(1000 * ((await tasks()) - busy - t)).toFixed(1),
          }),
        );
      }
      if (kind === "pan") await page.keyboard.up("Space");
      const intervals = samples
        .slice(1)
        .map((t, i) => t - samples[i])
        .sort((a, b) => a - b);
      const dt = samples.at(-1) - samples[0],
        frames = intervals.length;
      assert(frames > 12);
      console.log(
        label,
        JSON.stringify({
          fps: +((1000 * frames) / dt).toFixed(2),
          p95: +intervals[Math.floor(0.95 * frames)].toFixed(1),
          p99: +intervals[Math.floor(0.99 * frames)].toFixed(1),
          worst: +intervals.at(-1).toFixed(1),
          over20: intervals.filter((d) => d > 20).length,
          frames,
          mainThreadMs: +(1000 * busy).toFixed(1),
          preview: await page
            .locator("canvas")
            .evaluate((c) => [
              c.width,
              c.height,
              c.dataset.samples,
              c.dataset.tier,
              c.dataset.cadence,
              c.dataset.crowns,
              c.dataset.twigTriangles,
              c.dataset.closeShoots,
              c.dataset.margin,
              c.dataset.field,
            ]),
          boatMeters,
        }),
      );
      if (process.env.MIN_BOAT_METERS) {
        const minimum = Number(process.env.MIN_BOAT_METERS);
        assert(
          Number.isFinite(boatMeters) && boatMeters >= minimum,
          label +
            " · percorso effettivo " +
            boatMeters +
            " m, obiettivo " +
            minimum +
            " m",
        );
      }
      await footprint(label);
      if (process.env.DETAIL) {
        const seconds = new Array(Math.ceil(time / 1000)).fill(0);
        for (const t of samples) seconds[Math.floor((t - samples[0]) / 1000)]++;
        console.log(seconds.join(" "));
      }
      assert.deepEqual(errors, []);
    }
    const press = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    if (part === "zoom") {
      // Take the real saved camera outside the measurement window, in
      // this temporary browser's home scene. Verify motion, not input.
      const readLens = () =>
        page.evaluate(() => {
          window.dispatchEvent(new Event("pagehide"));
          const { eye, target } = JSON.parse(localStorage["isola.lab1.camera"]);
          return Math.hypot(...eye.map((v, i) => v - target[i]));
        });
      const start = await readLens();
      await run("avvicinamento", "zoom");
      await page.waitForTimeout(360);
      const end = await readLens();
      console.log("distanza", start, end);
      assert(end < start - 0.1, "La camera non si è avvicinata");
      assert.deepEqual(errors, []);
      return;
    }
    if (part === "follow") {
      assert.equal(preset.boatMode, 2, "Inseguimento con motore acceso");
      await page.locator('footer button[title="Barca"]').click();
      await press("Da vicino");
      await page.waitForFunction(() => {
        const c = document.querySelector("canvas");
        return c.vesselTravel > 0;
      });
      await run("inseguimento");
      return;
    }
    if (process.env.GARDEN) {
      await press("Giardino");
      await press(process.env.GARDEN);
      await run("giardino", "garden");
      const edits = await page.evaluate(
        () => JSON.parse(localStorage["isola.lab1"]).garden,
      );
      assert(edits.length >= 3, "Nessuna variazione del giardino");
      console.log(
        "piante",
        edits.length,
        await page.locator("canvas").getAttribute("data-ground"),
      );
      return;
    }
    if (!place) {
      if (!process.env.MACRO) await run("intero");
      await page.mouse.move(width * 0.54, height * 0.48);
      await page.mouse.wheel(0, -1510 * dpr);
    }
    if (part !== "edit" && part !== "brush")
      for (let i = 0; i < Number(process.env.REPEAT || 1); i++) {
        // A separate orbit avoids heating the GPU for a whole stationary
        // pass first. Keep the same warm-up and duration either way.
        if (process.env.ONLY_ORBIT !== "1")
          await run(place ? "luogo" : "dettaglio");
        await run("rotazione", "orbit");
        if (process.env.PAN) await run("spostamento", "pan");
      }
    if (process.env.MACRO || part === "camera") return;
    await press("Centra");
    if (place && part !== "brush") await run("intero");
    await press("Terreno");
    await press("Alza");
    await press("Chiudi");
    const strokes = Number(process.env.STROKES ?? 1);
    assert(Number.isInteger(strokes) && strokes > 0 && strokes <= 20);
    for (let i = 0; i < strokes; i++) await run("pennello", "brush");
    await page.waitForTimeout(600);
    const marks = await page.evaluate(async (direct) => {
      if (!direct) return JSON.parse(localStorage["isola.lab1"]).marks?.length;
      if (localStorage["isola.lab1"])
        throw Error("La prova ha cambiato l'originale");
      return new Promise((resolve, reject) => {
        const id = new URL(location.href).searchParams.get("progetto");
        if (!id) return reject(Error("Manca la copia del luogo"));
        const req = indexedDB.open("isola.luoghi");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const row = db.transaction("worlds").objectStore("worlds").get(id);
          row.onsuccess = () => {
            resolve(row.result?.state.marks.length);
            db.close();
          };
          row.onerror = () => reject(row.error);
        };
      });
    }, direct);
    assert(marks > (preset.marks?.length || 0) + 5, "Pennello non applicato");
    console.log("Impronte", marks);
    assert.deepEqual(errors, []);
  }, args);
} finally {
  await server.close();
}
