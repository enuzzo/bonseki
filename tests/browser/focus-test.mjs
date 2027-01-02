import { createServer } from "vite";
import assert from "node:assert/strict";
import { join } from "node:path";
import { withChrome } from "../support/browser-test.mjs";

// Whatever one clicks comes into focus. Each case clicks a real thing and
// compares how crisp it gets with the same frame taken without any blur.
// place, eye, target of the orbit, where the click lands at 1000 x 800, and
// the side of the square that is measured when the thing is thin.
// The target is often far behind the thing: that is how people look around.
const taxi = [-9.6, 1.5, -18.7];
const cases = {
  "lantern before the taxi": ["neon", [-14, 4.5, -27], taxi, [790, 356]],
  "lantern a hand away": ["neon", [-20, 4, -26], taxi, [470, 321]],
  "lantern by the corner": ["neon", [-18, 5, -24], taxi, [101, 534]],
  "taxi behind the lanterns": ["neon", [-20, 4, -26], taxi, [400, 470]],
  "number plate": ["neon", [-1.9, 1.6, -18.7], [-20.5, 1.5, -18.7], [500, 480]],
  "boot of the taxi": [
    "neon",
    [-4.4, 1.3, -18.7],
    [-20.5, 1.2, -18.7],
    [330, 560],
  ],
  "machine behind": ["neon", [-14, 4.5, -27], taxi, [940, 200]],
  "post of the railing": ["neon", [-14, 4.5, -27], taxi, [406, 375], 14],
  // The empty one: whoever sits on the other moves a leg across the square.
  "stool at the counter": [
    "neon",
    [-18.2, 1.7, -1.6],
    [-9, 0.4, -9],
    [872, 430],
    20,
  ],
  "box of the motorbike": [
    "neon",
    [-18.2, 1.7, -1.6],
    [-9, 0.4, -9],
    [176, 580],
  ],
  "one blossom": [
    "sakura",
    [2.6, 7.3, -26.44],
    [-0.04, 3.8, -7.91],
    [450, 394],
    24,
  ],
  "festival lantern": ["sakura", [-9, 4.6, 16.2], [6, 3.3, -6], [640, 228]],
  "railing of the canal": [
    "sakura",
    [-9, 4.6, 16.2],
    [6, 3.3, -6],
    [618, 478],
    20,
  ],
  "far end of the street": ["neon", [-20, 4, -26], taxi, [190, 290]],
};
const wanted = process.argv[2];
const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
const url = "http://127.0.0.1:" + server.httpServer.address().port;

// Contrast between neighbouring pixels, in a square around the click.
const crispness = (page, [x, y], side = 44) =>
  page.evaluate(
    async ([x, y, side]) => {
      await new Promise(requestAnimationFrame);
      const canvas = document.querySelector("canvas");
      const gl = canvas.getContext("webgl2");
      const d = canvas.width / innerWidth;
      const n = Math.round(side * d);
      const bytes = new Uint8Array(n * n * 4);
      const left = Math.round(x * d - n / 2);
      const low = Math.round(canvas.height - y * d - n / 2);
      await new Promise(requestAnimationFrame);
      gl.readPixels(left, low, n, n, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      let sum = 0;
      const at = (i, j, c) => bytes[(j * n + i) * 4 + c];
      for (let j = 1; j < n; j++)
        for (let i = 1; i < n; i++)
          for (let c = 0; c < 3; c++)
            sum +=
              (at(i, j, c) - at(i - 1, j, c)) ** 2 +
              (at(i, j, c) - at(i, j - 1, c)) ** 2;
      return Math.sqrt(sum / (6 * (n - 1) ** 2));
    },
    [x, y, side],
  );

const rows = {};
try {
  await withChrome(async (browser, out) => {
    const queue = Object.entries(cases).filter(
      ([name]) => !wanted || name.includes(wanted),
    );
    const worker = async () => {
      const page = await browser.newPage({
        viewport: { width: 1000, height: 800 },
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => (localStorage["isola.render"] = "1"));
      let open;
      for (let next; (next = queue.shift());) {
        const [name, [place, eye, target, click, side]] = next;
        if (open !== place) {
          await page.goto(url + "/?acqua&luogo=" + (open = place));
          await page.locator("canvas[data-ready]").waitFor({ timeout: 40000 });
          await page.waitForTimeout(1500);
        }
        const look = (tilt) =>
          page.evaluate(
            ([eye, target, tilt]) => {
              // Falling drops would count as contrast, and wind moves the petals.
              window.__alpeggio.set({ tilt, rainfall: 0, wind: 0 });
              window.__alpeggio.pose(eye, target);
            },
            [eye, target, tilt],
          );
        await look(0);
        await page.waitForTimeout(700);
        const sharp = await crispness(page, click, side);
        await look(5);
        await page.waitForTimeout(700);
        const before = await crispness(page, click, side);
        await page.mouse.click(...click);
        await page.waitForTimeout(1500);
        const after = await crispness(page, click, side);
        const held = await page.locator("canvas[data-focus=spot]").count();
        await page.screenshot({
          path: join(out, name.replaceAll(/\W+/g, "-") + ".png"),
        });
        rows[name] = {
          "no blur": +sharp.toFixed(2),
          before: +before.toFixed(2),
          clicked: +after.toFixed(2),
          share: +(after / sharp).toFixed(2),
          held,
        };
      }
      assert.deepEqual(errors, []);
      await page.close();
    };
    await Promise.all([worker(), worker()]);
  });
} finally {
  await server.close();
}
console.table(rows);
for (const [name, row] of Object.entries(rows)) {
  assert.equal(row.held, 1, name + ": the click did not hold");
  assert(row.share > 0.85, `${name}: only ${row.share} of its crispness`);
}
console.log("Fuoco · ogni cosa cliccata è nitida OK");
