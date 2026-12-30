import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { strict as assert } from "node:assert";
import { caribbean, cove } from "../../src/places/camera-scene.mjs";
import { choose } from "./choice-test.mjs";
import { join } from "node:path";
import { elevation } from "../../src/land/bathymetry.mjs";

// A diagnostic, never a benchmark. Inspect the GPU history immediately
// after its real production draw, without any debug-only shader branch.
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const page = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: 1,
    });
    const config = {
      ...caribbean,
      relief: 4,
      seed: 1,
      depth: 9,
      level: 0,
      strand: 65,
      hour: 14,
      weather: 0,
      cloud: 11,
    };
    const cells = [];
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const x = (i + 0.5) / 4 - 32,
          z = (j + 0.5) / 4 - 32;
        const h = elevation(config, x, z);
        if (h > 0.055 && h < 0.16) cells.push(i + j * 256);
      }
    const bad = [];
    page.on("pageerror", (e) => bad.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") bad.push(m.text().slice(-800));
    });
    await page.addInitScript(
      ({ key, config, cells }) => {
        localStorage[key] = JSON.stringify(config);
        const p = WebGL2RenderingContext.prototype,
          draw = p.drawElements;
        let target = null,
          n = 0,
          glBuffer,
          latest = -1;
        let states = Array.from(cells, () => ({
          peak: 0,
          drained: false,
          returns: false,
        }));
        window.wash = { readings: [], active: false, states };
        p.drawElements = function (...args) {
          const result = draw.apply(this, args);
          if (!window.wash.active || args[1] !== 6) return result;
          const gl = this,
            program = gl.getParameter(gl.CURRENT_PROGRAM);
          if (
            !target &&
            gl.getUniformLocation(program, "keep") !== null &&
            gl.getUniformLocation(program, "beach") !== null
          )
            target = program;
          if (!target || program !== target) return result;
          const t = performance.now();
          if (latest > 0 && t - latest < 92) return result;
          latest = t;
          glBuffer ??= new Float32Array(256 * 256 * 4);
          gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.FLOAT, glBuffer);
          let wet = 0,
            draining = 0,
            water = 0;
          for (let i = 0; i < cells.length; i++) {
            const instant = glBuffer[cells[i] * 4 + 2],
              soaked = glBuffer[cells[i] * 4 + 3];
            const point = states[i];
            point.peak = Math.max(instant, point.peak);
            if (instant > 0.78) {
              water++;
              if (point.drained) point.returns = true;
            }
            if (soaked > 0.5) wet++;
            if (instant < 0.27 && soaked > 0.58 && point.peak > 0.78) {
              point.drained = true;
              draining++;
            }
          }
          window.wash.readings.push([wet, draining, water]);
          n++;
          return result;
        };
      },
      { key: cove.key, config, cells },
    );
    await page.goto(
      "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua&scatto=caraibi",
    );
    await page.waitForFunction(
      () => document.querySelector("#meter")?.textContent,
      null,
      { timeout: 85000 },
    );
    assert.deepEqual(bad, []);
    await page.evaluate(() => (window.wash.active = true));
    await page.waitForFunction(() => window.wash.readings.length >= 63, null, {
      timeout: 30000,
    });
    const report = await page.evaluate(() => {
      window.wash.active = false;
      const { states, readings } = window.wash;
      return {
        cells: states.length,
        swept: states.filter((x) => x.peak > 0.78).length,
        drained: states.filter((x) => x.drained).length,
        returns: states.filter((x) => x.returns).length,
        water: [
          Math.min(...readings.map((x) => x[2])),
          Math.max(...readings.map((x) => x[2])),
        ],
      };
    });
    console.log("Risacca", report);
    assert(
      report.drained > 20 &&
        report.returns > 15 &&
        report.water[1] > report.water[0] + 30 &&
        report.water[1] < 0.77 * report.swept,
    );
    const menu = (i) => page.locator("aside button").nth(i).click();
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const picture = async (label) =>
      page.screenshot({
        path: join(out, label + ".png"),
        clip: { x: 367, y: 300, width: 837, height: 452 },
        scale: "css",
      });
    await picture("sponda");
    await menu(0);
    await choose(page, "Moto", "Burrasca");
    await button("Chiudi");
    await page.waitForTimeout(1400);
    await picture("onda");
    await page.waitForTimeout(1350);
    await picture("riflusso");
    await menu(0);
    await choose(page, "Moto", "Brezza");
    await button("Chiudi");
    await menu(1);
    const slider = page
      .locator("article label")
      .filter({ hasText: "Battigia" })
      .locator('input[type="range"]');
    await slider.fill("0");
    assert.equal(await slider.inputValue(), "0");
    await button("Chiudi");
    await button("Annulla");
    assert.equal(
      await page.evaluate((k) => JSON.parse(localStorage[k]).strand, cove.key),
      65,
    );
    await menu(0);
    await choose(page, "Moto", "Specchio");
    await button("Chiudi");
    await page.evaluate(() => {
      window.wash.readings.length = 0;
      window.wash.active = true;
    });
    await page.waitForFunction(() => window.wash.readings.length >= 5);
    const last = await page.evaluate(() => window.wash.readings.at(-1));
    assert.deepEqual(last, [0, 0, 0]);
    assert.deepEqual(bad, []);
    console.log(
      "OK · nuova onda, asciugatura, Annulla e azzeramento in Specchio",
    );
  });
} finally {
  await server.close();
}
