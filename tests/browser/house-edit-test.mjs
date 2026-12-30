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
    p.setDefaultTimeout(13000);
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
      growth: 24,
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
    await wait();

    const lot = async () => (await state()).houses || [];
    const center = async (selector) => {
      const b = await p.locator(selector).boundingBox();
      assert(b, "Elemento assente " + selector);
      return [b.x + b.width / 2, b.y + b.height / 2];
    };
    const keyboard = async (k) => {
      await p.keyboard.press(k);
      await wait();
    };
    const slider = async (name, n) => {
      await p.getByRole("slider", { name, exact: true }).fill(String(n));
      await wait();
    };
    await click("Casa");
    await p.waitForTimeout(380);
    await click("Giapponese");
    await p.mouse.move(976, 502);
    await shot("posa");
    assert.equal((await info()).lot, "new");
    await p.mouse.click(976, 502);
    const first = await wait();
    await shot("kyoto");
    console.log("Prima casa", first.houses, (await lot())[0]);
    assert.equal(first.houses, "1");
    assert.equal((await lot())[0].style, 1);
    const [x, y] = await center(".lot-height");
    await drag(x, y, 0, -38);
    await wait();
    assert.equal((await lot())[0].floors, 3);
    await shot("tre");
    await p.keyboard.press("Control+z");
    assert.equal((await lot())[0].floors, 2);
    await wait();
    await click("Orienta l’ingresso");
    assert.equal((await lot())[0].angle, 270);
    await wait();
    const [ax, ay] = await center(".lot-angle");
    await drag(ax, ay, 43, -23);
    await wait();
    console.log("Orienta", (await lot())[0].angle);
    assert.notEqual((await lot())[0].angle, 270);
    await click("Faro");
    await wait();
    assert.equal((await lot())[0].style, 3);
    await keyboard("Control+z");
    assert.equal((await lot())[0].style, 1);
    await keyboard("Meta+Shift+z");
    assert.equal((await lot())[0].style, 3);
    await click("Contemporanea");
    await wait();
    assert.equal((await lot())[0].style, 2);
    await click("Regola casa");
    await p.waitForTimeout(345);
    await slider("Larghezza", 10);
    await slider("Profondità", 6.5);
    await slider("Orientamento", 219);
    const edited = (await lot())[0];
    assert.deepEqual([edited.w, edited.d, edited.angle], [10, 6.5, 219]);
    assert.equal(
      await p
        .getByRole("slider", { name: "Profondità", exact: true })
        .inputValue(),
      "6.5",
    );
    await click("Cambia variante");
    await wait();
    await shot("regola");
    assert.equal((await lot())[0].variant, 2);
    await click("Chiudi");
    await p.waitForTimeout(281);
    await click("Nuova casa");
    await click("Medievale");
    const prior = await lot();
    await p.mouse.move(553, 558);
    await p.mouse.down();
    await p.mouse.move(706, 657, { steps: 10 });
    await shot("sagoma");
    await p.keyboard.press("Escape");
    await p.mouse.up();
    assert.deepEqual(await lot(), prior);
    await drag(553, 558, 153, 99);
    await wait();
    await shot("due");
    console.log("Trascinamento", await lot());
    assert.equal((await lot()).length, 2);
    assert((await lot())[1].w !== 6 || (await lot())[1].d !== 6.5);
    const second = await lot();
    await keyboard("Control+z");
    assert.deepEqual(await lot(), prior);
    await keyboard("Meta+Shift+z");
    assert.deepEqual(await lot(), second);
    await p.mouse.click(976, 458);
    await wait();
    await shot("scelta");
    assert.equal((await lot()).length, 2);
    assert.equal(
      await get("Contemporanea").getAttribute("aria-pressed"),
      "true",
    );
    await drag(976, 461, -72, 32);
    await wait();
    await shot("spostata");
    const moved = await lot();
    console.log("Spostamento", moved[0]);
    assert.notEqual(moved[0].x, second[0].x);
    assert.equal(moved.length, 2);
    await p.mouse.move(904, 482);
    await p.mouse.down();
    await p.mouse.move(552, 540, { steps: 10 });
    await shot("urto");
    console.log("Verifica ingombri", (await info()).lot);
    assert.equal((await info()).lot, "occupied");
    await p.mouse.up();
    assert.deepEqual(await lot(), moved);
    await drag(420, 420, -54, -21, "right");
    await p.keyboard.down("Space");
    await drag(522, 331, 54, 21);
    await p.keyboard.up("Space");
    assert.deepEqual(await lot(), moved);
    await click("Togli casa");
    assert.equal((await wait()).houses, "1");
    await click("Annulla");
    assert.equal((await wait()).houses, "2");
    await p.reload();
    await wait();
    assert.deepEqual(await lot(), moved);
    await click("Casa");
    await p.touchscreen.tap(382, 420);
    await wait();
    assert.equal((await lot()).length, 3);
    await shot("tocco");
    await click("Nuova casa");
    await p.mouse.move(620, 367);
    const atEdge = await info();
    console.log("Tocco", atEdge.houses, atEdge.lot);
    for (const w of [1164, 1040, 1024, 860, 781, 768, 440, 390, 360, 320]) {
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

    await click("Regola casa");
    await shot("regola-320");
    assert(
      await p
        .locator("article .house-sample")
        .evaluate(
          (el) =>
            getComputedStyle(el).backgroundImage ===
            getComputedStyle(document.querySelector(".housing .house-sample"))
              .backgroundImage,
        ),
    );
    assert((await p.locator("article").boundingBox()).height < 281);

    assert.deepEqual(errors, []);
    console.log(
      "OK · posa, scelta, taglia, altezza, orientamento, urti, annullamento, pannelli e persistenza",
    );
  });
} finally {
  await server.close();
}
