import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";
const server = await preview({
  preview: { port: 0, host: "127.0.0.1", open: false },
});
try {
  await withChrome(async (b, out) => {
    const p = await b.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: 1,
    });
    p.setDefaultTimeout(16000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-890));
    });
    await p.addInitScript(() => {
      localStorage["isola.lab1"] ??= JSON.stringify({
        seed: 5,
        type: 2,
        bed: 2,
        depth: 13,
        relief: 9,
        landform: 1,
        tide: 0,
        wind: 12,
        angle: 18,
        weather: 0,
        cloud: 7,
        hour: 14,
        boatMode: 0,
        tilt: 0,
      });
      let time = 2100;
      const raf = requestAnimationFrame.bind(window);
      performance.now = () => time;
      window.requestAnimationFrame = (cb) => raf(() => cb(time));
      let rng = 378;
      Math.random = () =>
        (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
      // Read only a rectangle containing the conifers on the right, and
      // ignore colours which aren't part of the vegetation.
      window.sample = async (next, n = 1) => {
        const el = document.querySelector("canvas");
        const gl = el.getContext("webgl2");
        const capture = async (t) => {
          time = t;
          return new Promise((resolve) =>
            raf(() =>
              raf(() => {
                const pixels = new Uint8Array(266 * 245 * 4);
                gl.readPixels(
                  720,
                  580,
                  266,
                  245,
                  gl.RGBA,
                  gl.UNSIGNED_BYTE,
                  pixels,
                );
                resolve(pixels);
              }),
            ),
          );
        };
        let prior = await capture(next),
          covered = 0;
        const changes = [];
        const green = (a, i) =>
          a[i + 1] > a[i] + 4 && a[i + 1] > a[i + 2] + 4 && a[i + 3] > 0;
        for (let i = 0; i < prior.length; i += 4)
          if (green(prior, i)) covered++;
        for (let frame = 1; frame <= n; frame++) {
          const a = await capture(next + (frame * 1000) / 60);
          let touched = 0,
            sum = 0;
          for (let i = 0; i < a.length; i += 4) {
            if (!green(a, i) && !green(prior, i)) continue;
            const d = Math.max(
              Math.abs(a[i] - prior[i]),
              Math.abs(a[i + 1] - prior[i + 1]),
              Math.abs(a[i + 2] - prior[i + 2]),
            );
            if (d >= 3) touched++;
            sum += d;
          }
          changes.push([touched, sum]);
          prior = a;
        }
        const amount = changes.map((q) => q[0]);
        return {
          covered,
          minimum: Math.min(...amount),
          peak: Math.max(...amount),
          still: amount.filter((x) => x === 0).length,
          mean: Math.round(amount.reduce((x, a) => x + a, 0) / amount.length),
          perFrame: amount,
        };
      };
    });
    const data = () =>
      p.locator("canvas").evaluate((el) => ({ ...el.dataset }));
    const settled = async () => {
      await p.waitForFunction(
        () =>
          document.querySelector("canvas")?.dataset.population === "ready" &&
          document.querySelector("canvas").dataset.coast !== "pending",
      );
      await p.waitForTimeout(170);
      assert.deepEqual(errors, []);
      return data();
    };
    const storage = () =>
      p.evaluate(() => JSON.parse(localStorage["isola.lab1"]));
    const slide = async (label, value) => {
      await p.getByRole("slider", { name: label }).fill(String(value));
      return settled();
    };
    const shot = async (label) => {
      await p.waitForTimeout(280);
      await p.screenshot({ path: join(out, label + ".jpg"), quality: 96 });
    };
    const select = async (name) => {
      await choose(p, "Chiome", name);
      return settled();
    };
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const start = await settled();
    console.log("alberi", start.trees);
    await shot("vista");
    const moving = await p.evaluate(() => window.sample(2300, 34));
    console.log("vento", moving);
    assert(moving.covered > 3500 && moving.minimum > 50);
    assert(moving.peak < moving.mean * 1.4, "salto periodico delle ombre");
    await p.locator("aside button").nth(1).click();
    await slide(/Oscillazione/, 0);
    const still = await p.evaluate(() => window.sample(3050, 12));
    console.log("fermo", still);
    assert(still.peak <= 5);
    assert.equal((await storage()).sway, 0);
    for (const [i, name] of ["Abeti", "Ontani", "Aceri", "Ciliegi"].entries()) {
      const n = await select(name);
      console.log(name, n.trees);
      assert(n.trees > 0);
      assert.equal((await storage()).treeKind, i + 1);
      await shot(name);
    }
    const noFlowers = await slide(/Fioritura/, 0);
    assert.equal(+noFlowers.ground.split(",")[0], 0);
    const allFlowers = await slide(/Fioritura/, 100);
    assert.equal(+allFlowers.trees, +noFlowers.trees);
    assert.equal((await storage()).bloom, 100);
    await slide(/Taglia/, 123);
    const bare = await slide(/Vegetazione/, 0);
    assert.equal(+bare.trees, 0);
    assert.equal(bare.ground, "0,0,0,0,0");
    await button("Annulla");
    const replanted = await settled();
    assert(+replanted.trees > 0);
    const saved = await storage();
    assert.equal(saved.treeSize, 123);
    assert.equal(saved.growth, 74);
    await p.reload();
    assert.equal((await settled()).trees, replanted.trees);
    await p.locator("aside button").nth(1).click();
    await select("Spontanee");
    await slide(/Taglia/, 100);
    assert.equal((await data()).trees, start.trees);
    assert.deepEqual(errors, []);
    console.log("Ripristino, taglia, chiome, vento e persistenza OK");
  });
} finally {
  await server.close();
}
