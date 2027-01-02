import { preview } from "vite";
import assert from "node:assert/strict";
import { withChrome } from "../support/browser-test.mjs";
import { findPlace } from "../../src/places/places.mjs";

// Use a disposable origin. Editing a gallery place must create a project
// without modifying the desk, and a reload must rebuild its waterfall.
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser) => {
    const page = await browser.newPage({
      viewport: { width: 890, height: 610 },
      hasTouch: true,
    });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || /GL_INVALID|CONTEXT_LOST/.test(m.text()))
        errors.push(m.text().slice(-440));
    });
    const canvas = page.locator("canvas[data-ready]");
    const water = page.locator("aside button").first();
    const button = (name) => page.getByRole("button", { name, exact: true });
    const rate = page.getByRole("slider", { name: "Portata", exact: true });
    const ready = async () => {
      await page.waitForFunction(() => {
        const c = document.querySelector("canvas[data-ready]");
        // The brook of the island starts under a tall fall, which is not counted here.
        return (
          c?.dataset.cascade === "ready" && c.dataset.population === "ready"
        );
      });
      await page.locator(".openingView").waitFor({ state: "detached" });
      assert.equal(await canvas.getAttribute("data-boat"), "off");
      const moss = Number((await canvas.getAttribute("data-moss")) ?? NaN);
      assert(Number.isInteger(moss) && moss >= 0 && moss <= 48);
      assert.equal(
        await canvas.evaluate((c) => c.getContext("webgl2").getError()),
        0,
      );
      assert.deepEqual(errors, []);
    };
    const desk = JSON.stringify({ type: 0, seed: 371, boatMode: 0 });
    await page.addInitScript((s) => {
      localStorage["isola.lab1"] ??= s;
    }, desk);
    const url =
      "http://127.0.0.1:" +
      server.httpServer.address().port +
      "/?acqua&luogo=isola";
    await page.goto(url);
    await ready();
    const original = findPlace("isola").state.springs,
      n = original.length;
    assert(n > 0);
    await water.click();
    assert.equal(+(await rate.inputValue()), original[0][2]);
    await rate.press("ArrowRight");
    const changed = structuredClone(original);
    changed[0][2]++;
    await page.waitForURL(/progetto=/);
    const id = new URL(page.url()).searchParams.get("progetto");
    assert(id);

    // Wait for the debounced durable write. A label or a draft alone
    // cannot show whether undo and redo preserved both spring locations.
    async function saved(rates, movedFrom = null) {
      const end = Date.now() + 15000;
      do {
        const current = await page.evaluate(
          ({ id, rates, movedFrom }) =>
            new Promise((resolve, reject) => {
              const req = indexedDB.open("isola.luoghi");
              req.onerror = () => reject(req.error);
              req.onsuccess = () => {
                const db = req.result;
                const tx = db.transaction("worlds");
                const record = tx.objectStore("worlds").get(id);
                tx.onabort = () => reject(tx.error);
                tx.oncomplete = () => {
                  const s = record.result?.state?.springs;
                  resolve(
                    s?.length === rates.length &&
                      s.every((p, i) => p[2] === rates[i]) &&
                      (!movedFrom ||
                        s.at(-1)[0] !== movedFrom[0] ||
                        s.at(-1)[1] !== movedFrom[1]) &&
                      s,
                  );
                };
                db.close();
              };
            }),
          { id, rates, movedFrom },
        );
        if (current) {
          await ready();
          return current;
        }
        await page.waitForTimeout(100);
      } while (Date.now() < end);
      throw Error("Portate non salvate " + rates);
    }
    const rates = changed.map((v) => v[2]);
    assert.deepEqual(await saved(rates), changed);
    await button("Aggiungi sorgente").press("Enter");
    await button("Posa").press("ArrowRight");
    await button("Posa").press("Enter");
    const added = await saved([...rates, 1000]);
    assert.deepEqual(added.slice(0, n), changed);
    assert(added[n].slice(0, 2).every((v) => Math.abs(v) <= 38.4));
    await button("Sposta sorgente").press("Enter");
    await button("Posa").press("ArrowLeft");
    await button("Posa").press("Shift+ArrowUp");
    await button("Posa").press("Enter");
    const moved = await saved([...rates, 1000], added[n]);
    assert.deepEqual(moved.slice(0, n), changed);
    assert.notDeepEqual(moved[n], added[n]);
    await page.setViewportSize({ width: 375, height: 720 });
    await button("Rimuovi sorgente").tap();
    assert.deepEqual(await saved(rates), changed);
    await page.keyboard.press("Control+z");
    assert.deepEqual(await saved([...rates, 1000]), moved);
    await button("Ripeti").tap();
    assert.deepEqual(await saved(rates), changed);
    await page.reload();
    await ready();
    await water.tap();
    assert.equal(+(await rate.inputValue()), rates[0]);
    assert.deepEqual(await saved(rates), changed);
    assert.equal(await page.evaluate(() => localStorage["isola.lab1"]), desk);
    await page.goto(url);
    await ready();
    await water.tap();
    assert.equal(+(await rate.inputValue()), original[0][2]);
    console.log(
      "Isola · portata, posa, spostamento, tocco, annulla e ripeti, ruscello riaperto, originale e tavolo invariati",
    );
  });
} finally {
  await server.close();
}
