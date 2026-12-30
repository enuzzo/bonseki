import { join } from "node:path";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import assert from "node:assert/strict";
await withChrome(async (b, out) => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(-500));
  });
  const shot = async (name) => {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    await p.screenshot({ path: join(out, name + ".png") });
  };
  const btn = (name) => p.getByRole("button", { name, exact: true }).click();
  const st = () =>
    p.evaluate(() => JSON.parse(localStorage["isola.lab1"] || "null"));
  const tab = (i) => p.locator("aside button").nth(i).click();
  const sel = (i, j) => choose(p, i, j);
  await p.goto("http://127.0.0.1:5186/?acqua", { timeout: 90000 });
  await p.waitForFunction(
    () => document.querySelector("#meter")?.textContent?.length > 0,
  );
  console.log(
    await p.evaluate(() => {
      let gl = document.querySelector("canvas").getContext("webgl2");
      return gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  await p.waitForTimeout(3000);
  await shot("Acqua");
  for (const name of ["Fondale", "Isoipse", "Trama", "Mare"]) {
    await p.getByTitle("Rivela").click();
    await p
      .locator(".revealBody")
      .getByRole("button", { name, exact: true })
      .click();
    await shot(name);
  }
  assert.deepEqual(errors, []);
  for (let phase of ["ferma", "orbita", "alza"]) {
    if (phase === "alza") {
      await btn("Centra");
      await btn("Terreno");
      await btn("Alza");
    }
    if (phase !== "ferma") {
      await p.mouse.move(640, 420);
      await p.mouse.down();
    }
    const result = await p.evaluate(
      ([phase, length]) =>
        new Promise((resolve) => {
          const c = document.querySelector("canvas"),
            ts = [];
          function frame(t) {
            ts.push(t);
            if (phase !== "ferma")
              c.dispatchEvent(
                new PointerEvent("pointermove", {
                  clientX: 640 + 155 * Math.sin((t - ts[0]) * 0.002),
                  clientY: 420,
                  pointerId: 1,
                  pointerType: "mouse",
                  button: 0,
                  buttons: 1,
                  bubbles: true,
                }),
              );
            if (t - ts[0] < length) return requestAnimationFrame(frame);
            const intervals = ts
              .slice(3)
              .map((v, i) => v - ts[i + 2])
              .sort((a, b) => a - b);
            resolve({
              fps: (1000 * intervals.length) / (ts.at(-1) - ts[2]),
              p95: intervals[Math.floor(intervals.length * 0.95)],
              frames: ts.length,
            });
          }
          requestAnimationFrame(frame);
        }),
      [phase, Number(process.env.DURATION || 5500)],
    );
    if (phase !== "ferma") await p.mouse.up();
    console.log(phase, result);
  }
  assert.ok((await st()).marks.length > 3);
  await btn("Annulla");
  await btn("Ruota");
  await btn("Terreno");
  for (let tool of ["Scava", "Livella", "Leviga", "Dipingi", "Canale"]) {
    await btn(tool);
    await p.mouse.click(630, 385);
    assert.equal((await st()).marks.length, 1);
    await btn("Annulla");
  }
  await btn("Ruota");
  await tab(0);
  for (let i = 1; i < 5; i++) {
    await sel(0, i);
    assert.equal((await st()).type, i);
  }
  await sel(0, 3);
  await sel(1, 1);
  await tab(0);
  await shot("Alpino");
  await tab(0);
  await sel(0, 2);
  await tab(2);
  await sel(0, 3);
  await tab(2);
  await shot("Burrasca");
  await tab(2);
  await btn("Notte");
  await tab(2);
  await tab(3);
  assert.equal(await p.locator(".swatches button").count(), 10);
  await btn("Noce");
  await tab(3);
  await shot("Notte");
  await tab(1);
  await btn("Spiana");
  await tab(1);
  await shot("spiana");
  await p.setViewportSize({ width: 390, height: 844 });
  await tab(3);
  await shot("acqua-mobile");
  await p.reload();
  await p.waitForSelector("nav");
  assert.equal((await st()).theme, 6);
  assert.deepEqual(errors, []);
  console.log("OK");
});
