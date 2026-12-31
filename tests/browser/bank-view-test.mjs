import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { strict as assert } from "node:assert";
import { findPlace } from "../../src/places/places.mjs";
import { oldPlace } from "../support/old-places.mjs";
import { studio } from "../support/inquadrature.mjs";
import { bankShape } from "../../src/land/bank-shapes.mjs";

const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b) => {
    const page = await b.newPage({
      viewport: { width: 902, height: 635 },
      deviceScaleFactor: 1,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID"))
        errors.push(m.text().slice(-700));
    });
    const beach = process.env.MARE === "1";
    const scene = beach ? findPlace("corallo") : oldPlace("ciliegi");
    const counts = Object.fromEntries(
      ["wood", "gravel", "shoots"].map((kind) => [
        bankShape(kind).index.count,
        kind,
      ]),
    );
    await page.addInitScript(
      ({ s, pose, counts }) => {
        localStorage["isola.lab1"] ??= JSON.stringify(s);
        localStorage["isola.lab1.camera"] ??= JSON.stringify(pose);
        localStorage["isola.render"] = "2";
        // The first pass of each plot must really write samples. Counting the
        // intended matrices would not catch a lost shader or an off-screen draw.
        const gl = WebGL2RenderingContext.prototype,
          draw = gl.drawElementsInstanced;
        const tested = new Set();
        const passing = (window.passing = {});
        gl.drawElementsInstanced = function (...args) {
          const name = counts[args[1]];
          if (
            name &&
            !tested.has(name) &&
            this.getAttribLocation(
              this.getParameter(this.CURRENT_PROGRAM),
              "aspectTint",
            ) >= 0
          ) {
            tested.add(name);
            const target = this.ANY_SAMPLES_PASSED;
            const q = this.createQuery();
            this.beginQuery(target, q);
            try {
              return draw.apply(this, args);
            } finally {
              this.endQuery(target);
              const poll = () => {
                if (!this.getQueryParameter(q, this.QUERY_RESULT_AVAILABLE))
                  return requestAnimationFrame(poll);
                passing[name] = !!this.getQueryParameter(q, this.QUERY_RESULT);
                this.deleteQuery(q);
              };
              requestAnimationFrame(poll);
            }
          }
          return draw.apply(this, args);
        };
      },
      {
        s: { ...scene.state, tilt: 0 },
        pose: { ...scene.pose, ...studio(beach ? "cocco" : "riva") },
        counts,
      },
    );
    await page.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const canvas = page.locator("canvas[data-ready]");
    await canvas.waitFor();
    await page.waitForFunction(() => Object.keys(passing).length === 3, null, {
      timeout: 5600,
    });
    const samples = await page.evaluate(() => window.passing);
    console.log("Campioni WebGL effettivi", samples);
    assert.deepEqual(samples, { wood: true, gravel: true, shoots: true });
    const data = () =>
      canvas.evaluate((c) => ({
        id: +c.dataset.generation,
        counts: c.dataset.margin.split(",").map(Number),
        status: c.dataset.population,
        field: c.dataset.field.split(",").map(Number),
        origin: c.dataset.schoolOrigin,
        fish: +c.dataset.fish,
        gl: c.getContext("webgl2").getError(),
      }));
    const initial = await data();
    assert(initial.counts.every((n) => n > 0));
    if (!beach) assert(initial.field[1] > 0);
    assert.equal(initial.fish, scene.state.fishCount);
    console.log(
      beach ? "Duna" : "Carici in primo piano e altri getti",
      initial.field,
      initial.origin,
    );
    let id = initial.id;
    const update = async (fn) => {
      await fn();
      await page.waitForFunction((last) => {
        const c = document.querySelector("canvas[data-ready]");
        return (
          c && +c.dataset.generation > last && c.dataset.population === "ready"
        );
      }, id);
      await page.waitForTimeout(100);
      const v = await data();
      id = v.id;
      assert.equal(v.gl, 0);
      assert.deepEqual(errors, []);
      return v.counts;
    };
    const value = (name, n) =>
      page.getByRole("slider", { name }).fill(String(n));
    const back = () =>
      page.getByRole("button", { name: "Annulla", exact: true }).click();
    await page.locator("aside button").nth(1).tap();
    if (beach) {
      const noRoots = await update(() => value("Radici esposte", 0));
      assert.deepEqual(initial.counts.slice(0, 2), noRoots.slice(0, 2));
      assert(noRoots[2] < initial.counts[2]);
      const noShoots = await update(() => value("Erbe basse", 0));
      assert.deepEqual(noShoots, [initial.counts[0], 0, 0]);
      assert.deepEqual(await update(back), noRoots);
      assert.deepEqual(await update(back), initial.counts);
      assert.equal((await data()).fish, initial.fish);
      console.log(
        "Duna · radici, erbe, tatto, doppio annullamento",
        initial.counts,
        noRoots,
        noShoots,
      );
      await page.locator("aside button").nth(2).tap();
      await value("Inclina la luce", -11);
      const stored = () => JSON.parse(localStorage["isola.lab1"]);
      await page.waitForFunction(
        () => JSON.parse(localStorage["isola.lab1"]).sunLift === -11,
      );
      await page.keyboard.press("Escape");
      assert.equal(
        (await data()).id,
        id,
        "l’ora o la luce ha rigenerato le piante",
      );
      await page.reload();
      await canvas.waitFor();
      await page.locator("aside button").nth(2).tap();
      assert.equal(
        await page
          .getByRole("slider", { name: "Inclina la luce" })
          .inputValue(),
        "-11",
      );
      assert.equal((await page.evaluate(stored)).roots, scene.state.roots);
      await value("Ora locale", 22);
      await page
        .getByRole("slider", { name: "Inclina la luce" })
        .waitFor({ state: "hidden" });
      await value("Ora locale", 10);
      assert.equal(
        await page
          .getByRole("slider", { name: "Inclina la luce" })
          .inputValue(),
        "-11",
      );
      assert.equal((await data()).gl, 0);
      assert.deepEqual(errors, []);
      console.log(
        "Luce · variazione senza ricalcolo, riapertura, notte e ritorno al giorno",
      );
      return;
    }
    const clean = await update(() => value("Erbe basse", 0));
    assert.deepEqual(clean, [initial.counts[0], 0, 0]);
    assert.deepEqual(await update(() => value("Greto", 0)), [0, 0, 0]);
    assert.deepEqual(await update(back), clean);
    assert.deepEqual(await update(back), initial.counts);
    await update(() => value("Levigatura", 0));
    await update(() => value("Levigatura", 100));
    assert.equal((await data()).fish, initial.fish);
    await update(() => value("Levigatura", scene.state.round));
    console.log("Riva · tatto, 0, doppio annullamento", initial.counts, clean);
    await page.keyboard.press("Escape");
    const before = await data();
    await page.mouse.move(410, 320);
    await page.mouse.wheel(0, 4800);
    await page.waitForTimeout(925);
    const full = await data();
    assert.equal(full.id, before.id);
    console.log("Vista intera", full.counts);
    assert.equal(full.field[1], 0);
    assert.equal(full.field[2], initial.field[2]);
    console.log("Campo largo", full.field);
    assert(full.counts[1] < before.counts[1]);
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
