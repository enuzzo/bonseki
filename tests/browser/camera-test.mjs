import { preview } from "vite";
import { choose } from "./choice-test.mjs";
import { withChrome } from "../support/browser-test.mjs";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { strict as assert } from "node:assert";

// The browser owns its profile. Do not touch Isola's dev server or editor storage.
const dpr = Number(process.env.DPR || 1);
const urlPath = process.env.BUILD_DIR || "dist";
const width = 1376,
  height = 997;
import { caribbean as scene } from "../../src/places/camera-scene.mjs";
const server = await preview({
  build: { outDir: urlPath },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const page = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text().slice(-1100));
      }
    });
    await page.addInitScript((s) => {
      localStorage["isola.lab1"] = JSON.stringify(s);
      let seed = 991;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      // Sample the same phase of the sea for both builds. Let the browser
      // compose each frame normally, but supply a fixed-step clock for the
      // capture only. Real input and timing are in camera-perf.mjs.
      const request = window.requestAnimationFrame.bind(window);
      let frame = 0,
        last,
        live = false;
      const now = () => frame * (1000 / 60);
      performance.now = now;
      window.atPhoto = () => frame === 235;
      window.resumeScene = () => {
        live = true;
      };
      window.requestAnimationFrame = (cb) =>
        request((t) => {
          if (
            t !== last &&
            (frame < 235 || live) &&
            document.querySelector("#meter")
          ) {
            frame++;
            last = t;
          }
          cb(now());
        });
    }, scene);
    const tab = () => page.locator("aside button").nth(3).click();
    const press = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const setTilt = async (value) => {
      await tab();
      await page.locator("article input").first().fill(String(value));
      await press("Chiudi");
      await page.waitForTimeout(420);
    };
    const grab = async (label, delay = 330) => {
      await page.waitForTimeout(delay);
      assert.deepEqual(errors, []);
      const pic = await page.screenshot({
        path: join(out, label + ".png"),
        scale: "css",
      });
      assert(pic.byteLength > 70000);
      console.log(label);
    };
    const scroll = async (x, y, dy) => {
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, dy);
      await page.waitForTimeout(960);
    };
    const drag = async (dx, dy) => {
      await page.mouse.move(750, 410);
      await page.mouse.down();
      await page.mouse.move(750 + dx, 410 + dy, { steps: 9 });
      // Held still before letting go: this framing has to be exact.
      await page.waitForTimeout(80);
      await page.mouse.up();
      await page.waitForTimeout(160);
    };
    await page.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    await page.waitForFunction(
      () => document.querySelector("#meter")?.textContent,
      null,
      { timeout: 60000 },
    );
    console.log(
      await page.title(),
      await page.evaluate(() => {
        let c = document.querySelector("canvas");
        return [
          c.width,
          c.height,
          document.querySelector("#meter").textContent,
        ];
      }),
    );
    const old = (await page.title()).endsWith("08");
    // On the frozen scene measure the RMS luminance difference between
    // adjacent pixels in fixed CSS rectangles, at the actual render resolution.
    const patches = () =>
      page.evaluate(async () => {
        const c = document.querySelector("canvas"),
          gl = c.getContext("webgl2");
        const d = c.width / innerWidth;
        await new Promise(requestAnimationFrame);
        const values = {};
        const regions = {
          cabina: [485, 202, 140, 110],
          palma: [34, 224, 142, 201],
          riva: [904, 368, 150, 144],
          mare: [404, 93, 371, 96],
          vicino: [136, 673, 130, 118],
        };
        for (const [name, box] of Object.entries(regions)) {
          const [x, y, w, h] = box.map((a) => Math.round(a * d));
          const pixels = new Uint8Array(4 * w * h);
          gl.readPixels(
            x,
            c.height - y - h,
            w,
            h,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pixels,
          );
          let sum = 0;
          const light = (i) =>
            0.2126 * pixels[i] +
            0.7152 * pixels[i + 1] +
            0.0722 * pixels[i + 2];
          for (let i = 1; i < h; i++)
            for (let j = 1; j < w; j++) {
              const p = (j + w * i) * 4;
              sum +=
                (light(p) - light(p - 4)) ** 2 +
                (light(p) - light(p - 4 * w)) ** 2;
            }
          values[name] = +Math.sqrt(sum / (2 * (w - 1) * (h - 1))).toFixed(3);
        }
        return values;
      });
    if (!process.env.QUICK) await grab("insieme");
    const [dx, dy, u, v, mag] = (process.env.VIEW || "-16,-38,744,480,-1510")
      .split(",")
      .map(Number);
    await drag(dx, dy);
    await scroll(u, v, mag * dpr);
    await page.waitForFunction(() => window.atPhoto(), null, {
      timeout: 30000,
    });
    await grab("palme");
    const auto = await patches();
    await setTilt(0);
    await grab("palme-off");
    const off = await patches();
    function retained(lens) {
      return Object.fromEntries(
        Object.keys(lens).map((k) => [k, Math.round((100 * lens[k]) / off[k])]),
      );
    }
    console.table({ auto, off, percent: retained(auto) });
    assert(off.cabina > 2 && off.palma > 1, "Soggetti fuori campo");
    if (process.env.QUICK) return;
    await setTilt(56);
    await page.mouse.click(545, 250);
    await grab("tocco", 900);
    const spot = await patches();
    console.log("Contrasto relativo al tocco", retained(spot));
    const lock = () => page.locator("canvas").getAttribute("data-focus");
    if (!old) {
      assert.equal(await lock(), "spot");
      assert(retained(auto).cabina > 52 && retained(spot).cabina > 75);
      // Compare two real downloads. Snapshotting the default framebuffer
      // between RAFs is unreliable with preserveDrawingBuffer false, and
      // the export path forces a fresh reflection even on a frozen frame.
      const photo = async (label) => {
        const [file] = await Promise.all([
          page.waitForEvent("download"),
          press("Foto PNG"),
        ]);
        assert.equal(file.suggestedFilename(), "Isola-acqua.png");
        const path = join(out, label + ".png");
        await file.saveAs(path);
        const png = await readFile(path);
        assert(png.length > 120000, "Foto priva di dettaglio");
        return png;
      };
      const clean = await photo("originale");
      await page.keyboard.press("f");
      await page.locator(".focus-chip").waitFor();
      await grab("piano");
      const marked = await patches();
      assert.notDeepEqual(
        spot,
        marked,
        "La guida deve essere visibile sulla scena",
      );
      const result = await photo("senza-guida");
      assert(clean.equals(result), "Il salvataggio deve escludere la guida");
      console.log("OK · guida visibile, due foto identiche", clean.length);
      await drag(-52, 12);
      assert.equal(await lock(), "spot");
      await grab("piano-ruotato");
      await page.keyboard.press("Escape");
      await page.locator(".focus-chip").waitFor({ state: "hidden" });
      await drag(52, -12);
      await page.mouse.click(190, 735);
      await grab("sabbia", 870);
      const near = retained(await patches());
      console.log("Contrasto relativo in primo piano", near);
      assert(near.vicino > 70 && near.cabina < 70);
      await setTilt(0);
      await setTilt(56);
      assert.equal(await lock(), "spot");
      await tab();
      await press("Sblocca il fuoco");
      assert.equal(await lock(), "auto");
      await press("Chiudi");
      const waitFocus = (mode) =>
        page
          .locator('canvas[data-focus="' + mode + '"]')
          .waitFor({ timeout: 4000 });
      await page.mouse.click(545, 250);
      await waitFocus("spot");
      await page.mouse.click(610, 42);
      await waitFocus("auto");
      // A quick pair of real mouse taps can have two reads in flight.
      await page.mouse.click(610, 42);
      await page.mouse.click(545, 250);
      await waitFocus("spot");
      console.log("OK · cielo libero e ultimo tocco prioritario");
    }
    await page.evaluate(() => window.resumeScene());
    if (!old) {
      await scroll(545, 250, -170 * dpr);
      assert.equal(await lock(), "spot");
      await grab("blocco");
    }
    await press("Barca");
    await press("Da vicino");
    await page.waitForTimeout(900);
    await scroll(710, 405, -665);
    await grab("scafo");
    await tab();
    await grab("studio");
    await press("Ottica automatica");
    await press("Chiudi");
    await press("Centra");
    if (!old) {
      assert.equal(await lock(), "auto");
      await tab();
      await page.getByLabel("Basculaggio").fill("-3.5");
      await page.getByLabel("Diaframma").fill("4");
      await choose(page, "Contorni", "Leggeri");
      assert.equal(
        await page.locator("canvas").getAttribute("data-samples"),
        "0",
      );
      await choose(page, "Contorni", "Fini");
      assert.equal(
        await page.locator("canvas").getAttribute("data-samples"),
        "4",
      );
      await choose(page, "Contorni", "Automatici");
      await press("Zona nitida");
      const prefs = await page.evaluate(() =>
        JSON.parse(localStorage["isola.lab1"]),
      );
      assert.equal(prefs.autoSwing, false);
      assert.equal(prefs.swing, -3.5);
      assert.equal(prefs.iris, 4);
      await press("Ottica automatica");
      await press("Chiudi");
      await page.locator(".focus-chip").waitFor({ state: "hidden" });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (!old) {
      const touch = await page.context().newCDPSession(page);
      const send = (type, ...touchPoints) =>
        touch.send("Input.dispatchTouchEvent", { type, touchPoints });
      await send(
        "touchStart",
        { x: 140, y: 384, id: 1 },
        { x: 243, y: 402, id: 2 },
      );
      await send(
        "touchMove",
        { x: 49, y: 324, id: 1 },
        { x: 303, y: 450, id: 2 },
      );
      await send("touchEnd");
      assert.equal(
        await lock(),
        "auto",
        "Un pizzico non deve puntare il fuoco",
      );
      await send("touchStart", { x: 196, y: 417, id: 3 });
      await send("touchEnd");
      await page
        .locator('canvas[data-focus="spot"]')
        .waitFor({ timeout: 3500 });
      await press("Centra");
      await touch.detach();
    }
    await tab();
    await grab("telefono");
    await press("Chiudi");
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
