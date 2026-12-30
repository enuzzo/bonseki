import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import assert from "node:assert/strict";
await withChrome(async (b, out) => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(String(e));
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(-900));
    }
  });
  const tab = (i) => p.locator("aside button").nth(i).click();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const shot = async (name, t = 550) => {
    await p.waitForTimeout(t);
    await p.screenshot({ path: out + "/" + name + ".png" });
    console.log(name);
  };
  const pick = (label) => p.getByRole("combobox", { name: label });
  const state = () => p.evaluate(() => JSON.parse(localStorage["isola.lab1"]));
  // Observe the actual worker result on the sandbox river, including both islands.
  await p.addInitScript(() => {
    const WorkerImpl = window.Worker,
      heights = new WeakSet();
    let flow,
      frames = 0,
      worstVolume = 0,
      wet = 1,
      across = 0,
      down = 0;
    window.Worker = class extends WorkerImpl {
      constructor(...args) {
        super(...args);
        this.addEventListener("message", ({ data }) => {
          if (data.frame) heights.add(data.frame.data);
          if (!data.flow) return;
          flow = data.flow;
          frames = worstVolume = across = down = 0;
          wet = 1;
          for (let j = 0; j < flow.length; j += 4) {
            down -= flow[j + 1] * flow[j + 3];
            across += Math.abs(flow[j]) * flow[j + 3];
          }
        });
      }
    };
    const gl = WebGL2RenderingContext.prototype,
      upload = gl.texSubImage2D;
    gl.texSubImage2D = function (...args) {
      const a = args[8];
      if (flow && frames < 64 && heights.has(a)) {
        for (let slot = 0; slot < 4; slot++) {
          let sum = 0,
            energy = 0;
          for (let j = 0; j < a.length; j += 4) {
            const d = flow[j + 3],
              i = j / 4,
              y = 0.28 * a[j + slot];
            if (!d) continue;
            wet = Math.min(wet, 1 + y / d);
            sum +=
              y *
              0.16 *
              (i % 161 === 0 || i % 161 === 160 ? 0.5 : 1) *
              (i < 161 || i >= 161 * 160 ? 0.5 : 1);
            energy += y * y;
          }
          if (energy > 0) {
            worstVolume = Math.max(worstVolume, Math.abs(sum));
            if (++frames === 64)
              window.riverCheck = { worstVolume, wet, across, down };
          }
        }
      }
      return upload.apply(this, args);
    };
  });
  await p.goto("http://127.0.0.1:5186/?acqua");
  await p.waitForFunction(
    () => document.querySelector("#meter")?.textContent,
    null,
    { timeout: 60000 },
  );
  await tab(0);
  await pick("Ambiente").click();
  await shot("menu");
  await p.keyboard.press("Escape");
  await p.getByRole("listbox").waitFor({ state: "hidden" });
  await pick("Ambiente").press("End");
  await p.keyboard.press("Enter");
  assert.equal((await state()).type, 4);
  await choose(p, "Moto", "Onda lunga");
  await click("Chiudi");
  await p.waitForFunction(() => window.riverCheck, null, { timeout: 60000 });
  const river = await p.evaluate(() => window.riverCheck);
  console.log(river);
  assert.ok(
    river.down > 0 &&
      river.across > 0 &&
      river.worstVolume < 0.001 &&
      river.wet > 0.75,
  );
  await shot("fiume", 2100);
  await tab(0);
  await choose(p, "Moto", "Burrasca");
  await click("Chiudi");
  await shot("rapida", 1400);
  await tab(2);
  await click("Luce laterale");
  await click("Chiudi");
  for (const name of ["Fondale", "Isoipse", "Trama", "Mare"]) {
    await p.getByTitle("Rivela").click();
    if (name === "Fondale") await shot("reveal");
    await p
      .locator(".revealBody")
      .getByRole("button", { name, exact: true })
      .click();
    await shot(name);
    const first = await p.locator("canvas").screenshot();
    await shot(name + "2");
    const second = await p.locator("canvas").screenshot();
    assert.ok(!first.equals(second), name + " fermo");
  }
  await p.setViewportSize({ width: 375, height: 812 });
  await click("Barca");
  await pick("Scafo").click();
  await shot("mobile");
  await p.getByRole("option", { name: "Corallo" }).click();
  await click("Chiudi");
  assert.equal((await state()).livery, 1);
  await tab(2);
  await choose(p, "Meteo", "Pioggia");
  await click("Chiudi");
  await shot("rain");
  await p.goto("http://127.0.0.1:5186/?cala");
  await choose(p, "Acqua e onde", "Oceano");
  await choose(p, "Stagione", "Inverno");
  await choose(p, "Architettura", "Giappone");
  await choose(p, "Meteo", "Neve");
  await shot("cala");
  assert.deepEqual(errors, []);
  console.log("OK");
});
