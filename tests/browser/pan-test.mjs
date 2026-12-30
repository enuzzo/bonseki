import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { strict as assert } from "node:assert";
import { join } from "node:path";
import { cove } from "../../src/places/camera-scene.mjs";

const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const page = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(-800));
    });
    const url = "http://127.0.0.1:" + server.httpServer.address().port + "/";
    const button = (name) => page.getByRole("button", { name, exact: true });
    const press = (name) => button(name).click();
    const canvas = page.locator("canvas");
    const lock = () => canvas.getAttribute("data-focus");
    const draw = async () =>
      page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
    const panState = () => canvas.getAttribute("data-pan");
    const grab = async (name) =>
      page.screenshot({ path: join(out, name + ".png"), scale: "css" });
    const save = () => page.evaluate((k) => localStorage[k], cove.key);
    // Inspect the matrix and the actual focus marker sent to the GPU.
    // No motion is inferred from mouse events alone.
    await page.addInitScript(() => {
      const p = WebGL2RenderingContext.prototype,
        location = p.getUniformLocation,
        loc = new WeakMap();
      p.getUniformLocation = function (program, name) {
        const l = location.call(this, program, name);
        if (
          l &&
          (name === "worldToClip" ||
            name === "reticle" ||
            name === "viewMatrix")
        )
          loc.set(l, name);
        return l;
      };
      for (const type of ["uniformMatrix4fv", "uniform3f", "uniform3fv"]) {
        const set = p[type];
        p[type] = function (id, ...args) {
          const n = loc.get(id);
          if (n)
            window[n] = Array.from(
              type === "uniformMatrix4fv"
                ? args[1]
                : type === "uniform3f"
                  ? args
                  : args[0],
            );
          return set.call(this, id, ...args);
        };
      }
    });
    const read = async () => {
      await draw();
      return page.evaluate(() => ({
        m: window.worldToClip,
        r: window.reticle,
        v: window.viewMatrix,
      }));
    };
    const drag = async (dx, dy, up = null, x = 690, y = 480) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
      if (up) await page.keyboard.up(up);
      await page.mouse.move(x + dx, y + dy, { steps: 4 });
      await page.mouse.up();
    };
    const verify = (a, b, dx, dy) => {
      for (let i = 0; i < 12; i++)
        assert(Math.abs(a.m[i] - b.m[i]) < 1e-5, "Rotazione o focale alterata");
      const x = b.r[0] - a.r[0],
        y = a.r[1] - b.r[1];
      console.log(
        "Punto fissato · richiesta",
        dx,
        dy,
        "· GPU",
        x.toFixed(2),
        y.toFixed(2),
      );
      assert(Math.abs(x - dx) < 0.1 && Math.abs(y - dy) < 0.1);
    };
    const fit = async (width, height = 844) => {
      await page.setViewportSize({ width, height });
      await draw();
      const bugs = await page.evaluate(() => {
        const rect = (el) => el.getBoundingClientRect();
        const controls = [
          ...document.querySelectorAll(
            "nav,aside,footer,section button,header,.peek",
          ),
        ].filter((el) => el.clientWidth && el.clientHeight);
        const off = controls.filter(
          (el) => rect(el).left < -0.5 || rect(el).right > innerWidth + 0.5,
        );
        const over = controls
          .filter((el) => el.tagName !== "NAV")
          .filter((el) => {
            const n = rect(document.querySelector("nav")),
              b = rect(el);
            return (
              Math.min(n.right, b.right) > Math.max(n.left, b.left) &&
              Math.min(n.bottom, b.bottom) > Math.max(n.top, b.top)
            );
          });
        return [...off, ...over].map((el) => [
          el.tagName,
          el.textContent,
          rect(el).x,
          rect(el).right,
        ]);
      });
      if (bugs.length) console.log("Interfaccia", width, bugs);
      return bugs.length;
    };
    await page.goto(url + "?acqua&scatto=caraibi", { timeout: 60000 });
    await page.waitForFunction(
      () => document.querySelector("#meter")?.textContent,
      null,
      { timeout: 80000 },
    );
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    const original = await save();
    await page.mouse.click(545, 250);
    await page.locator('canvas[data-focus="spot"]').waitFor({ timeout: 8000 });
    await page.keyboard.press("f");
    await page.locator(".focus-chip").waitFor();
    let a = await read();
    assert(a.r && a.m, "Lettura del mirino");
    await grab("a");
    await page.keyboard.down("Space");
    assert.equal(await panState(), "ready");
    await drag(164, 74, "Space");
    assert.equal(await panState(), null);
    let b = await read();
    verify(a, b, 164, 74);
    assert.equal(await lock(), "spot");
    await grab("b");
    await page.mouse.move(575, 444);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(459, 410, { steps: 7 });
    await page.mouse.up({ button: "right" });
    verify(b, await read(), -116, -34);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(575, 444, { steps: 7 });
    await page.mouse.up({ button: "right" });
    verify(b, await read(), 0, 0);
    await press("Sposta vista");
    await page.mouse.click(680, 370);
    await drag(-164, -74);
    verify(b, await read(), -164, -74);
    assert.equal(await lock(), "spot");
    await press("Terreno");
    await press("Alza");
    await page.keyboard.down("Space");
    assert.equal(await panState(), "ready");
    await drag(40, 20);
    await page.keyboard.up("Space");
    assert.equal(await button("Alza").getAttribute("aria-pressed"), "true");
    await page.keyboard.down("Control");
    await drag(-40, -20);
    await page.keyboard.up("Control");
    assert.equal(await save(), original);
    verify(a, await read(), 0, 0);
    await page.mouse.move(595, 395);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(690, 440, { steps: 6 });
    await page.mouse.up({ button: "right" });
    verify(a, await read(), 95, 45);
    assert.equal(await save(), original);
    await grab("pennello");
    await page.keyboard.press("Escape");
    await press("Barca");
    await press("Sposta");
    await page.keyboard.down("Space");
    await drag(54, 0);
    await page.keyboard.up("Space");
    await button("Annulla posa").waitFor({ timeout: 3000 });
    assert.equal(await save(), original);
    await press("Annulla posa");
    await press("Da vicino");
    await page.waitForTimeout(1000);
    await page.keyboard.down("Space");
    a = await read();
    await drag(85, 28);
    await page.keyboard.up("Space");
    b = await read();
    assert(Math.abs(a.m[12] - b.m[12]) > 0.1);
    await page.waitForTimeout(800);
    assert.deepEqual(
      (await read()).m,
      b.m,
      "La camera è tornata a seguire la barca",
    );
    await grab("libera");
    await press("Centra");
    await press("Terreno");
    await press("Alza");
    await page.keyboard.down("Space");
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await page.keyboard.up("Space");
    assert.equal(await panState(), null);
    await drag(-48, 0);
    await page.waitForFunction(
      (k) => JSON.parse(localStorage[k] || "{}").marks?.length > 0,
      cove.key,
    );
    await press("Chiudi");
    await press("Annulla");
    assert.equal(JSON.parse(await save()).marks.length, 0);
    await press("Ruota");
    await page.keyboard.press("Tab");
    assert.equal(
      await page.evaluate(() =>
        document.activeElement.getAttribute("aria-label"),
      ),
      "Sposta vista",
    );
    await page.keyboard.press("Space");
    assert.equal(
      await button("Sposta vista").getAttribute("aria-pressed"),
      "true",
    );
    let cuts = 0;
    for (const w of [
      1280, 1220, 1170, 1153, 1060, 1024, 840, 780, 520, 425, 390, 375, 365,
      360, 320, 390,
    ])
      cuts += await fit(w);
    const touch = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) =>
      touch.send("Input.dispatchTouchEvent", { type, touchPoints });
    a = await read();
    await send("touchStart", { id: 1, x: 170, y: 384 });
    await send("touchMove", { id: 1, x: 224, y: 413 });
    await send("touchEnd");
    b = await read();
    assert.notDeepEqual(a.m, b.m);
    assert.equal(await lock(), "auto");
    await grab("mobile");
    await press("Ruota");
    await send(
      "touchStart",
      { id: 2, x: 120, y: 390 },
      { id: 3, x: 240, y: 390 },
    );
    await send(
      "touchMove",
      { id: 2, x: 85, y: 418 },
      { id: 3, x: 205, y: 418 },
    );
    await send("touchEnd");
    assert.notDeepEqual((await read()).m, b.m);
    assert.equal(await lock(), "auto");
    await touch.detach();
    console.log(
      "OK · selezione, Spazio, Ctrl, posa, inseguimento, pennello, tasto e touch",
    );
    for (const [path, key] of [
      ["", "isola2"],
      ["?cala", "cala1"],
    ]) {
      await page.goto(url + path, { timeout: 60000 });
      await page.waitForFunction((k) => !!localStorage[k], key, {
        timeout: 60000,
      });
      await page.evaluate(() => document.fonts.ready);
      for (const w of [320, 390, 768, 981, 1161, 1280, 1376])
        cuts += await fit(w);
      const data = await page.evaluate((k) => localStorage[k], key);
      await press("Sposta vista");
      const start = (await read()).v;
      await drag(97, -40);
      assert.notDeepEqual((await read()).v, start);
      await press("Alza");
      await page.keyboard.down("Space");
      await drag(-60, 12, "Space");
      assert.equal(await page.evaluate((k) => localStorage[k], key), data);
      await grab(key);
    }
    assert.deepEqual(errors, []);
    assert.equal(cuts, 0, "Controlli fuori dal set o sovrapposti");
    console.log("OK · Borgo e Cala · barre da 320 a 1376 px");
  });
} finally {
  await server.close();
}
