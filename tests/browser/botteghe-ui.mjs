import assert from "node:assert/strict";
import { streetCheck } from "./strada-ui.mjs";
import { choose } from "./choice-test.mjs";
await streetCheck(
  "neon",
  24,
  async ({ p, item, d, views, shot, read, ready, waitBricks, url }) => {
    const first = await d();
    console.log("ready", first.houses, first.bricks, first.visibleHouses);
    assert.equal(await p.locator("aside button").nth(2).innerText(), "22:15");
    await shot("01-vista");
    await views.click();
    let items = await p.getByRole("option").allTextContents();
    console.log("vedute", JSON.stringify(items));
    assert.equal(items.length, 18);
    await shot("02-menu");
    await views.press("Home");
    await views.press("ArrowDown");
    await views.press("ArrowDown");
    await views.press("Enter");
    await shot("03-vicolo");
    const atAlley = await read("04-foto");
    assert(atAlley.pose.eye[0] < -17);
    assert.equal(atAlley.state.houses.filter((h) => h.shop).length, 24);
    assert(!p.url().includes("progetto="));
    await choose(p, "Vedute", "Dischi");
    await shot("05-dischi");
    for (const [j, label] of [
      "Capsule",
      "Cabinati",
      "Distributore",
      "Giradischi",
    ].entries()) {
      await choose(p, "Vedute", label);
      await shot("vetrina-" + j);
    }
    await p.setViewportSize({ width: 390, height: 744 });
    await views.tap();
    await shot("06-touch");
    await item("Sotto l’arco", "option").tap();
    await shot("07-arco");
    await p.setViewportSize({ width: 320, height: 617 });
    await views.tap();
    await item("Al banco", "option").tap();
    await shot("08-banco");
    await p.setViewportSize({ width: 740, height: 358 });
    await views.tap();
    await shot("09-landscape");
    await item("Quartiere", "option").tap();
    await shot("10-tetti");
    await p.setViewportSize({ width: 918, height: 598 });
    const vary = item("Varia botteghe");
    await p.locator("aside button").nth(1).click();
    await vary.scrollIntoViewIfNeeded();
    await shot("11-comandi");
    await vary.click();
    await p.waitForURL(/progetto=/);
    await waitBricks(first.bricks);
    const changed = await d();
    await shot("12-varia");
    await p.keyboard.press("Control+z");
    await waitBricks(changed.bricks);
    assert.equal((await d()).bricks, first.bricks);
    await p.keyboard.press("Control+Shift+z");
    await waitBricks(first.bricks);
    assert.equal((await d()).bricks, changed.bricks);
    console.log("varia, annulla, ripeti", first.bricks, changed.bricks);
    await p.keyboard.press("Escape");
    await choose(p, "Vedute", "Tre lanterne");
    await shot("13-altri");
    const varied = await read("14-copia");
    const base = atAlley.state,
      alt = varied.state;
    assert.deepEqual(alt.paths, base.paths);
    for (const [i, h] of base.houses.entries()) {
      const q = alt.houses[i];
      for (const k of ["id", "x", "z", "angle", "w", "d", "floors", "corner"])
        assert.equal(h[k], q[k]);
      assert.notEqual(h.shop, q.shop);
      assert.notEqual(h.variant, q.variant);
    }
    await p.reload();
    await ready();
    const loaded = await read();
    assert.deepEqual(loaded.state, alt);
    assert.equal((await d()).bricks, changed.bricks);
    await p.goto(url);
    await ready();
    const clean = await read();
    assert.deepEqual(clean.state, base);
    assert.equal((await d()).bricks, first.bricks);
    console.log(
      "OK · touch, tastiera, 18 vedute, 24 locali, ricetta intatta, esporta e ricarica copia",
      loaded.name,
    );
    await choose(p, "Vedute", "Al banco");
    await item("Casa").click();
    await p.waitForTimeout(380);
    await p.mouse.click(459, 288);
    await p.waitForTimeout(300);
    assert(await item("Togli casa").isEnabled(), "lotto non selezionato");
    await item("Regola casa").click();
    await p.waitForTimeout(380);
    const use = item("Piano terra", "combobox");
    assert.equal(await use.innerText(), "Ramen");
    await choose(p, "Altra vetrina", "A destra");
    await waitBricks(first.bricks);
    const open = (await d()).bricks;
    await choose(p, "Piano terra", "Caffè");
    await waitBricks(open);
    await shot("15-vetrina");
    const coffee = (await d()).bricks;
    await choose(p, "Altra vetrina", "Nessuna");
    await waitBricks(coffee);
    const single = (await d()).bricks;
    await choose(p, "Piano terra", "Abitazione");
    await waitBricks(single);
    assert.equal(await item("Altra vetrina", "combobox").count(), 0);
    await item("Chiudi").click();
    await p.waitForTimeout(300);
    const quiet = await read();
    const difference = quiet.state.houses.filter(
      (h, i) => h.shop !== base.houses[i].shop,
    );
    assert.equal(difference.length, 1);
    assert(!("shop" in difference[0] || "corner" in difference[0]));
    assert(
      !("shop" in quiet.state.template || "corner" in quiet.state.template),
    );
    const plainCount = (await d()).bricks;
    await p.keyboard.press("Control+z");
    await waitBricks(plainCount);
    const back = await read();
    const selected = back.state.houses.find((h) => h.id === difference[0].id);
    assert.equal(selected.shop, 3);
    assert(!("corner" in selected));
    const meter = await d();
    assert.equal(meter.bricks, single);
    console.log(
      "OK · selezione, vetrina a destra, cambio attività, casa, annulla, copia e modello senza campi residui",
    );
  },
);
