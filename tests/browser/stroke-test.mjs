import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { strict as assert } from "node:assert";
import { choose } from "./choice-test.mjs";
const server = await preview({
  preview: { port: 0, host: "127.0.0.1", open: false },
});
try {
  await withChrome(async (b) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addInitScript(() => {
      localStorage["isola.lab1"] ??= JSON.stringify({
        type: 2,
        bed: 2,
        seed: 5,
        hour: 14,
        relief: 9,
        depth: 13,
        boatMode: 0,
        tide: 0,
        cloud: 9,
        landform: 1,
        tilt: 0,
        edges: 2,
      });
      // Rivela → Fondale contains animated caustics. Compare at the exact
      // same shader time. camera-perf measures the production clock separately.
      const raf = requestAnimationFrame.bind(window);
      performance.now = () => 2000;
      window.requestAnimationFrame = (cb) => raf(() => cb(2000));
      let rng = 111;
      Math.random = () =>
        (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
      const png = HTMLCanvasElement.prototype.toDataURL;
      window.exportsAt = [];
      window.uninstrumentedPNG = png;
      HTMLCanvasElement.prototype.toDataURL = function (...a) {
        if (this.dataset.generation)
          window.exportsAt.push(this.dataset.generation);
        return png.apply(this, a);
      };
      const Worker0 = window.Worker;
      window.receipts = [];
      window.Worker = class extends Worker0 {
        set onmessage(f) {
          super.onmessage = (e) => {
            if (!e.data.population) return f(e);
            const { number, packet } = e.data.population;
            window.receipts.push([number, packet.blocks]);
            if (window.block) {
              window.release = () => f(e);
              return;
            }
            f(e);
          };
        }
      };
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const data = () =>
      p.locator("canvas").evaluate((el) => ({ ...el.dataset }));
    const marks = () =>
      p.evaluate(
        () => JSON.parse(localStorage["isola.lab1"]).marks?.length || 0,
      );
    const done = async () => {
      await p.waitForFunction(
        () =>
          document.querySelector("canvas")?.dataset.population === "ready" &&
          document.querySelector("canvas")?.dataset.coast !== "pending",
      );
      await p.waitForTimeout(140);
      assert.deepEqual(errors, []);
      return data();
    };
    const dry = async () => {
      await p.getByTitle("Rivela").click();
      await p
        .locator(".revealBody")
        .getByRole("button", { name: "Fondale", exact: true })
        .click();
      await p.waitForTimeout(500);
    };
    const tile = async () => {
      await p.mouse.move(8, 270);
      await p.waitForTimeout(300);
      // Compare the entire WebGL drawing at the same instant, before the
      // OS composites the translucent UI over the frame. The tool shelf is
      // intentionally open while testing Redo and closed on a reload.
      const pixels = await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => {
              const canvas = document.querySelector("canvas");
              resolve(window.uninstrumentedPNG.call(canvas, "image/png"));
            }),
          ),
      );
      const png = Buffer.from(pixels.split(",")[1], "base64");
      assert.equal(png.readUInt32BE(16), 1280);
      assert.equal(png.readUInt32BE(20), 800);
      assert(png.length > 140000, "Fotogramma vuoto");
      return png;
    };
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const first = await done();
    assert(Number(first.outcrops) > 10);
    await dry();
    const base = await tile();
    await p.locator("aside button").nth(1).click();
    await p.evaluate(() => {
      window.block = true;
      // The opening build may post its own receipt: count from here.
      window.receipts = [];
    });
    const slider = p.getByRole("slider", { name: /Affioramenti/ });
    await slider.fill("0");
    await p.waitForFunction(() => window.release);
    assert.equal((await data()).population, "pending");
    await slider.fill("91");
    await slider.fill("43");
    await slider.fill("93");
    const save = p.waitForEvent("download");
    await click("Foto PNG");
    assert.deepEqual(await p.evaluate(() => window.exportsAt), []);
    await p.evaluate(() => {
      window.block = false;
      window.release();
      window.release = null;
    });
    const last = await done();
    const snap = await save;
    assert.equal(snap.suggestedFilename(), "Isola-acqua.png");
    assert.deepEqual(await p.evaluate(() => window.exportsAt), [
      last.generation,
    ]);
    const receipts = await p.evaluate(() => window.receipts);
    assert.equal(receipts.length, 2);
    assert.equal(receipts[0][1], 0);
    assert(Number(last.outcrops) > Number(first.outcrops));
    assert.equal(receipts[1][1], Number(last.outcrops));
    console.log("4 eventi ravvicinati", receipts, "applicato", last.generation);
    await slider.fill("64");
    await click("Chiudi");
    assert.equal((await done()).instances, first.instances);
    assert(base.equals(await tile()), "Ripristino della densità");
    await click("Terreno");
    for (const tool of [
      "Alza",
      "Scava",
      "Canale",
      "Livella",
      "Leviga",
      "Dipingi",
    ]) {
      const before = await marks();
      await click(tool);
      if (tool === "Dipingi") await choose(p, "Materiale", "Muschio");
      await click("Chiudi");
      await p.mouse.move(598, 384);
      await p.mouse.down();
      await p.mouse.move(718, 419, { steps: 10 });
      await p.mouse.up();
      const a = await done();
      const n = await marks();
      assert(n > before);
      const visible = await tile();
      await click("Annulla");
      await done();
      assert.equal(await marks(), before);
      await click("Ripeti");
      const redo = await done();
      assert.equal(redo.instances, a.instances);
      assert.equal(redo.outcrops, a.outcrops);
      assert.equal(await marks(), n);
      assert(visible.equals(await tile()), tool + " non identico dopo Ripeti");
      console.log(tool, n - before, a.instances, "istanze");
    }
    const after = await tile();
    assert(!after.equals(base));
    await p.reload();
    await done();
    await dry();
    assert(after.equals(await tile()), "Dopo aver riaperto il salvataggio");
    assert.deepEqual(errors, []);
    console.log("OK · rilascio, ripristino e ricarica identici in PNG");
  });
} finally {
  await server.close();
}
