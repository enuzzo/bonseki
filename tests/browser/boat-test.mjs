import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { join } from "node:path";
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
  await shot("coast2");
  const launch = () => btn("Barca");
  await launch();
  await shot("panel");
  await btn("Da vicino");
  await shot("hull");
  await btn("Centra");
  for (const mode of [0, 2]) {
    await launch();
    await sel(0, mode);
    await launch();
    await p.waitForTimeout(1500);
    await shot("boat" + mode);
    console.log("mode", mode);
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

    await btn("Annulla");
    await btn("Ruota");
    await btn("Centra");
  }
  await launch();
  await btn("Da vicino");
  await p.waitForTimeout(2700);
  await shot("moving");
  await btn("Centra");
  await launch();
  await sel(0, 1);
  await sel(1, 1);
  // Set a bearing independent of the time the boat spent underway.
  await p.getByRole("slider", { name: "Orientamento" }).fill("116");
  const berth = (await st()).mooring;
  await btn("Sposta");
  await p.mouse.click(100, 204);
  await p.getByText("Scegli acqua", { exact: false }).waitFor();
  // This point is on the beach of the new shallow shelf. Both land and
  // the sky must leave the active berth untouched. Then use the deep basin.
  await p.mouse.move(645, 450);
  await p.locator(".placement-tip[data-valid=no]").waitFor({ timeout: 2000 });
  await p.mouse.click(645, 450);
  assert.deepEqual((await st()).mooring, berth);
  await p.mouse.move(750, 490);
  await p.locator(".placement-tip[data-valid=yes]").waitFor({ timeout: 2000 });
  await p.mouse.click(750, 490);
  await p
    .getByRole("button", { name: "Sposta", exact: true })
    .waitFor({ timeout: 2000 });
  const moved = (await st()).mooring;
  assert(Math.hypot(moved[0] - berth[0], moved[1] - berth[1]) > 1);
  assert.equal(moved[2], berth[2]);
  await btn("Sposta");
  await btn("Annulla posa");
  assert.equal((await st()).livery, 1);
  await btn("Da vicino");
  await tab(2);
  await btn("Notte");
  await tab(2);
  await shot("night");
  await tab(2);
  await sel(0, 3);
  await tab(2);
  await p.waitForTimeout(2200);
  await shot("storm");
  await btn("Centra");
  for (const name of ["Fondale", "Isoipse", "Trama", "Mare"]) {
    await p.getByTitle("Rivela").click();
    await p
      .locator(".revealBody")
      .getByRole("button", { name, exact: true })
      .click();
    await shot(name);
  }
  await p.setViewportSize({ width: 375, height: 812 });
  await launch();
  await shot("mobile");
  await p.reload();
  await p.waitForSelector("nav");
  assert.equal((await st()).livery, 1);
  assert.deepEqual(errors, []);
  console.log("OK");
});
