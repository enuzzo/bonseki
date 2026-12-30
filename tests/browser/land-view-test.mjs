import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { cove } from "../../src/places/camera-scene.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";

const { env } = process;
const scene = {
  seed: 1,
  hour: 14,
  cloud: 8,
  weather: 0,
  edges: 0,
  wind: 4,
  tide: 2,
  boatMode: 1,
  tilt: 47,
};
const river = {
  type: 4,
  bed: 4,
  depth: 4,
  level: 0,
  current: 1.25,
  clarity: 58,
  tilt: 26,
  boatMode: 0,
};
const cliff = { type: 2, bed: 2, relief: 8.5, depth: 13, seed: 5, tide: 3 };
const shots = {
  sabbia: {},
  greto: river,
  taglio: { ...river, seed: 7, relief: 8 },
  lago: { type: 3, bed: 3, seed: 7, relief: 7, depth: 13, theme: 3 },
  costa: cliff,
  falesie: { ...cliff, landform: 1, relief: 9 },
  crinale: { type: 3, bed: 3, depth: 12, theme: 3, landform: 2, relief: 11.5 },
  baia: { type: 0, bed: 1, landform: 3, relief: 5.5 },
  valle: { ...river, landform: 4, relief: 6 },
  aceri: {
    ...river,
    treeKind: 3,
    treeSize: 110,
    hour: 16,
    seed: 9,
    theme: 5,
    tilt: 21,
    growth: 60,
  },
  ciliegi: {
    ...river,
    treeKind: 4,
    treeSize: 105,
    hour: 14,
    theme: 9,
    tilt: 21,
    growth: 54,
  },
  sera: { ...river, hour: 17, seed: 4 },
  sole: { hour: 10, seed: 2, relief: 3, tilt: 13 },
  rocce: { ...cliff, seed: 4, tilt: 6, cloud: 38 },
  neve: { type: 3, bed: 3, weather: 5, cloud: 87, seed: 19 },
};
const server = await preview({
  build: { outDir: env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const page = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: Number(env.DPR || 1),
    });
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "warning" && m.text().includes("GL_INVALID"))
        errors.push(m.text());
    });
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
    // Fixed-step time and state for image comparisons. Timing lives in camera-perf.
    await page.addInitScript(
      ({ key, shots, scene, patch }) => {
        const name = new URLSearchParams(location.search).get("prova");
        localStorage[key] = JSON.stringify({
          ...scene,
          ...shots[name],
          ...patch,
        });
        let seed = 991;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        let frame = 0,
          stop = 44,
          last;
        const request = requestAnimationFrame.bind(window);
        const now = () => (frame * 1000) / 60;
        performance.now = now;
        window.requestAnimationFrame = (cb) =>
          request((t) => {
            if (
              last !== t &&
              frame < stop &&
              document.querySelector("#meter")
            ) {
              last = t;
              frame++;
            }
            cb(now());
          });
        window.readyLand = () => frame === stop;
        window.tick = (count = 40) => {
          stop += count;
        };
      },
      { key: cove.key, shots, scene, patch: JSON.parse(env.PATCH || "{}") },
    );
    const press = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const snap = async (label) => {
      await page.waitForTimeout(360);
      assert.deepEqual(errors, []);
      const data = await page.screenshot({
        path: join(out, label + ".jpg"),
        quality: 96,
        scale: "css",
      });
      assert(data.byteLength > 48000, label);
      console.log(label, data.byteLength);
    };
    const rotate = async (dx, dy) => {
      await page.mouse.move(602, 483);
      await page.mouse.down();
      await page.mouse.move(602 + dx, 483 + dy, { steps: 6 });
      await page.mouse.up();
    };
    const zoom = async (x, y, dy) => {
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, dy);
      await page.evaluate(() => window.tick());
      await page.waitForFunction(() => window.readyLand());
    };
    const names = env.VIEWS?.split(",") || Object.keys(shots);
    for (const name of names) {
      assert(Object.hasOwn(shots, name));
      await page.goto(
        "http://127.0.0.1:" +
          server.httpServer.address().port +
          "/?acqua&scatto=caraibi&prova=" +
          name,
      );
      await page.waitForFunction(
        () =>
          window.readyLand?.() &&
          document.querySelector("canvas")?.dataset.flow !== "pending",
        null,
        { timeout: 35000 },
      );
      assert.equal(
        await page.evaluate(() =>
          new URLSearchParams(location.search).get("prova"),
        ),
        name,
      );
      assert.equal(
        await page.locator("canvas").getAttribute("data-flow"),
        shots[name].type === 4 ? "ready" : "off",
      );
      await page.keyboard.press("h");
      assert.equal(
        await page
          .locator("canvas")
          .evaluate((el) => el.getContext("webgl2").getError()),
        0,
        "errore GL al primo fotogramma",
      );
      console.log(
        "alberi",
        await page.locator("canvas").getAttribute("data-trees"),
        "erbe",
        await page.locator("canvas").getAttribute("data-ground"),
        "blocchi",
        await page.locator("canvas").getAttribute("data-outcrops"),
      );
      if (name !== "taglio") await snap(name);
      if (
        ["sabbia", "greto", "aceri", "ciliegi"].includes(name) &&
        env.DETAIL !== "0"
      ) {
        await page.mouse.click(1086, 422);
        await zoom(1138, 477, -930);
        await snap(name + "-macro");
      }
      if (
        [
          "taglio",
          "lago",
          "costa",
          "aceri",
          "ciliegi",
          "falesie",
          "crinale",
          "baia",
          "valle",
        ].includes(name)
      ) {
        await page.keyboard.press("h");
        await press("Centra");
        await page.keyboard.press("h");
        await snap(name + "-intero");
        if (env.FOREST && name !== "taglio") {
          const [x, y, amount] = env.FOREST.split(",").map(Number);
          await page.mouse.click(x, y);
          await zoom(x, y, amount || -1400);
          await snap(name + "-chioma");
          await page.keyboard.press("h");
          await press("Centra");
          await page.keyboard.press("h");
        }
        await rotate(16, -43);
        // One drag of height/4 is a quarter turn in OrbitControls.
        for (let i = 0; i < (name === "taglio" ? 4 : 1); i++) {
          if (i) await rotate(249.25, 0);
          await snap(name + "-" + i);
        }
        if (name === "taglio") {
          await zoom(1016, 635, -1230);
          await snap(name + "-macro");
        }
      }
    }
    if (env.CONTROLS === "1") {
      const current = () =>
        page.evaluate((k) => JSON.parse(localStorage[k]), cove.key);
      const side = names.at(-1) === "taglio";
      const pixels = async (a, b) =>
        page.evaluate(
          async ([x, y]) => {
            const load = async (b) => {
              const image = await createImageBitmap(
                await (await fetch("data:image/png;base64," + b)).blob(),
              );
              const cv = new OffscreenCanvas(image.width, image.height);
              const ctx = cv.getContext("2d");
              ctx.drawImage(image, 0, 0);
              image.close();
              return ctx.getImageData(0, 0, cv.width, cv.height).data;
            };
            const before = await load(x),
              after = await load(y);
            let max = 0,
              changed = 0,
              sum = 0;
            for (let i = 0; i < before.length; i += 4) {
              const d = Math.max(
                Math.abs(before[i] - after[i]),
                Math.abs(before[i + 1] - after[i + 1]),
                Math.abs(before[i + 2] - after[i + 2]),
              );
              max = Math.max(max, d);
              if (d > 0) changed++;
              sum += d;
            }
            return { changed, max, sum };
          },
          [a.toString("base64"), b.toString("base64")],
        );
      const tile = async () => {
        await page.waitForTimeout(500);
        await page.waitForFunction(
          () => document.querySelector("canvas").dataset.coast !== "pending",
        );
        return page.screenshot({
          clip: side
            ? { x: 196, y: 420, width: 986, height: 460 }
            : { x: 684, y: 222, width: 651, height: 413 },
        });
      };
      for (const [menu, label, key, nominal, value = 0] of names.at(-1) ===
      "falesie"
        ? [
            [1, /Affioramenti/, "rockiness", 64],
            [1, /Dislivello/, "relief", 9, 5],
          ]
        : side
          ? [
              [3, /Spessore terra/, "slice", 1.6, 4.7],
              [1, /Grana/, "grain", 68],
            ]
          : [
              [3, /Ombre vicine/, "contact", 82],
              [1, /Grana/, "grain", 68],
            ]) {
        // The wet film is intentionally reinitialised on a new height map.
        // Compare geometry in the dry inspection view with no fluid history.
        if (key === "relief") {
          await page.keyboard.press("h");
          await page.getByTitle("Rivela").click();
          await page
            .locator(".revealBody")
            .getByRole("button", { name: "Fondale", exact: true })
            .click();
          await page.keyboard.press("h");
        }
        const full = await tile();
        await page.keyboard.press("h");
        await page.locator("aside button").nth(menu).click();
        const option = page.getByRole("slider", { name: label });
        await option.fill(String(value));
        await press("Chiudi");
        await page.keyboard.press("h");
        const flat = await tile();
        assert(!flat.equals(full), key + " must change visible pixels");
        assert.equal((await current())[key], value);
        await page.keyboard.press("h");
        await press("Annulla");
        await page.keyboard.press("h");
        assert.equal((await current())[key], nominal);
        const back = await tile();
        const delta = await pixels(full, flat);
        const restored = await pixels(full, back);
        console.log(key, delta, "after undo", restored);
        assert(delta.changed > 800, key + " visible");
        // Some MSAA resolves round to an adjacent 8-bit value. Log every
        // change and reject any material difference on the fixed clock.
        assert(restored.changed < 15 && restored.max <= 1, "restored pixels");
      }
    }
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
