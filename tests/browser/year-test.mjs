import { preview } from "vite";
import { strict as assert } from "node:assert";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { join } from "node:path";
import { home } from "../../src/streets/lot.mjs";
import { cove } from "../../src/places/camera-scene.mjs";
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const p = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: 1,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /GL_INVALID/.test(m.text()))
        errors.push(m.text().slice(-1000));
    });
    await p.addInitScript(
      ({ key, house }) => {
        localStorage[key] ??= JSON.stringify({
          seed: 6,
          type: 3,
          bed: 3,
          boatMode: 0,
          tide: 0,
          wind: 0,
          tilt: 0,
          weather: 0,
          cloud: 9,
          hour: 14,
          depth: 5,
          relief: 5,
          treeKind: 4,
          growth: 49,
          treeSize: 84,
          marks: [
            [-1, -5.5, 12, 0, 4, 0.98, 0.46, 1.16],
            [-6, -1, 8.5, 0, 4, 0.63, 0.52, 1.63],
            [5, -1, 8, 0, 4, 0.71, 0.63, 1.1],
          ],
          houses: [house],
        });
        let now = 2100,
          seed = 897244;
        performance.now = () => now;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => raf(() => cb(now));
        const frames = new Map();
        // A stable clock isolates the changing leaf/flake field from the same
        // season without it. Sample the scene itself, beneath the HTML panels.
        window.measure = async (t, slot, ref) => {
          now = t;
          const el = document.querySelector("canvas");
          const gl = el.getContext("webgl2");
          await new Promise((resolve) => raf(() => raf(resolve)));
          const bytes = new Uint8Array(1376 * 997 * 4);
          gl.readPixels(0, 0, 1376, 997, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
          const prior = frames.get(ref);
          if (slot) frames.set(slot, bytes);
          let different = 0,
            light = 0,
            ink = 0,
            acc = 0;
          const mask = new Uint8Array(1376 * 997);
          for (let i = 0; i < bytes.length; i += 4) {
            if (bytes[i + 3] < 120) continue;
            ink++;
            if (bytes[i] > 179 && bytes[i + 1] > 169 && bytes[i + 2] > 169)
              light++;
            if (!prior) continue;
            const diff = Math.max(
              Math.abs(bytes[i] - prior[i]),
              Math.abs(bytes[i + 1] - prior[i + 1]),
              Math.abs(bytes[i + 2] - prior[i + 2]),
            );
            if (diff > 7) {
              different++;
              mask[i >> 2] = 1;
            }
            acc += diff;
          }
          if (ref && slot) frames.set(slot + "-mask", mask);
          const old = frames.get("calma-mask");
          let moved = 0;
          if (old)
            for (let i = 0; i < mask.length; i++)
              if (mask[i] !== old[i]) moved++;
          return {
            moved,
            different,
            light,
            ink,
            acc,
            gl: gl.getError(),
            petals: +(el.dataset.petals || 0),
            trees: +el.dataset.trees,
            generation: +el.dataset.generation,
          };
        };
      },
      {
        key: cove.key,
        house: home({
          id: 1,
          x: -0.85,
          z: -6,
          w: 8,
          d: 6.5,
          angle: 213,
          variant: 3,
          style: 1,
          floors: 2,
        }),
      },
    );
    const report = async (t, name, ref) => {
      await p.waitForTimeout(140);
      assert.deepEqual(errors, []);
      const m = await p.evaluate(
        ([t, name, ref]) => window.measure(t, name, ref),
        [t, name, ref],
      );
      console.log(
        name ?? ref,
        m.different,
        m.light,
        m.petals,
        m.trees,
        m.generation,
      );
      assert.equal(m.gl, 0);
      assert(m.ink > 340000, "Scena vuota");
      return m;
    };
    const state = () =>
      p.evaluate((key) => JSON.parse(localStorage[key]), cove.key);
    const sliders = (name, n) =>
      p.getByRole("slider", { name }).fill(String(n));
    const season = (name) => choose(p, "Stagione", name);
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const shot = async (label) => {
      if (process.env.KEEP_SHOTS === "1") {
        await p.waitForTimeout(340);
        await p.screenshot({ path: join(out, label + ".jpg"), quality: 95 });
      }
    };
    const ready = async () => {
      await p.waitForFunction(
        () => document.querySelector("canvas")?.dataset.population === "ready",
      );
      await p.waitForTimeout(410);
      assert.deepEqual(errors, []);
    };
    await p.goto(
      "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua&scatto=caraibi",
    );
    await ready();
    const start = await report(2000, "base");
    await p.locator("aside button").nth(2).click();
    await season("Primavera");
    const spring = await report(2030, "fiori", "base");
    assert(spring.petals > 200 && spring.trees === start.trees);
    await sliders(/Petali/, 0);
    const plain = await report(2030, "calma", "fiori");
    assert.equal(plain.petals, 0);
    assert(plain.different > 48);
    // The water animates even at Beaufort zero. Isolate two temporal
    // mattes of the effect against their own, time-matched negatives.
    const quiet = await report(2030, null, "calma");
    assert(quiet.different < 25);
    await report(2950, "seconda");
    await button("Annulla");
    const moved = await report(2950, null, "seconda");
    console.log("Differenza tra le due maschere", moved.moved);
    assert(
      moved.different > 60 &&
        moved.moved > 70 &&
        moved.petals === spring.petals,
    );
    await sliders(/Ciliegi in fiore/, 0);
    const closed = await report(2950, "gemme", "seconda");
    assert(closed.different > 2000 && closed.petals === 0);
    await button("Annulla");
    const reopen = await report(2950, null, "gemme");
    assert(reopen.different > 2000 && reopen.petals === spring.petals);
    await p.locator("aside button").nth(1).click();
    await sliders(/Foltezza/, 0);
    const emptyCrown = await report(2950, "soliRami", "seconda");
    assert.equal(emptyCrown.petals, 0);
    assert(emptyCrown.different > 2000 && emptyCrown.trees === spring.trees);
    assert.equal((await state()).leafMass, 0);
    await button("Annulla");
    const foliage = await report(2950, "chioma", "soliRami");
    assert.equal(foliage.petals, spring.petals);
    assert(foliage.different > 2000);
    await p.locator("aside button").nth(2).click();
    await season("Estate");
    const green = await report(2950, "estate", "calma");
    assert(green.different > 10000 && green.petals === 0);
    await season("Autunno");
    const fall = await report(2950, "autunno", "estate");
    assert(fall.petals > 120 && fall.different > 10000);
    await sliders(/Caduta foglie/, 0);
    const leaf = await report(2950, null, "autunno");
    assert(leaf.different > 150 && leaf.petals === 0);
    await season("Inverno");
    const white = await report(2950, "neve", "estate");
    assert.equal(white.generation, start.generation);
    assert(white.light > green.light + 15000);
    await sliders(/Manto di neve/, 0);
    const bare = await report(2950, "spoglia", "neve");
    assert(bare.light < white.light - 13000);
    await button("Annulla");
    const undo = await report(2950, null, "neve");
    assert(undo.different < 20);
    await choose(p, "Meteo", "Neve");
    await sliders(/Fiocchi/, 0);
    await report(3030, "secco");
    await sliders(/Fiocchi/, 98);
    const flakes = await report(3030, "fiocchi", "secco");
    assert(flakes.different > 50);
    assert((await report(3160, null, "fiocchi")).different > 60);
    await shot("manto");
    const saved = await state();
    await p.reload();
    await ready();
    const after = await state();
    assert.deepEqual(after, saved);
    await p.setViewportSize({ width: 360, height: 740 });
    await p.locator("aside button").nth(2).tap();
    await choose(p, "Stagione", "Autunno");
    await shot("mobile");
    await sliders(/Caduta foglie/, 92);
    await p.getByRole("combobox", { name: "Stagione" }).focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("Home");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(320);
    assert.equal((await state()).season, 0);
    assert.deepEqual(errors, []);
    console.log(
      "OK · quattro stagioni, ombre, petali, foglie, tetti, tocco, tastiera e riapertura",
    );
  });
} finally {
  await server.close();
}
