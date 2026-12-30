import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { places } from "../../src/places/places.mjs";
import { studio } from "../support/inquadrature.mjs";
import { join } from "node:path";
import assert from "node:assert/strict";
const { env } = process;
const server = await preview({
  build: { outDir: env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const page = await b.newPage({
      viewport: {
        width: Number(env.WIDTH || 818),
        height: Number(env.HEIGHT || 536),
      },
      deviceScaleFactor: Number(env.DPR || 1.5),
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message.slice(0, 480));
    });
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID")) {
        errors.push(m.text());
        console.error(m.text().slice(-600));
      }
    });
    await page.addInitScript(
      (ticks) => {
        localStorage.setItem("isola.render", "1");
        let t = 0,
          last,
          goal = ticks,
          seed = 759;
        Math.random = () =>
          (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
        const req = window.requestAnimationFrame.bind(window);
        performance.now = () => (t * 1000) / 60;
        window.requestAnimationFrame = (cb) =>
          req((ms) => {
            // Count time from the first populated frame. A cold worker
            // can otherwise consume all the ticks before the first koi.
            if (
              last !== ms &&
              t < goal &&
              document.querySelector('canvas[data-population="ready"]')
            ) {
              last = ms;
              t++;
            }
            cb(performance.now());
          });
        window.tick = (n) => (goal += n);
        window.finish = () => t >= goal;
      },
      Number(env.TICKS || 80),
    );
    for (const { id, state, pose } of places.filter(
      (p) => !env.VIEWS || env.VIEWS.split(",").includes(p.id),
    ))
      for (const name of env.SHOTS ? env.SHOTS.split(",") : [""]) {
        const custom = env.PATCH || env.POSE || name;
        const file = name ? id + "-" + name : id;
        const shotState = { ...state, ...JSON.parse(env.PATCH || "{}") };
        if (custom) {
          const shotPose = {
            ...pose,
            ...(name ? studio(name) : {}),
            ...JSON.parse(env.POSE || "{}"),
          };
          await page.addInitScript(
            ({ key, settings, frame }) => {
              if (location.hash !== "#" + key) return;
              localStorage["isola.lab1"] = JSON.stringify(settings);
              localStorage["isola.lab1.camera"] = JSON.stringify(frame);
            },
            { key: file, settings: shotState, frame: shotPose },
          );
        }
        await page.goto(
          `http://127.0.0.1:${server.httpServer.address().port}/?acqua` +
            // A fragment change alone would keep the previous WebGL set.
            (custom ? "&posa=" + file + "#" + file : "&luogo=" + id),
        );
        await page.waitForFunction(
          () =>
            (document.querySelector("canvas[data-ready]") && finish()) ||
            document.querySelector(".lostPlace,output"),
          null,
          { timeout: 30000 },
        );
        if (env.COURSE) {
          assert.equal(shotState.boatMode, 2);
          await page.waitForFunction(() =>
            ["cruise", "reverse"].includes(
              document.querySelector("canvas[data-ready]")?.dataset.navigation,
            ),
          );
        }
        if (!env.FULL && !env.STEPS && !env.COURSE) {
          // A still needs no duplicate 3D frames while the interface fades.
          // Chromium keeps the completed canvas in the compositor.
          await page.evaluate(() => {
            Object.defineProperty(document, "hidden", {
              configurable: true,
              get: () => true,
            });
            document.dispatchEvent(new Event("visibilitychange"));
          });
        }
        if (!env.CONTROLS) {
          await page.keyboard.press("h");
          await page.addStyleTag({
            content: ".back{visibility:hidden!important}",
          });
        }
        await page.waitForTimeout(425);
        const data = await page
          .locator("canvas")
          .evaluate((c) => [
            c.dataset.houses,
            c.dataset.spans,
            c.dataset.trees,
            c.dataset.planted,
            c.dataset.fish,
            c.dataset.focus,
            c.getContext("webgl2").getError(),
            !!localStorage["isola.lab1"],
            c.dataset.crowns,
            c.dataset.twigTriangles,
            c.dataset.closeShoots,
            c.dataset.petalShoots,
            c.dataset.margin,
            c.dataset.schoolOrigin,
          ]);
        console.log(file, data.join(","));
        assert.equal(+data[0], shotState.houses.length);
        assert.equal(
          await page.locator("canvas").getAttribute("data-boat"),
          shotState.boatMode ? "visible" : "off",
        );
        assert.equal(data[5], "spot");
        assert.equal(data[6], 0);
        assert.equal(data[7], !!custom);
        if (name) {
          const eye = await page.evaluate(
            () => JSON.parse(localStorage["isola.lab1.camera"]).eye,
          );
          assert.deepEqual(eye, studio(name).eye);
        }
        assert.deepEqual(errors, []);
        const shot = async (label) => {
          const bytes = await page.screenshot({
            path: join(out, label + ".jpg"),
            quality: env.COVERS ? 88 : 95,
            scale: "css",
          });
          assert(bytes.length > 8000);
        };
        await shot(file);
        if (env.COURSE) {
          const travel = () => page.locator("canvas").evaluate((c) => c.vesselTravel);
          const before = await travel();
          if (!env.CONTROLS) await page.keyboard.press("h");
          await page.getByTitle("Rivela", { exact: true }).click();
          await page
            .locator(".revealBody")
            .getByRole("button", { name: "Rotta", exact: true })
            .click();
          if (!env.CONTROLS) await page.keyboard.press("h");
          await page.waitForTimeout(425);
          await shot(file + "-rotta");
          assert.equal(await travel(), before);
          assert.deepEqual(errors, []);
        }
        if (env.STEPS)
          for (const [j, advance] of env.STEPS.split(",").entries()) {
            await page.evaluate((n) => window.tick(n), Number(advance));
            await page.waitForFunction(() => window.finish());
            await shot(file + "-" + (j + 1));
          }
        if (env.FULL) {
          await page.keyboard.press("h");
          await page
            .getByRole("button", { name: "Centra", exact: true })
            .click();
          await page.keyboard.press("h");
          await page.evaluate(() => window.tick(20));
          await page.waitForFunction(() => window.finish());
          await shot(file + "-intero");
        }
      }
  });
} finally {
  await server.close();
}
