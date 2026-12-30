import assert from "node:assert/strict";
import { streetCheck } from "./supporto/strada-ui.mjs";
import { choose } from "./choice-test.mjs";

await streetCheck(
  "tokyo",
  18,
  async ({ p, item, d, shot, read, ready, url }) => {
    const count = async (n) =>
      p.waitForFunction((k) => {
        const c = document.querySelector("canvas").dataset;
        return c.population === "ready" && Number(c.courts) === k;
      }, n);
    const hover = async (x, y, expected) => {
      await p.mouse.move(x, y);
      await p.waitForTimeout(260);
      console.log("anello", x, y, (await d()).plot);
      assert.equal((await d()).plot, expected);
    };
    const button = (n) => item(n);
    const range = (n) => item(n, "slider");
    const home = async (k, n) => {
      const r = range(k);
      await r.press("Home");
      for (let i = 0; i < n; ++i) await r.press("ArrowRight");
      console.log(k, await r.inputValue());
    };
    const centre = [496, 388];
    await count(9);
    const base = (await read()).state;
    await choose(p, "Vedute", "Muschio e quarzo");
    await shot("01-muschio");
    console.log("occhio", (await read()).pose.eye);
    await choose(p, "Vedute", "Giardino di casa");
    await button("Giardino").click();
    await button("Radura").click();
    await shot("02-radura");
    await p.touchscreen.tap(...centre);
    await count(8);
    await shot("03-libera");
    await button("Corte zen").tap();
    await button("Regola giardino").click();
    await range("Raggio").press("End");
    await shot("04-regola");
    await button("Chiudi").click();
    await hover(...centre, "invalid");
    await shot("05-passo");
    await p.mouse.click(...centre);
    assert.equal((await d()).courts, "8");
    await button("Regola giardino").click();
    await home("Raggio", 16);
    await range("Altezza rocce").press("ArrowRight");
    const factor = Number(await range("Altezza rocce").inputValue()) / 100;
    await button("Chiudi").click();
    await hover(...centre, "valid");
    await shot("06-anello");
    await p.mouse.click(...centre);
    await count(9);
    await shot("07-impianto");
    await p.keyboard.press("Control+z");
    await count(8);
    await p.keyboard.press("Control+Shift+z");
    await count(9);
    await p.keyboard.press("Escape");
    const changed = (await read()).state;
    assert.equal(changed.garden.length, base.garden.length + 2);
    assert.deepEqual(changed.garden.slice(0, -2), base.garden);
    assert.equal(changed.garden.at(-2)[0], 0);
    const [kind, x, z, size, r] = changed.garden.at(-1);
    assert.deepEqual([kind, size, r], [10, factor, 1.25]);
    console.log("corte", x, z, size, r);
    await p.reload();
    await ready();
    await count(9);
    assert.deepEqual((await read()).state, changed);
    await p.goto(url);
    await ready();
    await count(9);
    assert.deepEqual((await read()).state, base);
    await choose(p, "Vedute", "Giardino di casa");
    await button("Giardino").tap();
    const pine = button("Pino nero");
    await pine.press("Enter");
    await button("Regola giardino").click();
    await home("Taglia", 4);
    await range("Distanza").press("ArrowLeft");
    await button("Chiudi").click();
    await hover(...centre, "valid");
    await shot("08-pino");
    await p.touchscreen.tap(...centre);
    await count(8);
    await p.mouse.move(900, 40);
    await shot("09-piantato");
    await p.keyboard.press("Control+z");
    await count(9);
    await p.keyboard.press("Control+Shift+z");
    await count(8);
    await p.keyboard.press("Escape");
    const tree = (await read()).state;
    assert.deepEqual(tree.garden.slice(0, -1), base.garden);
    assert.equal(tree.garden.at(-1)[0], 11);
    assert.equal(tree.garden.at(-1)[3], 0.44);
    await p.reload();
    await ready();
    await count(8);
    assert.deepEqual((await read()).state, tree);
    await p.goto(url);
    await ready();
    await count(9);
    assert.deepEqual((await read()).state, base);
    await choose(p, "Vedute", "Muschio e quarzo");
    await button("Giardino").tap();
    await button("Corte zen").tap();
    for (const [width, height] of [
      [320, 617],
      [390, 744],
      [740, 358],
      [811, 786],
      [1030, 792],
    ]) {
      await p.setViewportSize({ width, height });
      for (const b of [
        pine,
        button("Corte zen"),
        button("Radura"),
        button("Regola giardino"),
      ]) {
        const box = await b.boundingBox();
        assert(
          box &&
            box.x >= -0.5 &&
            box.y >= 0 &&
            box.x + box.width <= width + 0.5 &&
            box.y + box.height <= height + 0.5,
          JSON.stringify({ width, height, box }),
        );
      }
      await pine.tap();
      assert.equal(await pine.getAttribute("aria-pressed"), "true");
      await button("Regola giardino").tap();
      await range("Taglia").waitFor();
      await shot("pino-" + width);
      await button("Chiudi").tap();
      await button("Corte zen").tap();
      await shot("touch-" + width);
      await button("Regola giardino").tap();
      await shot("panel-" + width);
      await button("Chiudi").tap();
    }
    console.log(
      "OK · pino nero, sedime, pennello, regolazioni, annulla, ripeti, file, touch, ricetta",
    );
  },
);
