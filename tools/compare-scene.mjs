import assert from "node:assert/strict";
import { preview } from "vite";
import { withChrome } from "../tests/support/browser-test.mjs";
import { places } from "../src/places/places.mjs";

// The rendering cost of this test is deliberately irrelevant. Download
// lossless frames only after the scene has settled at a known instant.
// Compare the water, highlights and leaves at device resolution.
const env = process.env;
if (!env.BEFORE) throw Error("BEFORE deve indicare la build campione.");
const ids = env.VIEWS?.split(",") || places.map((e) => e.id);
const w = Number(env.WIDTH || 1080),
  h = Number(env.HEIGHT || 684);
const dpr = Number(env.DPR || 2);
const results = [];
await withChrome(async (b) => {
  const page = await b.newPage({
    viewport: { width: w, height: h },
    deviceScaleFactor: dpr,
  });
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(-400));
  });
  await page.addInitScript(() => {
    // Never accumulate wind and waves while asynchronous workers are warming up.
    let seed = 759,
      t = 0,
      last;
    Math.random = () =>
      (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    const raf = requestAnimationFrame.bind(window);
    performance.now = () => (t * 1000) / 60;
    window.requestAnimationFrame = (cb) =>
      raf((ms) => {
        if (
          ms !== last &&
          t < 84 &&
          document.querySelector("canvas[data-ready]")
        ) {
          t++;
          last = ms;
        }
        cb(performance.now());
      });
  });
  const shots = new Map();
  for (const [which, outDir] of [env.BEFORE, env.AFTER || "dist"].entries()) {
    const server = await preview({
      build: { outDir },
      preview: { host: "127.0.0.1", port: 0, open: false },
    });
    try {
      for (const id of ids) {
        const url =
          "http://127.0.0.1:" +
          server.httpServer.address().port +
          "/?acqua&luogo=" +
          id;
        await page.goto(url);
        await page.waitForFunction(
          () =>
            document.querySelector("canvas[data-ready]") &&
            performance.now() >= 1400,
        );
        await page.keyboard.press("h");
        await page.waitForTimeout(300);
        const { width, height, frame } = await page.evaluate(async () => {
          const canvas = document.querySelector("canvas");
          await new Promise((resolve) => requestAnimationFrame(resolve));
          const frame = canvas.toDataURL("image/png");
          if (canvas.getContext("webgl2").getError()) throw Error("WebGL");
          return { width: canvas.width, height: canvas.height, frame };
        });
        assert(frame.length > 30000, "Immagine vuota");
        assert.deepEqual(issues, []);
        if (which === 0) {
          shots.set(id, frame);
          continue;
        }
        const result = await page.evaluate(
          async ({ width, height, first, second }) => {
            const read = async (s) => {
              const im = new Image();
              im.src = s;
              await im.decode();
              if (im.width !== width || im.height !== height)
                throw Error("Risoluzioni diverse");
              const canvas = new OffscreenCanvas(width, height);
              const c = canvas.getContext("2d", { willReadFrequently: true });
              c.drawImage(im, 0, 0);
              return c.getImageData(0, 0, width, height).data;
            };
            const dataA = await read(first),
              dataB = await read(second);
            let sum = 0,
              sq = 0,
              large = 0,
              edgesA = 0,
              edgesB = 0,
              n = 0,
              alpha = 0;
            const histogram = new Int32Array(256);
            function luma(a, i) {
              return 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2];
            }
            for (let i = 0; i < dataA.length; i += 4) {
              if (dataA[i + 3] !== dataB[i + 3]) alpha++;
              if (dataA[i + 3] === 0 && dataB[i + 3] === 0) continue;
              n++;
              const x = luma(dataA, i),
                y = luma(dataB, i);
              const d = Math.abs(y - x);
              sum += d;
              sq += d * d;
              histogram[Math.round(d)]++;
              if (d > 10) large++;
              if (i % (4 * width) > 0) {
                edgesA += Math.abs(x - luma(dataA, i - 4));
                edgesB += Math.abs(y - luma(dataB, i - 4));
              }
            }
            let p99 = 0,
              total = histogram[0];
            while (total < 0.99 * n) total += histogram[++p99];
            const fix = (v) => +v.toFixed(3);
            return {
              width,
              height,
              pixels: n,
              mean: fix(sum / n),
              rms: fix(Math.sqrt(sq / n)),
              p99,
              over10pct: fix((100 * large) / n),
              edgePct: fix((100 * edgesB) / edgesA),
              alpha,
            };
          },
          { width, height, first: shots.get(id), second: frame },
        );
        console.log(id, JSON.stringify(result));
        results.push(result);
      }
      await page.goto("about:blank");
    } finally {
      await server.close();
    }
  }
});
if (!env.REPORT) {
  for (const m of results) {
    assert(
      m.mean < 1.6 && m.p99 < 8 && m.over10pct < 0.6,
      "Controllare le differenze",
    );
    assert(
      Math.abs(m.edgePct - 100) < 3 && m.alpha < 0.0005 * m.pixels,
      "Controllare nitidezza e bordi",
    );
  }
}
