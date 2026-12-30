import { preview } from "vite";
import assert from "node:assert/strict";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { join } from "node:path";
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const page = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      hasTouch: true,
      deviceScaleFactor: +(process.env.DPR ?? 1),
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error" || /GL_INVALID/.test(m.text())) {
        if (!errors.length) console.log(m.text().slice(-1350));
        errors.push(m.text().slice(-450));
      }
    });
    page.setDefaultTimeout(5800);
    const opts = {
      seed: 4,
      type: 3,
      bed: 3,
      boatMode: 0,
      tide: 0,
      wind: 0,
      tilt: 22,
      weather: 0,
      cloud: 7,
      hour: 14,
      depth: 3.5,
      relief: 3,
      season: 3,
      treeKind: 3,
      treeSize: 84,
      growth: 62,
      density: 88,
      round: 96,
      clarity: 86,
      fish: 2,
      fishCount: 14,
      fishSize: 100,
      school: [0, 0],
      leafFall: 0,
      sway: 0,
      marks: [
        [0, 0, 12, 0, 4, 0.94, 0.52, -1.23],
        [-7, -1, 5, 0, 4, 0.97, 0.66, 0.97],
        [1, 8, 6.6, 0, 4, 0.99, 0.67, 0.87],
        [8, 1, 6, 0, 4, 1, 0.78, 1.04],
        [6, -7.2, 5.7, 0, 4, 1, 0.8, 1.14],
      ],
      ...JSON.parse(process.env.PATCH ?? "{}"),
    };
    await page.addInitScript((s) => {
      if (!localStorage["isola.lab1"])
        localStorage["isola.lab1"] = JSON.stringify(s);
      let seed = 1278,
        clock = 1100;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      performance.now = () => clock;
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf(() => cb(clock));
      window.runFrames = (n, dt = 1000 / 60) =>
        new Promise((resolve) => {
          const f = () => {
            if (n-- > 0) {
              clock += dt;
              raf(f);
            } else raf(resolve);
          };
          raf(f);
        });
      // Independent control at the exact same instant. Omit only the two
      // instanced draws for which both locomotion attributes are active.
      const proto = WebGL2RenderingContext.prototype,
        draw = proto.drawElementsInstanced;
      const school = new WeakMap();
      proto.drawElementsInstanced = function (...args) {
        if (window.noBody) {
          const p = this.getParameter(this.CURRENT_PROGRAM);
          if (p && !school.has(p))
            school.set(
              p,
              this.getAttribLocation(p, "site") >= 0 &&
                this.getAttribLocation(p, "bearing") >= 0,
            );
          if (school.get(p)) {
            window.omitted++;
            return;
          }
        }
        return draw.apply(this, args);
      };
      const series = new Map();
      let firstMask;
      window.signature = async (name) => {
        window.noBody = true;
        window.omitted = 0;
        try {
          await window.runFrames(0);
          const { change } = window.view("control", name);
          const image = series.get(name),
            control = series.get("control");
          const mask = new Uint8Array(image.length / 4);
          let xor = 0;
          for (let i = 0; i < image.length; i += 4) {
            const pixel = i >> 2;
            mask[pixel] =
              Math.max(
                Math.abs(image[i] - control[i]),
                Math.abs(image[i + 1] - control[i + 1]),
                Math.abs(image[i + 2] - control[i + 2]),
              ) > 9;
            if (firstMask && mask[pixel] !== firstMask[pixel]) xor++;
          }
          firstMask = mask;
          return { change, xor, omitted: window.omitted };
        } finally {
          window.noBody = false;
          await window.runFrames(0);
        }
      };
      window.view = (name, prior) => {
        const canvas = document.querySelector("canvas");
        const gl = canvas.getContext("webgl2");
        const w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight;
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        const old = series.get(prior);
        if (["banco", "nuoto", "vuoto", "control"].includes(name))
          series.set(name, data);
        let change = 0,
          light = 0,
          scarlet = 0,
          sum = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (old) {
            const diff = Math.max(
              Math.abs(old[i] - data[i]),
              Math.abs(old[i + 1] - data[i + 1]),
              Math.abs(old[i + 2] - data[i + 2]),
            );
            if (diff > 9) change++;
            sum += diff;
          }
          if (data[i] > 171 && data[i + 1] > 169 && data[i + 2] > 164) light++;
          if (data[i] > 140 && data[i] > data[i + 1] * 1.48) scarlet++;
        }
        return {
          count: +(canvas.dataset.fish || 0),
          change,
          light,
          scarlet,
          sum,
          gl: gl.getError(),
          time: Math.round(clock),
        };
      };
    }, opts);
    const open = () => page.goto(server.resolvedUrls.local[0] + "?acqua");
    const wait = async () => {
      await page.waitForFunction(
        () => document.querySelector("canvas")?.dataset.population === "ready",
        null,
        { timeout: 16000 },
      );
      await page.evaluate(() => window.runFrames(4));
    };
    const state = () =>
      page.evaluate(() => JSON.parse(localStorage["isola.lab1"]));
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
    const tab = () => page.locator("aside button").first().click();
    const slide = (name, value) =>
      page.getByRole("slider", { name }).fill(String(value), { timeout: 5000 });
    async function shot(name, before, steps = 0) {
      await page.evaluate((n) => window.runFrames(n), steps);
      const v = await page.evaluate(
        async ([n, b]) => {
          await window.runFrames(0);
          return window.view(n, b);
        },
        [name, before],
      );
      console.log(name, v.count, v.change, v.light, v.gl, v.time);
      if (process.env.KEEP_SHOTS === "1") {
        await page.waitForTimeout(228);
        await page.screenshot({ path: join(out, name + ".jpg"), quality: 96 });
      }
      assert.deepEqual(errors.slice(0, 2), []);
      assert.equal(v.gl, 0);
      return v;
    }
    await open();
    await wait();
    if (!process.env.MOBILE) {
      await tab();
      await button("Da vicino");
      await page.keyboard.press("h");
      await shot("banco", null, 70);
      const first = await page.evaluate(() => window.signature("banco"));
      await shot("nuoto", "banco", +process.env.STEPS || 35);
      const next = await page.evaluate(() => window.signature("nuoto"));
      console.log("Maschere di nuoto", first, next);
      assert(first.omitted >= 2 && next.omitted >= 2);
      assert(
        first.change > 2100 &&
          next.change > 2100 &&
          next.xor > 0.26 * first.change,
      );
      if (process.env.POND) {
        await page.keyboard.press("h");
        const counts = () =>
          page
            .locator("canvas")
            .evaluate((c) =>
              [c.dataset.pads, c.dataset.flowers, c.dataset.reeds].map(Number),
            );
        const first = await counts();
        assert.equal(first[0], 0);
        await button("Giardino");
        await button("Ninfee");
        await page.mouse.move(545, 555);
        assert.equal(
          await page.locator("canvas").getAttribute("data-plot"),
          "valid",
        );
        await page.mouse.click(545, 555);
        await wait();
        const planted = await counts();
        console.log("Ninfee, fiori, rosette", planted);
        assert(planted[0] > 0 && planted[1] > 0 && planted[2] > 0);
        const marks = (await state()).garden;
        assert.equal(marks.length, 1);
        assert.equal(marks[0][0], 9);
        await button("Annulla");
        await wait();
        assert.deepEqual(await counts(), first);
        await button("Ripeti");
        await wait();
        assert.deepEqual(await counts(), planted);
        await button("Radura");
        await page.touchscreen.tap(545, 555);
        await wait();
        assert.equal((await counts())[0], 0);
        await button("Annulla");
        await wait();
        assert.deepEqual(await counts(), planted);
        await page.locator("aside button").nth(1).click();
        await slide(/Erbe sommerse/, 0);
        await wait();
        assert.equal((await counts())[2], 0);
        await slide(/Ninfee spontanee/, 74);
        await wait();
        const auto = await counts();
        assert(auto[0] > planted[0]);
        await tab();
        await choose(page, "Pesci", "Nessuno");
        await page.keyboard.press("h");
        await shot("ninfee", null, 25);
        await page.keyboard.press("h");
        await page.waitForTimeout(330);
        await page.reload();
        await wait();
        assert.deepEqual(await counts(), auto);
        assert.deepEqual((await state()).garden, marks);
        await tab();
        await choose(page, "Ambiente", "Oceano");
        await wait();
        assert.equal((await counts())[0], 0);
        assert.equal((await state()).specimen === 9, false);
        assert.deepEqual(errors, []);
        console.log(
          "OK · ninfee a mano, tocco, radura, annulla, spontanee, senza pesci, riapertura, oceano",
        );
        return;
      }
      if (process.env.VIEWS) return;
      await page.keyboard.press("h");
      await tab();
      await choose(page, "Pesci", "Nessuno");
      await page.keyboard.press("h");
      await page.locator("main.hide").waitFor();
      const off = await shot("vuoto", "nuoto");
      assert.equal(off.change, next.change);
      assert(!off.count && off.change > 2900);
      const still = await shot("fermo", "vuoto");
      assert.equal(still.change, 0);
      await page.keyboard.press("h");
      await page.waitForTimeout(335);
      await choose(page, "Pesci", "Carpe koi");
      await slide(/Numero/, 24);
      await slide(/Dimensioni/, 125);
      await slide(/Vivacità/, 82);
      const on = await shot("koi", "vuoto");
      assert.equal(on.count, 24);
      assert(on.change > off.change * 1.1);
      await button("Sposta banco");
      await page.mouse.move(545, 555);
      await page.locator(".placement-tip[data-valid=yes]").waitFor();
      await page.mouse.click(545, 555);
      await page.waitForTimeout(100);
      const placed = (await state()).school;
      console.log("Banco", placed);
      assert(placed && Math.hypot(...placed) > 0.15);
      await button("Annulla");
      assert.deepEqual((await state()).school, [0, 0]);
      await button("Ripeti");
      assert.deepEqual((await state()).school, placed);
      await page.reload();
      await wait();
      assert.deepEqual((await state()).school, placed);
      await tab();
      for (const [scene, kind] of [
        ["Caraibi", "Chirurghi blu"],
        ["Fiume", "Trote fario"],
        ["Oceano", "Sgombri"],
        ["Laguna", "Chirurghi blu"],
      ]) {
        await choose(page, "Ambiente", scene);
        await page.waitForFunction(
          () => document.querySelector("canvas").dataset.population === "ready",
        );
        await page
          .getByRole("combobox", { name: "Pesci" })
          .getByText(kind)
          .waitFor({ timeout: 3000 });
        await button("Da vicino");
        await page.keyboard.press("h");
        const frame = await shot(scene, null, 47);
        assert(frame.count > 0);
        await page.keyboard.press("h");
        await tab();
      }
      await button("Centra");
      await page.evaluate(() => window.runFrames(65));
    } else await tab();
    await page.setViewportSize({ width: 360, height: 740 });
    await choose(page, "Ambiente", "Lago alpino");
    console.log("mobile", await state().then((s) => [s.type, s.fish]));
    const menu = page.getByRole("combobox", { name: "Pesci" });
    await menu.click();
    await page.waitForTimeout(305);
    console.log(
      "menu",
      await menu.getAttribute("aria-expanded"),
      await page.getByRole("option").allTextContents(),
    );
    await shot("menu");
    await page.getByRole("option", { name: "Carpe koi" }).click();
    await page.getByRole("button", { name: "Sposta banco" }).tap();
    const pending = page.getByRole("button", {
      name: "Annulla posa",
      exact: true,
    });
    await pending.waitFor();
    await shot("posa");
    await page.touchscreen.tap(13, 148);
    await page.getByText("Scegli acqua", { exact: false }).waitFor();
    await shot("errore");
    await page.touchscreen.tap(97, 351);
    await pending.waitFor({ state: "hidden", timeout: 1300 });
    assert((await state()).school?.length === 2);
    await page.waitForTimeout(210);
    await shot("mobile");
    assert.deepEqual(errors.slice(0, 2), []);
    console.log(
      "OK · quattro specie, moto, camera, posa, riapertura, cinque ambienti, mouse e tocco",
    );
  });
} finally {
  await server.close();
}
