import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { join } from "node:path";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const page = await b.newPage({
      viewport: { width: 1376, height: 997 },
      hasTouch: true,
      deviceScaleFactor: Number(process.env.DPR ?? 1),
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error" || /GL_INVALID/.test(m.text())) {
        if (!errors.length) console.log(m.text().slice(-800));
        errors.push(m.text().slice(-160));
      }
    });
    page.setDefaultTimeout(5600);
    await page.addInitScript(
      () =>
        (localStorage["isola.lab1"] ??= JSON.stringify({
          type: 4,
          bed: 4,
          landform: 4,
          seed: 1,
          depth: 4,
          relief: 6,
          boatMode: 0,
          tide: 2,
          hour: 15,
          treeKind: 2,
          growth: 42,
          weather: 0,
          clarity: 68,
          current: 1.75,
          cloud: 7,
        })),
    );
    const c = page.locator("canvas");
    const config = () =>
      page.evaluate(() => JSON.parse(localStorage["isola.lab1"]));
    const get = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => get(name).click();
    const shot = async (label) => {
      await page.waitForTimeout(305);
      const counts = await c.evaluate((el) => [
        +el.dataset.paths,
        +el.dataset.spans,
        +el.dataset.pathTriangles,
        el.getContext("webgl2").getError(),
      ]);
      if (process.env.KEEP_SHOTS)
        await page.screenshot({
          path: join(out, label + ".jpg"),
          quality: 95,
          scale: "css",
        });
      console.log(label, counts);
      assert.deepEqual(errors, []);
      assert.equal(counts[3], 0);
      return counts;
    };
    const wait = async () => {
      await page.waitForFunction(
        () => document.querySelector("canvas")?.dataset.population === "ready",
        null,
        { timeout: 16000 },
      );
      assert.deepEqual(errors, []);
    };
    async function drag(x, y, u, v, button = "left", straight = false) {
      await page.mouse.move(x, y);
      if (straight) await page.keyboard.down("Shift");
      await page.mouse.down({ button });
      await page.mouse.move(u, v, { steps: 14 });
      await page.mouse.up({ button });
      if (straight) await page.keyboard.up("Shift");
    }
    await page.goto(server.resolvedUrls.local[0] + "?acqua");
    await wait();
    await click("Terreno");
    await click("Sentiero");
    await shot("strumenti");
    await choose(page, "Su terra", "Lastre");
    await choose(page, "Ponte", "Vermiglio");
    await page
      .getByRole("slider", { name: "Larghezza", exact: true })
      .fill("2");
    await click("Chiudi");
    await page.waitForTimeout(340);
    await drag(402, 498, 1061, 492);
    await wait();
    let path = (await config()).paths[0];
    const first = await shot("attraversa");
    assert.equal(first[0], 1);
    assert(first[1] > 0 && first[2] > 500);
    assert.equal(path.width, 2);
    assert.equal(path.paving, 1);
    assert.equal(path.bridge, 2);
    assert(path.points.length >= 2);
    await click("Annulla");
    await wait();
    assert.deepEqual((await shot("annulla")).slice(0, 3), [0, 0, 0]);
    await click("Ripeti");
    await wait();
    assert.deepEqual(await shot("ripeti"), first);
    await page.touchscreen.tap(688, 494);
    await get("Togli sentiero").waitFor();
    await choose(page, "Ponte", "Pietra");
    await wait();
    await shot("pietra");
    await click("Parapetto");
    await wait();
    assert.equal((await config()).paths[0].rail, 0);
    await click("Chiudi");
    await page.waitForTimeout(346);
    await page.mouse.move(580, 565);
    await page.mouse.down();
    await page.mouse.move(770, 584, { steps: 8 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal((await config()).paths.length, 1);
    // Temporary pan while drawing is selected. Leave the right button to the hand.
    await drag(771, 461, 687, 473, "right");
    assert.equal((await config()).paths.length, 1);
    await drag(486, 383, 900, 387, "left", true);
    await wait();
    const saved = (await config()).paths;
    assert.equal(saved.length, 2);
    assert.equal(saved[1].points.length, 2);
    assert((await shot("doppio"))[1] >= 2);
    await page.reload();
    await wait();
    assert.deepEqual((await config()).paths, saved);
    await click("Terreno");
    await click("Sentiero");
    await click("Chiudi");
    await page.waitForTimeout(340);
    await page.mouse.click(681, 495);
    await click("Togli sentiero");
    await wait();
    assert.equal((await config()).paths.length, 1);
    await click("Annulla");
    await wait();
    assert.deepEqual((await config()).paths, saved);
    await click("Chiudi");
    for (const w of [
      1160, 1120, 990, 876, 781, 780, 599, 591, 575, 390, 360, 320,
    ]) {
      await page.setViewportSize({ width: w, height: w > 780 ? 768 : 740 });
      await page.waitForTimeout(345);
      const bad = await page.evaluate(() => {
        const rect = (el) => el.getBoundingClientRect();
        const f = document.querySelector(".tool-shelf");
        const items = Array.from(
          document.querySelectorAll(
            "header,aside,nav,footer,.tool-shelf,.peek",
          ),
        )
          .map(rect)
          .filter((r) => r.width > 0);
        const b = [];
        for (const el of f.querySelectorAll("button")) {
          if (
            rect(el).left < 0 ||
            rect(el).right > innerWidth ||
            el.scrollWidth > el.clientWidth + 1
          )
            b.push([
              el.getAttribute("aria-label"),
              el.scrollWidth,
              rect(el).width,
            ]);
        }
        for (const r of items)
          for (const t of items)
            if (
              r !== t &&
              Math.min(r.right, t.right) - Math.max(r.left, t.left) > 1 &&
              Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 1
            )
              b.push([r.toJSON(), t.toJSON()]);
        return b;
      });
      if (w === 320 || w === 781 || bad.length) await shot("barra-" + w);
      if (bad.length) console.log(w, bad.slice(0, 2));
      assert.equal(bad.length, 0);
    }
    await click("Sentiero");
    await shot("regola-320");
    await choose(page, "Ponte", "Legno");
    await click("Chiudi");
    assert.deepEqual(errors, []);
    console.log(
      "OK · sentieri, ponti, tocco, gesto interrotto, spostamento, modifica, ripristino, 12 larghezze.",
    );
  });
} finally {
  await server.close();
}
