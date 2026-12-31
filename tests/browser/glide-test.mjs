// The camera let go while it turns runs on and comes to rest. Held still
// first, sliding the view, or with reduced motion asked for, it stays put.
import { strict as assert } from "node:assert";
import { createServer } from "vite";
import { withChrome } from "../support/browser-test.mjs";

const server = await createServer({
  root: process.cwd(),
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
try {
  await withChrome(async (browser) => {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem("isola.render", "1"));
    await page.goto(
      `http://127.0.0.1:${server.httpServer.address().port}/?acqua&luogo=borgo`,
    );
    await page
      .locator("canvas[data-ready]")
      .waitFor({ timeout: 25000 })
      .catch((e) => assert.fail(errors.join() || e.message));
    const heading = () =>
      page.evaluate(() => {
        const { camera, target } = window.__alpeggio.eye();
        const [x, y, z] = camera.map((v, i) => v - target[i]);
        return [Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z))];
      });
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    async function drag({ hold = 0, button = "left", dx = 90 } = {}) {
      await page.mouse.move(640, 400);
      await page.mouse.down({ button });
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(640 + (dx * i) / 10, 400);
        await page.waitForTimeout(14);
      }
      if (hold) await page.waitForTimeout(hold);
      await page.mouse.up({ button });
      return heading();
    }
    const run = [];
    let from = await drag();
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(260);
      const now = await heading();
      run.push(gap(now, from));
      from = now;
    }
    assert(run[0] > 0.01 && run[0] < 0.6, "it does not run on: " + run);
    assert(run.at(-1) < 1e-6, "it never stops: " + run);

    from = await drag({ hold: 250 });
    await page.waitForTimeout(500);
    assert(gap(await heading(), from) < 1e-6, "held still, it still moved");

    from = await drag({ button: "right" });
    await page.waitForTimeout(500);
    assert(gap(await heading(), from) < 1e-6, "sliding the view turned it");

    // A new touch takes the camera in hand at once.
    await drag();
    await page.mouse.down();
    from = await heading();
    await page.waitForTimeout(400);
    assert(gap(await heading(), from) < 1e-6, "it went on under the hand");
    await page.mouse.up();

    await page.emulateMedia({ reducedMotion: "reduce" });
    from = await drag();
    await page.waitForTimeout(500);
    assert(gap(await heading(), from) < 1e-6, "it ignored reduced motion");
    assert.deepEqual(errors, []);
    console.log("glide ok", run.map((v) => v.toFixed(4)).join(" "));
  });
} finally {
  await server.close();
}
