// Single isolated context. Set KEEP_SHOTS=1 to retain the captures.
import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { decodeProject } from "../../src/app/project-file.mjs";
export async function streetCheck(place, lots, visit) {
  const server = await preview({
    preview: { port: 0, open: false, host: "127.0.0.1" },
  });
  const checkUI = async (b, out) => {
    const p = await b.newPage({
      viewport: { width: 992, height: 658 },
      acceptDownloads: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    let errors = [];
    p.setDefaultTimeout(10500);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error("PAGE", e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID")) {
        errors.push(m.text());
        console.error("CONSOLE", m.text().slice(-300));
      }
    });
    const item = (name, role = "button") =>
      p.getByRole(role, { name, exact: true });
    const d = () => p.locator("canvas").evaluate((c) => ({ ...c.dataset }));
    const sheet = p.getByRole("dialog"),
      views = item("Vedute", "combobox");
    const check = async (label) => {
      assert.deepEqual(errors, []);
      assert.equal(
        await p
          .locator("canvas")
          .evaluate((c) => c.getContext("webgl2").getError()),
        0,
      );
      const info = await p.evaluate(() => {
        let boxes = [
          ...document.querySelectorAll("footer button,aside button"),
        ].map((e) => {
          let b = e.getBoundingClientRect();
          return [e.title || e.textContent, b.x, b.right, b.top, b.bottom];
        });
        return {
          width: innerWidth,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          bad: boxes.filter(
            ([n, x, X, y, Y]) =>
              x < -0.5 ||
              X > innerWidth + 0.5 ||
              y < -0.5 ||
              Y > innerHeight + 0.5,
          ),
        };
      });
      assert(!info.overflow, label + " overflow");
      assert.deepEqual(
        info.bad,
        [],
        label + " clipped " + JSON.stringify(info.bad),
      );
    };
    const shot = async (n) => {
      await p.waitForTimeout(300);
      await p.screenshot({ path: out + "/" + n + ".jpg", quality: 94 });
      await check(n);
    };
    const ready = async () => {
      await p
        .locator(`canvas[data-ready][data-houses="${lots}"]`)
        .waitFor({ timeout: 30000 });
      await p.locator(".openingView").waitFor({ state: "detached" });
      await views.waitFor();
      await check("ready");
    };
    const read = async (n) => {
      await item("Luoghi").click();
      await sheet.waitFor();
      await p.waitForFunction(() =>
        [...document.querySelectorAll(".placesGrid img")].every(
          (i) => i.naturalWidth > 100,
        ),
      );
      if (n) await shot(n);
      const download = p.waitForEvent("download");
      await item("Esporta").click();
      const file = await download;
      const bytes = await readFile(await file.path());
      await file.delete();
      await p.keyboard.press("Escape");
      await sheet.waitFor({ state: "hidden" });
      return decodeProject(bytes.toString());
    };
    try {
      const url =
        "http://127.0.0.1:" +
        server.httpServer.address().port +
        "/?acqua&luogo=" +
        place;
      await p.goto(url);
      await ready();
      const waitBricks = async (old) =>
        p.waitForFunction((val) => {
          const c = document.querySelector("canvas").dataset;
          return c.population === "ready" && c.bricks !== val;
        }, old);
      await visit({ p, item, d, views, shot, read, ready, waitBricks, url });
    } catch (e) {
      await p
        .screenshot({ path: out + "/error.jpg", quality: 90 })
        .catch(() => {});
      console.error("FAIL", e.message.slice(0, 800));
      throw e;
    } finally {
      await p.close().catch(() => {});
    }
  };
  try {
    await withChrome(checkUI);
  } finally {
    await server.close();
  }
}
