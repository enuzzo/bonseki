import { strict as assert } from "node:assert";
import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { places } from "../../src/places/places.mjs";

const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser) => {
    const page = await browser.newPage({
      viewport: { width: 864, height: 623 },
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.text().includes("GL_INVALID"))
        errors.push(msg.text().slice(-460));
    });
    page.setDefaultTimeout(13000);
    await page.addInitScript(
      (s) => {
        localStorage["isola.render"] = "2";
        localStorage["isola.lab1"] = JSON.stringify({ ...s, boatMode: 2 });
        const send = Worker.prototype.postMessage;
        const hooks = new WeakSet();
        window.journal = [];
        let sent, tops;
        Worker.prototype.postMessage = function (data, ...options) {
          if (data?.population) {
            const { grid, generation, solids, s } = data.population;
            sent = {
              grid: grid.slice(),
              level: s.level,
              round: s.round,
              generation,
              geometry: !!solids,
            };
            if (!hooks.has(this)) {
              hooks.add(this);
              this.addEventListener("message", (e) => {
                if (e.data.population) tops = e.data.population.packet.tops;
              });
            }
          }
          if (data?.passage && sent && tops) {
            const c = document.querySelector("canvas");
            if (
              +c.dataset.generation === sent.generation &&
              c.dataset.population === "ready"
            ) {
              const { grid, level, generation, geometry, round } = sent;
              let contour = 0,
                mismatch = 0;
              for (let i = 0; i < grid.length; i++) {
                const floor = grid[i] - level,
                  highest = Math.max(floor, tops[i] - level);
                if (floor <= -0.98 && highest > -0.98) contour++;
                if (Math.abs(highest - data.passage.water[4 * i]) > 1e-5)
                  mismatch++;
              }
              window.journal.push({
                generation,
                level,
                round,
                geometry,
                contour,
                mismatch,
                distance: c.vesselTravel,
              });
            }
          }
          return send.call(this, data, ...options);
        };
      },
      places.find((place) => place.id === "vetro").state,
    );
    await page.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const wait = async (n) =>
      await page.waitForFunction((count) => journal.length >= count, n);
    const waitMetres = async (n) =>
      page.waitForFunction(
        (d) => document.querySelector("canvas[data-ready]")?.vesselTravel > d,
        n,
      );
    await wait(1);
    await waitMetres(0.5);
    await page.locator("aside button").nth(1).click();
    const field = (name) => page.getByRole("slider", { name, exact: true });
    await field("Densità").fill("38");
    await wait(2);
    await field("Levigatura").press("Home");
    await wait(3);
    await page.locator("aside button").nth(0).click();
    await field("Livello").fill("0.4");
    await wait(4);
    const records = await page.evaluate(() => journal);
    console.table(records);
    assert.deepEqual(errors, []);
    for (const entry of records)
      assert(entry.contour > 40 && entry.mismatch === 0);
    assert.deepEqual(
      records.map((x) => x.geometry),
      [true, false, true, false],
    );
    assert.equal(records[3].level, 0.4);
    assert.equal(records[2].round, 0);
    assert(records[1].distance > 0);
    assert.notEqual(records[0].contour, records[1].contour);
    await waitMetres(records[3].distance + 0.63);
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
