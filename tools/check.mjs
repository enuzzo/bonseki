import { withChrome } from "../tests/support/browser-test.mjs";
import { choose } from "../tests/browser/choice-test.mjs";
import assert from "node:assert/strict";
await withChrome(
  async (b, out) => {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto("http://127.0.0.1:5186/");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click({ timeout: 4000 });
    const state = () => p.evaluate(() => JSON.parse(localStorage.isola2));
    await p.waitForFunction(() => localStorage.isola2, null, { timeout: 6000 });
    await p.screenshot({ path: "anteprima.png" });
    await click("Terreno vuoto");
    await click("Casa");
    await p.mouse.click(720, 450);
    assert.equal((await state()).items.length, 1);
    await click("Acqua");
    await p.mouse.move(520, 440);
    await p.mouse.down();
    await p.mouse.move(590, 530, { steps: 6 });
    await p.mouse.up();
    assert.ok((await state()).h.some((y) => y < 0));
    await click("Annulla");
    assert.ok((await state()).h.every((y) => y > 0));
    await click("Ripeti");
    assert.ok((await state()).h.some((y) => y < 0));
    await click("Ripristina scena");
    for (const [key, value] of [
      ["Architettura", "Giappone"],
      ["Stagione", "Primavera"],
      ["Meteo", "Pioggia"],
    ])
      await choose(p, key, value);
    await p.reload();
    await p.getByText("Ruota").waitFor();
    assert.deepEqual((await state()).v, ["Primavera", "Pioggia", "Giappone"]);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.screenshot({ path: out + "/isola-mobile.png" });
    assert.deepEqual(errors, []);
    console.log("OK");
  },
  ["--enable-unsafe-swiftshader"],
);
