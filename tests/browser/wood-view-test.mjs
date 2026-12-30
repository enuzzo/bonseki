import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import assert from "node:assert/strict";
import { join } from "node:path";
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const page = await b.newPage({
      viewport: { width: 1376, height: 997 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    let workers = 0;
    page.on("worker", (w) => {
      if (w.url().includes("wood.worker")) workers++;
    });
    const key = "isola.lab1";
    await page.addInitScript((key) => {
      if (localStorage.getItem(key) === null)
        localStorage[key] = JSON.stringify({
          type: 4,
          bed: 4,
          landform: 4,
          depth: 4,
          relief: 6,
          boatMode: 0,
          seed: 1,
          hour: 15,
          theme: -1,
        });
      const make = URL.createObjectURL,
        drop = URL.revokeObjectURL;
      window.tables = new Set();
      URL.createObjectURL = (blob) => {
        const url = make.call(URL, blob);
        if (blob.type.startsWith("image/")) window.tables.add(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        window.tables.delete(url);
        return drop.call(URL, url);
      };
    }, key);
    const el = page.locator("canvas");
    const button = (name) => page.getByRole("button", { name, exact: true });
    const tab = () => page.locator("aside button").nth(3).click();
    async function check(id) {
      await page
        .locator(`[data-board="${id}"]`)
        .waitFor({ state: "attached", timeout: 14000 });
      await page.waitForTimeout(360);
      assert.equal(
        page.workers().filter((w) => w.url().includes("wood.worker")).length,
        0,
      );
      assert.equal(await page.evaluate(() => window.tables.size), 1);
      assert.equal(await el.count(), 1);
      assert.equal(
        await el.evaluate((c) => c.getContext("webgl2").getError()),
        0,
      );
      assert.deepEqual(errors, []);
    }
    async function shot(name) {
      await page.screenshot({ path: join(out, name + ".jpg"), quality: 96 });
    }
    await page.goto(
      `http://127.0.0.1:${server.httpServer.address().port}/?acqua`,
    );
    await check("7-0-0");
    const gen = await el.getAttribute("data-generation");
    await tab();
    const figure = page.getByRole("slider", { name: /Venatura/ });
    await figure.fill("25");
    await figure.press("ArrowRight");
    await page.waitForTimeout(410);
    assert.equal(
      await page
        .locator(".studioBoard")
        .evaluate((t) => getComputedStyle(t).opacity),
      "0.26",
    );
    assert.equal(workers, 1);
    await figure.fill("90");
    await button("Noce").click();
    await check("6-0-0");
    await tab();
    await page.waitForTimeout(445);
    await shot("noce");
    await tab();
    await choose(page, "Taglio", "Rigatino");
    await check("6-0-1");
    await button("Altra tavola").click();
    await page.waitForTimeout(100);
    assert(
      await page
        .locator(".studioBoard")
        .evaluate(
          (t) =>
            getComputedStyle(t).opacity !== "0" &&
            getComputedStyle(t).backgroundImage.includes("blob:"),
        ),
    );
    await button("Rovere").click();
    await check("7-1-1");
    assert.equal(await el.getAttribute("data-generation"), gen);
    await shot("scelta");
    await page.keyboard.press("Control+z");
    await check("6-1-1");
    await page.reload();
    await check("6-1-1");
    await page.setViewportSize({ width: 320, height: 650 });
    await tab();
    await button("Altra tavola").tap();
    await check("6-2-1");
    await shot("tocco");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await button("Predefinito ambiente").tap();
    await check("7-2-1");
    await button("Lino").tap();
    await page.waitForTimeout(460);
    assert.equal(await page.locator(".studioBoard").count(), 0);
    assert.equal(await page.evaluate(() => window.tables.size), 0);
    assert.equal(await figure.count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "OK · rovere e noce, due tagli, venatura sulla stessa immagine, cambio rapido, annulla, riapertura, tocco e rilascio del worker. Richieste totali",
      workers,
    );
  });
} finally {
  await server.close();
}
