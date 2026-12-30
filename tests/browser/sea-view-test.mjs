import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { cove, caribbean } from "../../src/places/camera-scene.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";

// Same clock, view and weather across builds. Freezing time here only is
// deliberate. Never use these screenshots to report frame pacing.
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
    // Exclude the FPS label when running a deliberately stepped clock.
    await page.addInitScript(() =>
      document.addEventListener("DOMContentLoaded", () => {
        const css = document.createElement("style");
        css.textContent = "#meter{visibility:hidden!important}";
        document.head.append(css);
      }),
    );
    await page.addInitScript(
      ({ key, config }) => {
        localStorage[key] = JSON.stringify(config);
        let seed = 991;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        let frame = 0,
          to = 108,
          prev;
        const now = () => (frame * 1000) / 40;
        const raf = requestAnimationFrame.bind(window);
        performance.now = now;
        window.requestAnimationFrame = (cb) =>
          raf((t) => {
            if (prev !== t && frame < to && document.querySelector("#meter"))
              frame++;
            prev = t;
            cb(now());
          });
        window.jump = (frames) => (to += frames);
        window.ready = () => frame >= to;
      },
      {
        key: cove.key,
        config: {
          ...caribbean,
          hour: 14,
          weather: 0,
          cloud: 11,
          tide: 4,
          wind: 19,
        },
      },
    );
    const wait = async (n) => {
      if (n) await page.evaluate((n) => window.jump(n), n);
      await page.waitForFunction(() => window.ready(), null, {
        timeout: 85000,
      });
    };
    const show = async (label, frames) => {
      await wait(frames);
      await page.waitForTimeout(120);
      assert.deepEqual(errors, []);
      const data = await page.screenshot({
        path: join(out, label + ".jpg"),
        type: "jpeg",
        quality: 95,
        scale: "css",
      });
      assert(data.length > 55000);
      console.log(label);
    };
    const chooseMenu = (i) => page.locator("aside button").nth(i).click();
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const done = async () => {
      await button("Chiudi");
      await page.waitForTimeout(380);
    };
    await page.goto(
      "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua&scatto=caraibi",
    );
    await show("cala", 0);
    if (!process.env.FAST) await show("risacca", 44);
    await chooseMenu(0);
    await choose(page, "Ambiente", "Oceano");
    await choose(page, "Moto", "Burrasca");
    await done();
    await show("mare", 82);
    if (!process.env.FAST) await show("mare-2", 46);
    await button("Centra");
    await show("largo", 58);
    await chooseMenu(2);
    await button("Tramonto");
    await done();
    await show("ambra", 34);
    if (!process.env.FAST) {
      await chooseMenu(0);
      await choose(page, "Moto", "Onda lunga");
      await done();
      await show("lunga", 85);
      await chooseMenu(0);
      const slider = page.getByRole("slider", { name: /Altezza onde/ });
      if (!process.env.OLD) {
        await slider.fill("50");
        await done();
        await show("meta", 39);
        assert.equal(
          await page.evaluate(
            (k) => JSON.parse(localStorage[k]).waveHeight,
            cove.key,
          ),
          50,
        );
        await button("Annulla");
        assert.equal(
          await page.evaluate(
            (k) => JSON.parse(localStorage[k]).waveHeight,
            cove.key,
          ),
          100,
        );
      }
    }
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
