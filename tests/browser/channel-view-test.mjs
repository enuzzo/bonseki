import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { cove } from "../../src/places/camera-scene.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";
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
      if (m.type() === "error") {
        console.error(m.text().slice(-1100));
        errors.push(m.text());
      }
    });
    await page.addInitScript((key) => {
      localStorage[key] = JSON.stringify({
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
      });
    }, cove.key);
    const show = async (label, ms = 430) => {
      await page.waitForTimeout(ms);
      assert.deepEqual(errors, []);
      const pic = await page.screenshot({
        path: join(out, label + ".jpg"),
        quality: 95,
        scale: "css",
      });
      assert(pic.byteLength > 70000);
      console.log(label);
      return pic;
    };
    const panel = () => page.locator("aside button").first().click();
    const press = (n) =>
      page.getByRole("button", { name: n, exact: true }).click();
    const close = () => press("Chiudi");
    const reveal = async (name) => {
      await page.getByTitle("Rivela").click();
      await page
        .locator(".revealBody")
        .getByRole("button", { name, exact: true })
        .click();
      await page.waitForTimeout(410);
    };
    const water = async () => {
      await page.waitForFunction(
        () => document.querySelector("canvas")?.dataset.flow === "ready",
        null,
        { timeout: 35000 },
      );
      const data = await page
        .locator("canvas")
        .evaluate((c) => [c.dataset.wakes, c.dataset.wakeCells].map(Number));
      console.log(...data);
      if (!process.env.OLD) assert(data.every((n) => n > 1));
    };
    await page.goto(
      "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua&scatto=caraibi",
    );
    await page.waitForSelector("#meter", { timeout: 30000 });
    await water();
    for (const which of ["Ordinaria", "Magra", "Piena"]) {
      if (which !== "Ordinaria") {
        await panel();
        await press(which);
        await close();
        await water();
      }
      await show(which, 900);
      if (process.env.OLD) continue;
      if (which === "Ordinaria") {
        await panel();
        const slider = page.getByRole("slider", { name: /Vortici/ });
        await slider.fill("0");
        await close();
        await reveal("Flusso");
        await show("liscio");
        await panel();
        await slider.fill("100");
        await close();
        const a = await show("turbine");
        const b = await show("turbine-2", 290);
        assert(!a.equals(b));
        await press("Annulla");
        assert.equal(
          await page.evaluate(
            (k) => JSON.parse(localStorage[k]).vortices,
            cove.key,
          ),
          0,
        );
        await press("Annulla");
        assert.equal(
          await page.evaluate(
            (k) => JSON.parse(localStorage[k]).vortices,
            cove.key,
          ),
          74,
        );
      } else {
        await reveal("Flusso");
        await show(which + "-flusso");
      }
      await reveal("Mare");
    }
    if (process.env.OLD) return;
    await press("Centra");
    await panel();
    await press("Ordinaria");
    await close();
    await water();
    await reveal("Flusso");
    await show("insieme");
    if (process.env.BRUSH !== "0") {
      await reveal("Mare");
      await press("Terreno");
      await press("Scava");
      await close();
      await page.mouse.move(655, 510);
      await page.mouse.down();
      await page.mouse.move(756, 511, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(650);
      await water();
      assert(
        await page.evaluate(
          (k) => JSON.parse(localStorage[k]).marks.length > 0,
          cove.key,
        ),
      );
      await press("Ruota");
    }
    await panel();
    await choose(page, "Ambiente", "Oceano");
    await close();
    await reveal("Creste");
    const a = await show("creste"),
      b = await show("creste-2", 310);
    assert(!a.equals(b));
    await reveal("Mare");
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
