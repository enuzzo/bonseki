import { preview } from "vite";
import assert from "node:assert/strict";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { initial } from "../../src/app/setup.mjs";
import { join } from "node:path";

// A user's blank world, no gallery or place defaults. The real worker,
// time and WebGL canvas must agree on motion even after changing tools.
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const p = await b.newPage({
      viewport: { width: 1240, height: 772 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (
        m.type() === "error" ||
        /GL_INVALID|WebGL: CONTEXT_LOST/.test(m.text())
      )
        errors.push(m.text().slice(-440));
    });
    p.setDefaultTimeout(15500);
    await p.addInitScript(
      (s) => {
        localStorage["isola.lab1"] ??= JSON.stringify(s);
      },
      {
        ...initial,
        seed: 123,
        islands: 0,
        depth: 8,
        bed: 5,
        tide: 1,
        boatMode: 1,
        mooring: [1, -1, 0.3],
      },
    );
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const canvas = p.locator("canvas[data-ready]");
    const launch = () => p.locator('footer button[title="Barca"]');
    const status = async (name) =>
      p.waitForFunction(
        (mode) =>
          document.querySelector("canvas[data-ready]")?.dataset.navigation ===
          mode,
        name,
      );
    const slider = (name) => p.getByRole("slider", { name, exact: true });
    const travel = () => canvas.evaluate((c) => c.vesselTravel);
    const advance = async (m) => {
      const before = await travel();
      await p.waitForFunction(
        (goal) => document.querySelector("canvas").vesselTravel > goal,
        before + m,
      );
      return (await travel()) - before;
    };
    const screen = async (label) => {
      if (process.env.KEEP_SHOTS) {
        await p.waitForTimeout(460);
        await p.screenshot({ path: join(out, label + ".png") });
      }
    };
    await status("moored");
    assert.equal(await travel(), 0);
    await launch().click();
    await choose(p, "Navigazione", "In moto");
    await status("cruise");
    await slider("Scia").fill("87");
    await slider("Velocità").fill("7");
    await screen("panel");
    const distance = await advance(1.7);
    await choose(p, "Rotta", "In cerchio");
    await status("braking");
    await status("cruise");
    await advance(0.42);
    await p.waitForFunction(() => {
      const s = JSON.parse(localStorage["isola.lab1"]);
      return (
        s.voyage === 1 && s.wake === 87 && s.knots === 7 && s.boatMode === 2
      );
    });
    await p.getByRole("button", { name: "Da vicino", exact: true }).click();
    await advance(1.2);
    await screen("close");
    await p.reload();
    await status("cruise");
    await p.setViewportSize({ width: 375, height: 720 });
    await launch().tap();
    assert.equal(await slider("Scia").inputValue(), "87");
    assert.equal(await slider("Velocità").inputValue(), "7");
    const combo = p.getByRole("combobox", { name: "Rotta", exact: true });
    assert.match(await combo.innerText(), /In cerchio/);
    await combo.tap();
    await screen("touch");
    await p.getByRole("option", { name: "Crociera", exact: true }).tap();
    await status("cruise");
    await advance(1);
    await choose(p, "Navigazione", "In rada");
    await status("moored");
    const berth = await travel();
    await p.waitForTimeout(420);
    assert.equal(await travel(), berth);
    await choose(p, "Navigazione", "Assente");
    await status("off");
    assert.equal(await canvas.getAttribute("data-boat"), "off");
    assert.equal(await travel(), berth);
    assert.equal(
      await canvas.evaluate((c) => c.getContext("webgl2").getError()),
      0,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Sandbox da zero · cambio di rotta, camera, ricarica, tocco e ormeggio",
      distance.toFixed(2),
      berth.toFixed(2),
    );
  });
} finally {
  await server.close();
}
