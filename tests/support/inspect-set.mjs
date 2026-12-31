import { preview } from "vite";
import assert from "node:assert/strict";
import { withChrome } from "./browser-test.mjs";
import { findPlace } from "../../src/places/places.mjs";
import { oldPlace } from "./old-places.mjs";

// A single real sandbox with an advancing clock that holds still at frame 80.
// Read the GL pixels rather than the HTML or a compression of a screenshot.
export async function inspectSet(
  { place = "ciliegi", patch = {}, pose = {}, areas },
  run,
) {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
  });
  try {
    await withChrome(async (b) => {
      const p = await b.newPage({
        viewport: { width: 1080, height: 684 },
        deviceScaleFactor: 1,
        hasTouch: true,
      });
      p.setDefaultTimeout(11000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error" || m.text().includes("GL_INVALID"))
          errors.push(m.text().slice(-520));
      });

      const base = oldPlace(place) ?? findPlace(place);
      const sampleWorld = {
        state: { ...base.state, ...patch },
        pose: { ...base.pose, ...pose },
        areas,
      };
      await p.addInitScript(({ state, pose, areas }) => {
        localStorage["isola.lab1"] ??= JSON.stringify(state);
        localStorage["isola.lab1.camera"] ??= JSON.stringify(pose);
        const raf = requestAnimationFrame.bind(window);
        let goal = 80,
          count = 0,
          last;
        performance.now = () => (count * 1000) / 60;
        window.requestAnimationFrame = (cb) =>
          raf((t) => {
            if (
              t !== last &&
              count < goal &&
              document.querySelector("#meter")
            ) {
              count++;
              last = t;
            }
            cb(performance.now());
          });
        window.advance = async (n) => {
          goal += n;
          while (count < goal) await new Promise(raf);
        };
        const previous = new Map();
        window.plate = async () => {
          await new Promise((resolve) => raf(() => raf(resolve)));
          const canvas = document.querySelector("canvas");
          const gl = canvas.getContext("webgl2");
          const area = (x, y, w, h, channel) => {
            const bytes = new Uint8Array(w * h * 4);
            gl.readPixels(
              x,
              684 - y - h,
              w,
              h,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              bytes,
            );
            if (channel === "diff") {
              const key = [x, y, w, h].join(",");
              const prev = previous.get(key) ?? bytes;
              let sum = 0;
              for (let i = 0; i < bytes.length; i += 4) {
                for (let c = 0; c < 3; c++)
                  sum += (bytes[i + c] - prev[i + c]) ** 2;
              }
              previous.set(key, bytes);
              return +Math.sqrt(sum / (3 * w * h)).toFixed(3);
            }
            let red = 0,
              blue = 0;
            for (let i = 0; i < bytes.length; i += 4) {
              red += bytes[i];
              blue += bytes[i + 2];
            }
            if (channel === "blue") return +(blue / (w * h)).toFixed(2);
            if (channel === "red") return +(red / (w * h)).toFixed(2);
            return +((red + 0.2 * blue) / (1.2 * w * h)).toFixed(2);
          };
          return {
            ...Object.fromEntries(
              Object.entries(areas).map(([k, a]) => [k, area(...a)]),
            ),
            gl: gl.getError(),
            gen: canvas.dataset.generation,
          };
        };
      }, sampleWorld);
      await p.goto(
        "http://127.0.0.1:" + server.httpServer.address().port + "/?acqua",
      );
      const ready = async () => {
        await p.waitForFunction(
          () =>
            document.querySelector("canvas[data-ready]") &&
            performance.now() > 1300,
        );
        await p.waitForTimeout(280);
        assert.deepEqual(errors, []);
      };
      await ready();
      const slider = (name) => p.getByRole("slider", { name, exact: true });
      const sample = async () => {
        await p.waitForTimeout(95);
        const v = await p.evaluate(() => window.plate());
        assert.equal(v.gl, 0);
        return v;
      };

      await run({ p, sample, ready, slider });
      assert.deepEqual(errors, []);
    });
  } finally {
    await server.close();
  }
}
