import { oldPlace } from "../support/old-places.mjs";
import { preview } from "vite";
import assert from "node:assert/strict";
import { withChrome } from "../support/browser-test.mjs";
import { choose } from "./choice-test.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { join } from "node:path";

const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (b, out) => {
    const p = await b.newPage({
      viewport: { width: 1030, height: 713 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (
        m.type() === "error" ||
        /GL_INVALID|WebGL: CONTEXT_LOST/.test(m.text())
      ) {
        if (errors.length < 3) errors.push(m.text().slice(-950));
      }
    });
    p.setDefaultTimeout(10400);
    const example = process.env.PLACE
      ? findPlace(process.env.PLACE)
      : oldPlace("vetro");
    const start = {
      ...example.state,
      boatMode: 1,
      knots: 5,
      ...JSON.parse(process.env.PATCH || "{}"),
    };
    await p.addInitScript(
      ({ state, pose }) => {
        localStorage["isola.render"] = "1";
        localStorage["isola.lab1"] = JSON.stringify(state);
        localStorage["isola.lab1.camera"] = JSON.stringify(pose);
        const gl = WebGL2RenderingContext.prototype;
        const params = new WeakSet();
        const uniform = gl.getUniformLocation,
          write = gl.uniform1f;
        const programs = new WeakSet();
        let current;
        const select = gl.useProgram,
          draw = gl.drawElements;
        const measure = (window.course = {
          calls: 0,
          programs: 0,
          value: null,
          count: 0,
        });
        gl.getUniformLocation = function (program, name) {
          const result = uniform.apply(this, arguments);
          if (name === "passed" && result) {
            params.add(result);
            if (!programs.has(program)) measure.programs++;
            programs.add(program);
          }
          return result;
        };
        gl.uniform1f = function (location, value) {
          if (params.has(location)) measure.value = value;
          return write.apply(this, arguments);
        };
        gl.useProgram = function (program) {
          current = program;
          return select.apply(this, arguments);
        };
        gl.drawElements = function (mode, n) {
          if (programs.has(current)) {
            measure.calls++;
            measure.count = n;
          }
          return draw.apply(this, arguments);
        };
        const frame = window.requestAnimationFrame.bind(window);
        let lastStamp = -1,
          previous = 0;
        // The shutter can draw synchronously inside a click, before
        // the next animation frame. Count just that paint for the PNG.
        document.addEventListener(
          "click",
          (e) => {
            if (e.target.closest?.('[title="Foto PNG"]'))
              previous = measure.calls;
          },
          true,
        );
        window.requestAnimationFrame = function (fn) {
          return frame((t) => {
            if (t !== lastStamp) {
              previous = measure.calls;
              lastStamp = t;
            }
            fn(t);
          });
        };
        const url = HTMLCanvasElement.prototype.toDataURL;
        HTMLCanvasElement.prototype.toDataURL = function () {
          if (this.dataset.ready)
            measure.visibleInPng = measure.calls !== previous;
          return url.apply(this, arguments);
        };
      },
      {
        state: start,
        pose: JSON.parse(process.env.POSE || "null") || example.pose,
      },
    );
    await p.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
    );
    const canvas = p.locator("canvas[data-ready]");
    await canvas.waitFor();
    const screen = async (label) => {
      if (process.env.KEEP_SHOTS === "1") {
        await p.waitForTimeout(335);
        await p.screenshot({ path: join(out, label + ".jpg"), quality: 96 });
      }
    };
    const trigger = p.getByTitle("Rivela", { exact: true });
    const pick = (name) =>
      p.locator(".revealBody").getByRole("button", { name, exact: true });
    await trigger.click();
    assert.equal(await pick("Rotta").count(), 0);
    await trigger.press("Escape");
    await p.getByTitle("Barca", { exact: true }).click();
    await choose(p, "Navigazione", "In moto");
    await p.keyboard.press("Escape");
    await trigger.focus();
    await trigger.press("ArrowDown");
    await p.waitForFunction(
      () => document.activeElement?.textContent === "Rotta",
    );
    await screen("selezione");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => window.course.calls > 2);
    const info = () =>
      p.evaluate(() => ({
        ...window.course,
        travel: document.querySelector("canvas[data-ready]").vesselTravel,
      }));
    const first = await info();
    await screen("andata");
    await p.waitForFunction((v) => window.course.value > v + 1.6, first.value);
    const second = await info();
    assert(
      second.count >= 120 &&
        second.calls > first.calls &&
        second.programs === 1,
    );
    assert(
      Math.abs(second.travel - first.travel - (second.value - first.value)) <
        0.001,
    );
    await screen("uscita");
    if (process.env.SHORT) {
      console.log("Rotta", first, second);
      assert.deepEqual(errors, []);
      return;
    }
    await p.getByTitle("Foto PNG", { exact: true }).click();
    await p.waitForFunction(() => window.course.visibleInPng !== undefined);
    assert.equal((await info()).visibleInPng, false);
    await p.waitForFunction((n) => window.course.calls > n, second.calls + 2);
    await trigger.click();
    await pick("Isoipse").click();
    const pause = await info();
    await p.waitForTimeout(350);
    assert.equal((await info()).calls, pause.calls);
    await p.setViewportSize({ width: 585, height: 321 });
    await trigger.tap();
    await p.waitForFunction(() => {
      const menu = document.querySelector(".peek.expanded .revealBody > div");
      return menu && menu.clientHeight === menu.scrollHeight;
    });
    await screen("telefono");
    const header = await p.locator("header").boundingBox();
    const reveal = await p.locator(".peek").boundingBox();
    assert(reveal.y >= header.y + header.height, "Rivela copre il titolo");
    const option = pick("Rotta");
    await option.tap();
    await p.waitForFunction((n) => window.course.calls > n, pause.calls);
    await screen("tracciato");
    await p.setViewportSize({ width: 884, height: 618 });
    await p.getByTitle("Barca", { exact: true }).click();
    await choose(p, "Navigazione", "In rada");
    await p.waitForFunction(
      () =>
        document.querySelector("canvas[data-ready]").dataset.navigation ===
        "moored",
    );
    await p.keyboard.press("Escape");
    assert.equal(await trigger.innerText(), "Rivela");
    const stopped = await info();
    await p.waitForTimeout(350);
    assert.equal((await info()).calls, stopped.calls);
    assert.deepEqual(errors, []);
    console.log(
      "Rotta, movimento reale, foto, telefono, ritorno all'ormeggio",
      first,
      stopped,
    );
  });
} finally {
  await server.close();
}
