import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { join } from "node:path";
import assert from "node:assert/strict";
const errors = [];
await withChrome(async (b, out) => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() == "error") errors.push(m.text().slice(-1100));
  });
  await p.goto("http://127.0.0.1:5186/?acqua");
  await p.waitForFunction(() => document.querySelector("#meter")?.textContent);
  async function shot(name) {
    await p.waitForTimeout(800);
    await p.screenshot({ path: join(out, name + ".png") });
  }
  await shot("coast");
  await p.mouse.move(640, 380);
  await p.mouse.down();
  await p.mouse.move(625, 335, { steps: 10 });
  await p.mouse.up();
  await shot("low");
  await p.locator("aside button").first().click();
  await choose(p, 0, 4);
  await p.locator("aside button").first().click();
  await shot("river");
  await p.mouse.move(640, 380);
  await p.mouse.down();
  await p.mouse.move(830, 380, { steps: 10 });
  await p.mouse.up();
  await shot("river2");

  assert.deepEqual(errors, []);
});
