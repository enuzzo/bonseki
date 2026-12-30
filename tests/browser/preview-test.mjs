import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
// Exercise the emergency path without heating the machine intentionally.
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b) => {
    const p = await b.newPage({
      viewport: { width: 886, height: 610 },
      deviceScaleFactor: 2,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addInitScript((sparse) => {
      let offset = 0,
        step = -1;
      const now = performance.now.bind(performance);
      let virtual = 0;
      performance.now = () => (sparse ? virtual : now() + offset);
      const raf = window.requestAnimationFrame.bind(window);
      window.stepFrame = (delay) => {
        step = delay;
      };
      window.requestAnimationFrame = (cb) =>
        raf(function run(t) {
          if (sparse && t !== window.tick && t - window.tick < 54)
            return raf(run);
          if (t !== window.tick) {
            window.tick = t;
            offset += Math.max(0, step);
            virtual += 1000 / 60 + Math.max(0, step);
          }
          cb(sparse ? virtual : t + offset);
        });
      const gl = WebGL2RenderingContext.prototype;
      const original = gl.drawElements;
      window.issued = 0;
      gl.drawElements = function (...args) {
        window.issued++;
        return original.apply(this, args);
      };
    }, !!process.env.SPARSE);
    await p.goto(
      "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua&luogo=ciliegi",
    );
    const ready = () => p.waitForSelector("canvas[data-ready]");
    await ready();
    const c = p.locator("canvas");
    const note = async () =>
      c.evaluate((e) => [
        e.width,
        e.height,
        e.dataset.samples,
        e.dataset.preview,
        e.dataset.tier,
        Number(e.dataset.generation),
      ]);
    const status = async (name) => {
      const a = await note();
      console.log(name, a);
      return a;
    };
    const initial = await status("originale");
    assert.deepEqual(initial.slice(0, 5), [1329, 915, "4", "0", "0"]);
    await p.waitForTimeout(700);
    console.log(
      "Ultimo campione GPU (ms)",
      await c.getAttribute("data-gpu-ms"),
    );
    await p.evaluate(() => window.stepFrame(149));
    await p.waitForSelector('canvas[data-tier="4"]');
    await p.evaluate(() => window.stepFrame(-1));
    const slow = await status("6 Hz simulati");
    assert(slow[0] < initial[0]);
    assert.equal(slow[2], "0");
    assert.equal(slow[5], initial[5]);
    const hidden = await p.evaluate(async () => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      const n = window.issued;
      await new Promise((resolve) => setTimeout(resolve, 300));
      const d = window.issued - n;
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
      return d;
    });
    assert.equal(hidden, 0);
    await p.evaluate(() => {
      Object.defineProperty(document, "hasFocus", {
        configurable: true,
        value: () => false,
      });
      window.stepFrame(1450);
    });
    await p.waitForSelector('canvas[data-cadence="15"]', { timeout: 3500 });
    await p.evaluate(() => {
      delete document.hasFocus;
      window.stepFrame(-1);
      window.dispatchEvent(new Event("focus"));
    });
    await p.waitForSelector('canvas[data-cadence="0"]', { timeout: 8500 });
    console.log("Secondo piano 15 fps, gesto di ritorno senza limite");
    const panel = p.locator("aside button").nth(3);
    await panel.click();
    await choose(p, "Anteprima", "Leggera");
    const lite = await status("leggera");
    assert.deepEqual(lite, [886, 610, "0", "2", "3", initial[5]]);
    await panel.click();
    const download = p.waitForEvent("download");
    await p.getByRole("button", { name: "Foto PNG" }).click();
    const png = await readFile(await (await download).path());
    const dims = [png.readUInt32BE(16), png.readUInt32BE(20)];
    console.log("Foto PNG", dims);
    assert.deepEqual(dims, initial.slice(0, 2));
    await p.waitForSelector('canvas[data-tier="3"]');
    assert.deepEqual(await note(), lite);
    await p.reload();
    await ready();
    assert.deepEqual((await note()).slice(0, 5), lite.slice(0, 5));
    await p.setViewportSize({ width: 375, height: 720 });
    await panel.tap();
    await choose(p, "Anteprima", "Integrale");
    const max = await status("integrale touch");
    assert.deepEqual(max.slice(0, 2), [562, 1080]);
    assert.equal(max[3], "1");
    assert.equal(
      await p.evaluate(() => localStorage.getItem("isola.lab1")),
      null,
    );
    assert(new URL(p.url()).searchParams.has("luogo"));
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
