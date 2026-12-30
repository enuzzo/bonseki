import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { studio } from "../support/inquadrature.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { strict as assert } from "node:assert";
import { closest } from "../../src/render/optics.mjs";
const server = await preview({
  build: { outDir: process.env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b) => {
    const width = 824,
      height = 608;
    const p = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID"))
        errors.push(m.text());
    });
    const place = findPlace("ciliegi");
    await p.addInitScript(
      ({ s, pose }) => {
        localStorage["isola.lab1"] ??= JSON.stringify(s);
        localStorage["isola.lab1.camera"] ??= JSON.stringify(pose);
        localStorage["isola.render"] = "2";
        const G = WebGL2RenderingContext.prototype,
          locate = G.getUniformLocation,
          set = G.uniform3f,
          setv = G.uniform3fv;
        const markers = new WeakSet();
        G.getUniformLocation = function (program, name) {
          const l = locate.call(this, program, name);
          if (l && name === "reticle") markers.add(l);
          return l;
        };
        window.positions = [];
        G.uniform3f = function (l, x, y, z) {
          if (markers.has(l)) positions.push([x, y]);
          return set.call(this, l, x, y, z);
        };
        G.uniform3fv = function (l, x) {
          if (markers.has(l)) positions.push([x[0], x[1]]);
          return setv.call(this, l, x);
        };
      },
      {
        s: { ...place.state, tilt: 22 },
        pose: { ...place.pose, ...studio("chioma") },
      },
    );
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    await p.locator("canvas[data-ready]").waitFor({ timeout: 18000 });
    await p.keyboard.press("f");
    await p.waitForFunction(() => window.positions.at(-1)?.[0] > 0, null, {
      timeout: 3500,
    });
    const last = () => p.evaluate(() => positions.at(-1));
    const position = await p.evaluate(() => {
      // Discard the out-of-frame sentinel emitted before F enables the guide.
      window.positions = [positions.at(-1)];
      return positions[0];
    });
    const pointer = async ([x, y]) =>
      p.mouse.move(Math.round(x), height - Math.round(y));
    await pointer(position);
    await p.mouse.wheel(0, -3400);
    await p.waitForTimeout(770);
    const saved = () =>
      p.evaluate(() => {
        window.dispatchEvent(new Event("pagehide"));
        return JSON.parse(localStorage["isola.lab1.camera"]);
      });
    const pose = await saved();
    const d = Math.hypot(...pose.eye.map((v, i) => v - pose.target[i]));
    assert(Math.abs(d - closest) < 0.002, "Arresto macro a " + d);
    const drift = await p.evaluate(
      ([x, y]) =>
        Math.max(...positions.map(([a, b]) => Math.hypot(x - a, y - b))),
      position,
    );
    console.log(
      "Zoom",
      d.toFixed(5),
      "deriva massima del punto sulla GPU in px",
      drift.toFixed(5),
    );
    if (drift >= 0.15)
      console.log(await p.evaluate(() => positions.slice(-16)));
    assert(drift < 0.15);
    await p.mouse.down({ button: "right" });
    await p.mouse.move(
      Math.round(position[0]) + 67,
      height - Math.round(position[1]) - 35,
      { steps: 5 },
    );
    await p.mouse.up({ button: "right" });
    await p.waitForTimeout(135);
    const after = await last();
    assert(
      Math.hypot(after[0] - position[0] - 67, after[1] - position[1] - 35) <
        0.2,
      JSON.stringify([position, after]),
    );
    await p.locator("aside button").nth(3).click();
    const macro = p.getByRole("slider", { name: /^Macro/ });
    for (const k of [0, 57]) {
      await macro.fill(String(k));
      await p.waitForTimeout(180);
      const a = await last();
      assert(
        Math.hypot(a[0] - after[0], a[1] - after[1]) < 0.2,
        JSON.stringify([after, a]),
      );
    }
    await p.keyboard.press("Escape");
    const view = await saved();
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage["isola.lab1"]).macro),
      57,
    );
    await p.reload();
    await p
      .locator("canvas[data-ready][data-focus=spot]")
      .waitFor({ timeout: 18000 });
    await p.keyboard.press("f");
    await p.waitForFunction(() => positions.at(-1)?.[0] > 0);
    const b0 = await last();
    console.log("Pan, macro 0 e 57, rientro", position, after, b0);
    assert(Math.hypot(b0[0] - after[0], b0[1] - after[1]) < 0.2);
    assert.deepEqual((await saved()).pin, view.pin);
    assert.deepEqual(errors, []);
  });
} finally {
  await server.close();
}
