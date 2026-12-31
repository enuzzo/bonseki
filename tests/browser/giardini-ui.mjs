import assert from "node:assert/strict";
import { streetCheck } from "./strada-ui.mjs";
import { choose } from "./choice-test.mjs";

await streetCheck(
  "tokyo",
  18,
  async ({
    p,
    item,
    d,
    views,
    shot,
    read,
    ready,
    waitBricks,
    edited,
    reopen,
  }) => {
    const first = await d();
    assert.equal(first.paths, "6");
    console.log("pronto", first.houses, first.bricks, first.pathTriangles);
    await shot("01-vista");
    await views.click();
    await item("La luce di pietra", "option").waitFor();
    let names = await p.getByRole("option").allTextContents();
    console.log("vedute", names);
    assert.equal(first.courts, "9");
    assert.equal(names.length, 15);
    assert(!names.some((n) => /cuore|stella|rombo/i.test(n)));
    await shot("02-menu");
    await views.press("Home");
    await views.press("ArrowDown");
    await views.press("Enter");
    await shot("03-gronde");
    const initial = await read("04-foto");
    assert(initial.pose.eye[0] < -17);
    assert(initial.state.paths.every((r) => r.paving === 4));
    assert(initial.state.houses.every((h) => !h.shop));
    assert(!p.url().includes("progetto="));
    for (const [i, name] of names.slice(2).entries()) {
      await choose(p, "Vedute", name);
      await shot("dettaglio-" + i);
    }
    for (const [width, height, label] of [
      [390, 744, "Azalea"],
      [320, 617, "Felce"],
      [740, 358, "La luce di pietra"],
      [391, 745, "Corte zen"],
      [321, 618, "Muschio e quarzo"],
      [741, 359, "Giardino di casa"],
    ]) {
      await p.setViewportSize({ width, height });
      await views.tap();
      await shot("menu-" + width);
      await item(label, "option").tap();
      await shot("touch-" + width);
    }
    await p.setViewportSize({ width: 918, height: 598 });
    await choose(p, "Vedute", "Quartiere");
    const vary = item("Varia portici");
    await p.locator("aside button").nth(1).click();
    assert.equal(await item("Varia botteghe").count(), 0);
    await vary.scrollIntoViewIfNeeded();
    await shot("05-comandi");
    await vary.click();
    await edited();
    await waitBricks(first.bricks);
    const changed = await d();
    await shot("06-varia");
    await p.keyboard.press("Control+z");
    await waitBricks(changed.bricks);
    assert.equal((await d()).bricks, first.bricks);
    await p.keyboard.press("Control+Shift+z");
    await waitBricks(first.bricks);
    assert.equal((await d()).bricks, changed.bricks);
    console.log("varia, annulla, ripeti", first.bricks, changed.bricks);
    await p.keyboard.press("Escape");
    await choose(p, "Vedute", "Azalea");
    await shot("07-nuova");
    const varied = await read("08-copia");
    const base = initial.state,
      alt = varied.state;
    assert.deepEqual(alt.paths, base.paths);
    assert.deepEqual(alt.garden, base.garden);
    for (const [i, h] of base.houses.entries()) {
      const q = alt.houses[i];
      assert.notEqual(q.variant, h.variant);
      assert.deepEqual({ ...q, variant: h.variant }, h);
    }
    await p.reload();
    await ready();
    assert.deepEqual((await read()).state, alt);
    assert.equal((await d()).bricks, changed.bricks);
    await reopen();
    await ready();
    assert.deepEqual((await read()).state, base);
    console.log("OK · touch, tastiera, 15 vedute, 18 portici, copia, ricetta");
    await choose(p, "Vedute", "Il selciato");
    await item("Terreno").click();
    await item("Sentiero").click();
    await item("Chiudi").click();
    await p.waitForTimeout(360);
    await p.mouse.click(459, 288);
    await p.waitForTimeout(330);
    await shot("09-sentiero");
    assert(await item("Togli sentiero").isEnabled(), "via non selezionata");
    assert.equal(await item("Su terra", "combobox").innerText(), "Granito");
    await choose(p, "Su terra", "Asfalto");
    await p.waitForFunction((t) => {
      const c = document.querySelector("canvas").dataset;
      return c.population === "ready" && c.pathTriangles !== t;
    }, first.pathTriangles);
    await shot("10-incrocio");
    const mixed = await d();
    await choose(p, "Su terra", "Granito");
    await p.waitForFunction(
      (t) => document.querySelector("canvas").dataset.pathTriangles === t,
      first.pathTriangles,
    );
    await shot("11-granito");
    console.log(
      "OK · cambio materiale su una via",
      first.pathTriangles,
      mixed.pathTriangles,
      (await d()).pathTriangles,
    );
  },
);
