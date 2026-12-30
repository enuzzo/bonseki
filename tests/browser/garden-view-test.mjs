import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const width = 1376,
      height = 997;
    const p = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      hasTouch: true,
      acceptDownloads: true,
    });
    const errors = [];
    p.setDefaultTimeout(7500);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID")) {
        errors.push(m.text());
        console.error(m.text().slice(-340));
      }
    });
    const start = {
      type: 4,
      bed: 4,
      landform: 4,
      relief: 6,
      depth: 4,
      seed: 1,
      theme: 3,
      cloud: 9,
      hour: 15,
      boatMode: 0,
      tide: 2,
      wind: 4,
      clarity: 56,
      growth: 0,
    };
    await p.addInitScript((s) => {
      localStorage["isola.lab1"] ??= JSON.stringify(s);
    }, start);
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage["isola.lab1"]));
    const el = p.locator("canvas");
    const info = () => el.evaluate((c) => ({ ...c.dataset }));
    const get = (name) => p.getByRole("button", { name, exact: true });
    const click = async (name) => get(name).click();
    const wait = async () => {
      await p.waitForFunction(
        () =>
          document.querySelector("canvas")?.dataset.population === "ready" &&
          document.querySelector("canvas")?.dataset.flow === "ready",
      );
      await p.waitForTimeout(140);
      assert.deepEqual(errors, []);
      const gpu = await el.evaluate((c) => c.getContext("webgl2").getError());
      assert.equal(gpu, 0);
      return info();
    };
    const shot = async (label) => {
      await p.waitForTimeout(380);
      await p.screenshot({ path: join(out, label + ".jpg"), quality: 96 });
    };
    const drag = async (x, y, dx, dy, button = "left", steps = 11) => {
      await p.mouse.move(x, y);
      await p.mouse.down({ button });
      await p.mouse.move(x + dx, y + dy, { steps });
      await p.mouse.up({ button });
    };
    const ready = await wait();
    assert.equal(ready.trees, "0");
    await shot("inizio");
    await click("Giardino");
    await p.waitForTimeout(390);
    await p.mouse.move(1052, 489);
    console.log("anteprima", (await info()).plot);
    await shot("strumenti");
    await click("Regola giardino");
    await shot("taglia");
    await p.getByRole("slider", { name: /Taglia/ }).fill("106");
    await click("Chiudi");
    await p.waitForTimeout(270);
    await p.mouse.move(690, 499);
    await shot("acqua");
    await p.mouse.click(690, 499);
    assert.equal((await state()).garden.length, 0);
    await p.mouse.click(1052, 489);
    const planted = await wait();
    assert.equal(planted.trees, "1");
    console.log("prima pianta", (await state()).garden[0]);
    await shot("ciliegio");
    await click("Abete");
    await drag(315, 464, 160, 197);
    const line = await wait();
    const n = (await state()).garden.length;
    console.log("filare", n, line.planted, line.trees);
    assert(n > 2);
    await shot("filare");
    await p.keyboard.press("Control+z");
    assert.equal((await wait()).trees, "1");
    await p.keyboard.press("Meta+Shift+z");
    assert.equal((await wait()).trees, line.trees);
    await click("Radura");
    await p.mouse.click(1052, 489);
    assert.equal(+(await wait()).trees, +line.trees - 1);
    await click("Annulla");
    assert.equal((await wait()).trees, line.trees);
    const before = await state();
    await drag(305, 616, 37, 44, "right");
    await p.keyboard.down("Space");
    await drag(342, 660, -37, -44);
    await p.keyboard.up("Space");
    assert.deepEqual((await state()).garden, before.garden);
    await click("Centra");
    await click("Fiori");
    await drag(1061, 503, -132, 4);
    const after = await wait();
    console.log("fiori", after.ground);
    assert(+after.ground.split(",")[0] > 0);
    await p.mouse.move(872, 490);
    await shot("fiori");
    await click("Palma");
    await p.touchscreen.tap(1112, 504);
    await shot("palma");
    assert.equal(+(await wait()).trees, +line.trees + 1);
    const saved = await state();
    await p.reload();
    assert.equal(+(await wait()).trees, +line.trees + 1);
    assert.deepEqual((await state()).garden, saved.garden);
    await click("Giardino");
    for (const w of [1024, 876, 855, 795, 781, 768, 591, 390, 320]) {
      await p.setViewportSize({ width: w, height: w > 780 ? 768 : 812 });
      await p.waitForTimeout(340);
      const bad = await p.evaluate(() => {
        let a = Array.from(
          document.querySelectorAll(
            "header, aside, footer, nav, .tool-shelf, .peek, .garden-note",
          ),
        )
          .map((e) => [e.className || e.tagName, e.getBoundingClientRect()])
          .filter(([, r]) => r.width > 0);
        const bad = [];
        for (const [n, b] of a) {
          if (b.x < -0.5 || b.right > innerWidth + 0.5) bad.push(n);
          for (const [m, c] of a)
            if (
              n !== m &&
              Math.min(c.right, b.right) - Math.max(c.left, b.left) > 0.5 &&
              Math.min(c.bottom, b.bottom) - Math.max(c.top, b.top) > 0.5
            )
              bad.push([n, m]);
        }
        return bad;
      });
      await shot("nav-" + w);
      if (bad.length) console.log(w, bad);
      assert.deepEqual(bad, []);
    }
    await click("Regola giardino");
    await shot("regola-320");
    await click("Terreno");
    await click("Dipingi");
    await shot("dipingi-320");
    assert.deepEqual(errors, []);
    console.log(
      "OK · scatto, acqua, tocco, modifica, tasti, radura, gesti, ripristino, layout",
    );
  });
} finally {
  await server.close();
}
