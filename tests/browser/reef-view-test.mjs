import { strict as assert } from "node:assert";
import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { choose } from "./choice-test.mjs";
import { reefSlots, ledgeSlot } from "../../src/reef/reef-sites.mjs";
import { studio } from "../support/inquadrature.mjs";
import { join } from "node:path";
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const p = await b.newPage({
      viewport: { width: 899, height: 618 },
      hasTouch: true,
    });
    p.setDefaultTimeout(8600);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /GL_INVALID|CONTEXT_LOST/.test(m.text()))
        errors.push(m.text().slice(-440));
    });
    await p.addInitScript(
      ({ s, pose, slots, ledge }) => {
        if (!sessionStorage.fed) {
          localStorage["isola.render"] = "2";
          localStorage["isola.lab1"] = JSON.stringify(s);
          localStorage["isola.lab1.camera"] = JSON.stringify(pose);
          sessionStorage.fed = "1";
        }
        const post = Worker.prototype.postMessage,
          held = new WeakSet();
        window.casts = [];
        window.surveys = [];
        let tops, raw, cast;
        Worker.prototype.postMessage = function (data, ...options) {
          if (data?.population) {
            raw = data.population.grid.slice();
            if (!held.has(this)) {
              held.add(this);
              this.addEventListener("message", (e) => {
                if (!e.data.population) return;
                const { number, packet } = e.data.population;
                tops = packet.tops;
                const count = (i) =>
                  packet.packets[i]?.matrices.length / 16 || 0;
                cast = {
                  n: number,
                  skin: packet.skin?.length || 0,
                  base: count(ledge),
                  count: slots.map(count),
                };
                casts.push(cast);
              });
            }
          }
          if (data?.passage && tops && raw && cast) {
            const c = document.querySelector("canvas[data-population]");
            if (
              c?.dataset.population === "ready" &&
              +c.dataset.generation === cast.n
            ) {
              let mismatch = 0;
              for (let k = 0; k < tops.length; k++)
                if (
                  Math.abs(
                    Math.max(raw[k], tops[k]) - data.passage.water[4 * k],
                  ) > 1e-5
                )
                  mismatch++;
              surveys.push({ n: cast.n, mismatch });
            }
          }
          return post.call(this, data, ...options);
        };
      },
      {
        s: { ...findPlace("corallo").state, boatMode: 2, knots: 5 },
        pose: { ...studio("approdo"), anchor: [0.5, 0.5] },
        slots: reefSlots,
        ledge: ledgeSlot,
      },
    );
    const waitNext = async (n = 0) => {
      await p.waitForFunction((last) => {
        const c = document.querySelector("canvas[data-ready]");
        return (
          c?.dataset.population === "ready" &&
          +c.dataset.generation > last &&
          casts.at(-1)?.n === +c.dataset.generation
        );
      }, n);
      return p.evaluate(() => casts.at(-1));
    };
    const slider = (label) =>
      p.getByRole("slider", { name: label, exact: true });
    const combo = () =>
      p.getByRole("combobox", { name: "Coralli", exact: true });
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const baseline = await waitNext();
    assert(baseline.count.every((i) => i > 0));
    assert(baseline.base === baseline.count.reduce((x, y) => x + y));
    assert.equal(baseline.skin, 65536);
    await p.waitForFunction(
      () =>
        surveys.length > 0 &&
        document.querySelector("canvas[data-ready]").vesselTravel > 0.13,
    );
    await p.locator("aside button").nth(1).click();
    await combo().click();
    await p.keyboard.press("End");
    await p.keyboard.press("Enter");
    const fan = await waitNext(baseline.n);
    assert.deepEqual(fan.count, [0, 0, 0, baseline.base]);
    await slider("Crescita").press("Home");
    const empty = await waitNext(fan.n);
    assert.equal(empty.base, fan.base);
    assert(empty.count.every((x) => x === 0));
    await p.keyboard.press("Control+z");
    const undo = await waitNext(empty.n);
    assert.deepEqual(undo.count, fan.count);
    await slider("Crescita").fill("100");
    const grown = await waitNext(undo.n);
    await choose(p, "Coralli", "Rami");
    const branch = await waitNext(grown.n);
    assert.equal(branch.count[0], baseline.base);
    await choose(p, "Coralli", "Tavole");
    const plate = await waitNext(branch.n);
    assert.equal(plate.count[1], baseline.base);
    await slider("Barriera").press("Home");
    const beach = await waitNext(plate.n);
    assert.equal(beach.base, 0);
    assert.equal(await slider("Crescita").count(), 0);
    await slider("Barriera").fill("39");
    const patch = await waitNext(beach.n);
    assert(patch.base > 0 && patch.base < plate.base);
    assert.equal(patch.count[1], patch.base);
    await p.setViewportSize({ width: 390, height: 712 });
    await combo().tap();
    const pick = p.getByRole("option", { name: "Cupole", exact: true });
    await pick.waitFor({ state: "visible" });
    await p.waitForTimeout(300);
    if (process.env.KEEP_SHOTS)
      await p.screenshot({ path: join(out, "varianti.jpg") });
    await pick.tap();
    const m = await waitNext(patch.n);
    assert.equal(m.count[2], m.base);
    await p.waitForFunction((n) => surveys.some((v) => v.n === n), m.n);
    const log = await p.evaluate(() => ({ casts, surveys }));
    assert.equal(log.casts.filter((r) => r.skin > 0).length, 1);
    assert(log.surveys.every((r) => !r.mismatch));
    await p.waitForFunction(
      () => JSON.parse(localStorage["isola.lab1"])?.reef === 3,
    );
    await p.reload();
    const stored = await waitNext();
    assert.deepEqual(stored.count, m.count);
    assert.equal(
      (await p.evaluate(() => JSON.parse(localStorage["isola.lab1"]))).colony,
      100,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Coralli · salvataggio, ripristino, tastiera, tocco e navigazione OK",
      log,
    );
  });
} finally {
  await server.close();
}
