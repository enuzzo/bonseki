import { withChrome } from "../tests/support/browser-test.mjs";
import assert from "node:assert/strict";
await withChrome(async (b, out) => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on("pageerror", (e) => console.log(e.stack) || errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error")
      console.log(m.text().slice(-800)) || errors.push(m.text().slice(-800));
  });
  let btn = (name) => p.getByRole("button", { name, exact: true }).click();
  let tab = (i) => p.locator("aside button").nth(i).click();
  let choose = async (i, j) => {
    const s = p.getByRole("combobox").nth(i);
    if (await s.evaluate((el) => el.tagName === "SELECT"))
      return s.selectOption(String(j));
    await s.click();
    await p.getByRole("option").nth(j).click();
  };
  async function shot(name, wait = 600) {
    await p.waitForTimeout(wait);
    await p.screenshot({ path: out + "/" + name + ".png" });
    console.log(name, errors);
  }
  await p.goto("http://127.0.0.1:5186/?acqua");
  await p.waitForFunction(
    () => document.querySelector("#meter")?.textContent?.length > 0,
    null,
    { timeout: 120000 },
  );
  console.log(
    await p.evaluate(() => {
      let gl = document.querySelector("canvas").getContext("webgl2");
      return gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  if (!process.env.SEA_ONLY) {
    await btn("Barca");
    await btn("Da vicino");
    await shot("day");
    await p.mouse.move(640, 420);
    await p.mouse.wheel(0, -920);
    await shot("zoom");
    await p.mouse.down();
    await p.mouse.move(886, 320, { steps: 10 });
    await p.mouse.up();
    await shot("bow");
    await tab(2);
    await btn("Notte");
    await tab(2);
    await shot("night");
    await p.reload();
    await p.waitForFunction(
      () => document.querySelector("#meter")?.textContent?.length > 0,
    );
    await tab(2);
    await p.locator("article input").first().press("Home");
    for (let i = 0; i < 15; i++) await p.keyboard.press("ArrowRight");
    await tab(2);
  }
  await tab(0);
  await choose(0, 2);
  await tab(0);
  await shot("long", 1600);
  await btn("Barca");
  await btn("Da vicino");
  await shot("swell");
  await tab(0);
  await choose(1, 4);
  await tab(0);
  await shot("gale", 1800);
  await btn("Centra");
  await shot("wide");
  await tab(2);
  await choose(0, 3);
  await tab(2);
  await shot("storm", 1200);
  assert.deepEqual(errors, []);
});
