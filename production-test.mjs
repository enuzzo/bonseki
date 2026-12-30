import { choose } from "./choice-test.mjs";
// Independent check against the built app. No imported scene logic or saved user data.
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const out = await mkdtemp(join(tmpdir(), "isola-review-"));
let server, browser, guard;
try {
  server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  if (process.env.ISOLA_GPU_LIMIT) {
    const { watchGpu } = await import("./supporto/carico.mjs");
    guard = await watchGpu(Number(process.env.ISOLA_GPU_LIMIT), async () =>
      browser?.close(),
    );
  }
  browser = await chromium.launch({ channel: "chrome" });
  guard?.check();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(String(e));
    errors.push(String(e));
  });
  page.on("console", (m) => {
    if (m.type() === "error")
      console.error(m.text().slice(-800)) || errors.push(m.text().slice(-800));
  });
  // Count frames with real screen draws, excluding simulation render targets.
  await page.addInitScript(() => {
    let drew = false,
      onScreen = true;
    const gl = WebGL2RenderingContext.prototype;
    const bind = gl.bindFramebuffer;
    gl.bindFramebuffer = function (target, object) {
      if (target !== this.READ_FRAMEBUFFER) onScreen = object === null;
      return bind.call(this, target, object);
    };
    const draw = gl.drawElements;
    gl.drawElements = function (...args) {
      if (onScreen) drew = true;
      return draw.apply(this, args);
    };
    const timestamps = [];
    function next(t) {
      if (drew) {
        timestamps.push(t);
      }
      drew = false;
      requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
    window.sample = () => timestamps.slice();
  });
  const btn = (name) => page.getByRole("button", { name, exact: true }).click();
  const shot = async (name) => {
    const png = await page.screenshot({ path: join(out, name + ".png") });
    assert.ok(png.length > 40000, "Screenshot troppo piccolo: " + name);
  };
  const metrics = await page.context().newCDPSession(page);
  await metrics.send("Performance.enable");
  async function taskSeconds() {
    const report = await metrics.send("Performance.getMetrics");
    return report.metrics.find((m) => m.name === "TaskDuration").value;
  }
  async function bench(name) {
    await page.waitForTimeout(1400);
    const t0 = await taskSeconds();
    const start = await page.evaluate(() => window.sample().length);
    const extended = ["strettoia", "segui"].includes(name) && process.env.LONG;
    await page.waitForTimeout(
      Number(extended || process.env.DURATION || 12000),
    );
    const busy = (await taskSeconds()) - t0;
    const ts = await page.evaluate(
      (start) => window.sample().slice(start),
      start,
    );
    assert.ok(ts.length > 20, "Disegno interrotto");
    const intervals = ts
      .slice(1)
      .map((t, i) => t - ts[i])
      .sort((a, b) => a - b);
    const fps = (1000 * (ts.length - 1)) / (ts.at(-1) - ts[0]);
    console.log(name, {
      fps: +fps.toFixed(2),
      p95: intervals[Math.floor(intervals.length * 0.95)].toFixed(1),
      worst: intervals.at(-1).toFixed(1),
      frames: ts.length,
      mainThreadBusySeconds: +busy.toFixed(3),
    });
    await shot(name);
  }
  console.log(out);
  if (process.env.SET_ONLY === "1")
    await page.addInitScript((stages) => {
      if (!localStorage["isola.lab1"])
        localStorage["isola.lab1"] = JSON.stringify({
          type: 4,
          bed: 4,
          depth: 9.5,
          level: 0.3,
          islands: 2,
          relief: 4,
          density: 61,
          round: 75,
          tide: 3,
          current: 1.25,
          wind: 12,
          angle: 35,
          clarity: 42,
          hour: stages ? 14 : 18,
          theme: 8,
          cloud: stages ? 10 : 67,
          weather: stages ? 0 : 2,
          boatMode: 1,
        });
    }, process.env.STAGES_ONLY === "1");
  await page.goto(
    "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
  );
  await page.waitForFunction(() => window.sample().length > 12, undefined, {
    timeout: 90000,
  });
  if (process.env.SET_ONLY === "1") {
    assert.deepEqual(errors, []);
    console.log(
      await page.title(),
      await page.evaluate(() => {
        const g = document.querySelector("canvas").getContext("webgl2");
        return g.getParameter(
          g.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
        );
      }),
    );
    const ready = () =>
      page.waitForFunction(
        () => document.querySelector("canvas")?.dataset.flow === "ready",
        null,
        { timeout: 90000 },
      );
    await ready();
    if (process.env.STAGES_ONLY !== "1") {
      await bench("strettoia");
      await page.mouse.move(700, 402);
      await page.mouse.wheel(0, -1360);
      await page.waitForTimeout(1100);
      await shot("dolly");
      await btn("Barca");
      await btn("Da vicino");
      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, -650);
      await bench("macro");
      await page.waitForTimeout(760);
      await shot("rollio");
      await page.locator("aside button").nth(3).click();
      await page.locator("article input").nth(2).fill("-3");
      await shot("ottica");
      await btn("Ottica automatica");
      await btn("Chiudi");
      await btn("Barca");
      await choose(page, "Navigazione", "In moto");
      await btn("Da vicino");
      await bench("segui");
      assert.ok(
        !(await page.locator("#boat-note").allTextContents())
          .join("")
          .includes("interrotta"),
      );
      await btn("Centra");
      const saved = await page.evaluate(() =>
        JSON.parse(localStorage["isola.lab1"]),
      );
      await page.evaluate(
        (s) =>
          (localStorage["isola.lab1"] = JSON.stringify({
            ...s,
            weather: 0,
            hour: 14,
            cloud: 10,
            boatMode: 1,
            tide: 4,
          })),
        saved,
      );
      await page.reload();
      await page.waitForFunction(() => window.sample().length > 12, null, {
        timeout: 90000,
      });
      await ready();
      await bench("piena");
      await page.locator("aside button").nth(3).click();
      await page.locator("article input").first().fill("0");
      await btn("Chiudi");
      await page.waitForTimeout(360);
      await shot("senza-tilt");
      await page.locator("aside button").nth(3).click();
      await page.locator("article input").first().fill("56");
      await btn("Ottica automatica");
      await btn("Chiudi");
    }
    for (const [label, name] of [
      ["Magra", "magra"],
      ["Ordinaria", "ordinaria"],
      ["Piena", "acqua-alta"],
    ]) {
      await page.locator("aside button").first().click();
      await btn(label);
      await page
        .getByRole("button", { name: label, exact: true, pressed: true })
        .waitFor();
      if (name === "magra") await shot("regime");
      await btn("Chiudi");
      await ready();
      await bench(name);
      await page.mouse.move(700, 402);
      await page.mouse.wheel(0, -1360);
      await page.waitForTimeout(1400);
      await shot(name + "-greto");
      await page.waitForTimeout(420);
      await shot(name + "-greto2");
      await btn("Centra");
    }
    assert.deepEqual(errors, []);
    console.log("OK");
  } else if (process.env.WATER_ONLY === "1") {
    const tab = (i) => page.locator("aside button").nth(i).click();
    const setSea = async (env, motion) => {
      await tab(0);
      await choose(page, "Ambiente", env);
      await choose(page, "Moto", motion);
      await btn("Chiudi");
    };
    await bench("caraibi");
    await btn("Barca");
    await btn("Da vicino");
    await page.mouse.move(640, 420);
    await page.mouse.wheel(0, -920);
    await bench("pilotina");
    await tab(2);
    await btn("Notte");
    await btn("Chiudi");
    await page.waitForTimeout(500);
    await shot("notte");
    await tab(2);
    await page.locator("article input").first().fill("15");
    await btn("Chiudi");
    await btn("Centra");
    await setSea("Oceano", "Onda lunga");
    await bench("onda");
    await setSea("Oceano", "Burrasca");
    await bench("burrasca");
    await tab(2);
    await choose(page, "Meteo", "Pioggia");
    await btn("Chiudi");
    await bench("pioggia");
    await tab(2);
    await choose(page, "Meteo", "Sereno");
    await btn("Chiudi");
    await setSea("Fiume", "Onda lunga");
    await bench("fiume");
    await setSea("Fiume", "Burrasca");
    await bench("rapide");
    await btn("Barca");
    await choose(page, "Navigazione", "In moto");
    await btn("Da vicino");
    await bench("moto");
    assert.deepEqual(errors, []);
    console.log("OK");
  } else if (process.env.FOLLOW_ONLY === "1") {
    await btn("Barca");
    await choose(page, 0, 2);
    await btn("Da vicino");
    await bench("inseguimento");
    assert.deepEqual(errors, []);
  } else {
    await bench("rada");
    await page.locator("aside button").nth(3).click();
    const tilt = page.locator("article input").first();
    const switchStart = await page.evaluate(() => window.sample().length - 1);
    await tilt.fill("0");
    await btn("Chiudi");
    await page.waitForTimeout(1200);
    const delta = await page.evaluate(
      (i) => window.sample().slice(i),
      switchStart,
    );
    console.log(
      "tilt-off, intervallo massimo (ms)",
      Math.max(...delta.slice(1).map((t, i) => t - delta[i])).toFixed(1),
    );
    await shot("fuoco");
    await page.locator("aside button").nth(3).click();
    await tilt.fill("56");
    await btn("Chiudi");

    await btn("Barca");
    await choose(page, 0, 2);
    await btn("Barca");
    await bench("navigazione");
    await btn("Barca");
    await btn("Da vicino");
    await bench("inseguimento");
    await page.locator("aside button").nth(2).click();
    await btn("Notte");
    await choose(page, 0, 3);
    await btn("Chiudi");
    await bench("burrasca");
    await btn("Centra");
    await btn("Barca");
    await choose(page, 0, 0);
    await btn("Barca");
    await page.locator("aside button").first().click();
    await choose(page, 0, 4);
    await btn("Chiudi");
    await page.waitForTimeout(1400);
    await shot("foce");
    await page.locator("aside button").first().click();
    await choose(page, 0, 3);
    await btn("Chiudi");
    await page.locator("aside button").nth(2).click();
    await choose(page, 0, 0);
    await btn("Alba");
    await btn("Chiudi");
    await bench("alba");
    await page.locator("aside button").first().click();
    await choose(page, 0, 1);
    await btn("Chiudi");
    await page.locator("aside button").nth(2).click();
    await btn("Tramonto");
    await btn("Chiudi");
    await bench("laguna");
    const photo = page.waitForEvent("download");

    await btn("Foto PNG");
    assert.equal(await (await photo).failure(), null);
    assert.deepEqual(errors, []);
    console.log("OK");
  }
} finally {
  try {
    await browser?.close();
  } finally {
    try {
      await guard?.();
    } finally {
      try {
        await server?.close();
      } finally {
        if (process.env.KEEP_SHOTS !== "1")
          await rm(out, { recursive: true, force: true });
      }
    }
  }
}
