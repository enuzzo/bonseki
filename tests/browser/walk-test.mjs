// Walking with W A S D: the eye moves, a drag turns the head, walls and
// text fields are respected, and the view can always be brought back.
import { strict as assert } from "node:assert";
import { join } from "node:path";
import { createServer } from "vite";
import { withChrome } from "../support/browser-test.mjs";

const server = await createServer({
  root: process.cwd(),
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
try {
  await withChrome(async (browser, out) => {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem("isola.render", "1"));
    await page.goto(
      `http://127.0.0.1:${server.httpServer.address().port}/?acqua&luogo=sakura`,
    );
    await page.locator("canvas[data-ready]").waitFor({ timeout: 40000 });
    const view = () =>
      page.evaluate(() => {
        const { camera, target } = window.__alpeggio.eye();
        return { camera, target };
      });
    const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const arm = (v) => v.target.map((t, i) => t - v.camera[i]);
    const walk = async (key, ms = 600) => {
      await page.keyboard.down(key);
      await page.waitForTimeout(ms);
      await page.keyboard.up(key);
      await page.waitForTimeout(1300);
    };
    const start = await view();

    await walk("w");
    const ahead = await view();
    assert(gap(ahead.camera, start.camera) > 1, "W does not walk");
    assert(gap(arm(ahead), arm(start)) < 1e-3, "the head turned by itself");
    const way = ahead.camera.map((v, i) => v - start.camera[i]);
    assert(way[0] * arm(start)[0] + way[2] * arm(start)[2] > 0);
    await page.screenshot({ path: join(out, "walk-ahead.png") });

    await walk("a");
    const left = await view();
    const s = left.camera.map((v, i) => v - ahead.camera[i]),
      f = arm(start);
    assert(s[0] * -f[2] + s[2] * f[0] < 0, "A does not go left");
    await page.waitForTimeout(400);
    assert(gap((await view()).camera, left.camera) < 1e-3, "it never stops");

    // Turning the head keeps the feet where they are, and can look up.
    await page.mouse.move(640, 400);
    await page.mouse.down();
    await page.mouse.move(760, 620, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(200);
    const turned = await view();
    assert(gap(turned.camera, left.camera) < 0.02, "the feet moved");
    assert(gap(arm(turned), arm(left)) > 0.3, "the head did not turn");
    assert(arm(turned)[1] > arm(left)[1], "dragging down does not look up");
    await page.screenshot({ path: join(out, "walk-up.png") });

    // Never into the ground, never off the plate for good.
    await walk("q", 2500);
    const low = await view();
    assert(low.camera[1] >= -5 && Number.isFinite(low.camera[1]));
    await page.keyboard.down("Shift");
    await walk("w", 4000);
    await page.keyboard.up("Shift");
    const far = await view();
    assert(Math.hypot(far.camera[0], far.camera[2]) < 160);

    // Not while a shortcut is meant.
    const still = await view();
    await page.keyboard.press("Control+KeyD");
    await page.waitForTimeout(200);
    assert(gap((await view()).camera, still.camera) < 1e-6);

    await page.evaluate(() => window.__alpeggio.api.reset());
    assert.equal(await page.locator("canvas").getAttribute("data-walk"), null);
    assert.deepEqual(errors, []);
    console.log("walk ok", JSON.stringify({ start, ahead, turned, low, far }));
  });
} finally {
  await server.close();
}
