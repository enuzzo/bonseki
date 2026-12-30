import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { caribbean, cove } from "../../src/places/camera-scene.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";
// Separate profile, independent proof slot. The images here are visual
// evidence only. Frame pacing is measured in camera-perf, with no captures.
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const page = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: Number(process.env.DPR || 1),
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-1100));
    });
    await page.addInitScript(
      ({ key, config }) => {
        localStorage[key] = JSON.stringify(config);
        let seed = 991;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      },
      {
        key: cove.key,
        config: { ...caribbean, hour: 14, cloud: 10, weather: 0 },
      },
    );
    const show = async (label, delay = 540) => {
      await page.waitForTimeout(delay);
      assert.deepEqual(errors, []);
      const data = await page.screenshot({
        path: join(out, label + ".png"),
        scale: "css",
      });
      assert(data.byteLength > 90000);
      console.log(label);
    };
    const menu = (i) => page.locator("aside button").nth(i).click();
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const shut = () => button("Chiudi");
    const set = async (text, val) => {
      const elem = page
        .locator("article label")
        .filter({ hasText: text })
        .locator('input[type="range"]');
      await elem.fill(String(val));
      assert.equal(+(await elem.inputValue()), val);
    };
    const store = () =>
      page.evaluate((k) => JSON.parse(localStorage[k]), cove.key);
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
    await show("sole");
    if (!process.env.FAST) {
      await menu(1);
      await set("Vegetazione", 0);
      await shut();
      assert.equal((await store()).growth, 0);
      await show("sabbia");
      await button("Annulla");
      assert.equal((await store()).growth, 74);
      await menu(0);
      await set("Spuma di riva", 0);
      await shut();
      assert.equal((await store()).spume, 0);
      await show("senza-spuma");
      await menu(0);
      await set("Spuma di riva", 100);
      await shut();
      await show("spuma");
      await menu(0);
      await set("Spuma di riva", 60);
      await shut();
    }
    await menu(0);
    await choose(page, "Moto", "Specchio");
    await shut();
    await show("specchio");
    await menu(0);
    await button("Rifrazione");
    await shut();
    assert.equal((await store()).opticalDepth, false);
    await show("senza-rifrazione");
    await button("Annulla");
    assert.equal((await store()).opticalDepth, true);
    await menu(0);
    await choose(page, "Moto", "Brezza");
    await shut();
    await button("Barca");
    await button("Da vicino");
    await show("scafo", 1500);
    await menu(2);
    await button("Notte");
    await shut();
    await show("fari");
    await menu(2);
    await button("Tramonto");
    await shut();
    await button("Centra");
    await show("tramonto");
    const shade = () =>
      page
        .locator(".plinth")
        .evaluate((el) => Number(getComputedStyle(el).opacity));
    assert.equal(await shade(), 0.68);
    await menu(3);
    await set("Ombra della base", 0);
    await shut();
    assert.equal(await shade(), 0);
    await button("Annulla");
    assert.equal(await shade(), 0.68);
    if (process.env.FAST) return;
    await menu(0);
    await choose(page, "Ambiente", "Laguna");
    await shut();
    await show("laguna");
    await menu(0);
    await choose(page, "Ambiente", "Oceano");
    await choose(page, "Moto", "Burrasca");
    await shut();
    await show("burrasca");
    await menu(0);
    await choose(page, "Ambiente", "Fiume");
    await shut();
    await page.waitForFunction(
      () => document.querySelector("canvas").dataset.flow === "ready",
    );
    await show("fiume");
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
