import { preview } from "vite";
import { strict as assert } from "node:assert";
import { withChrome } from "../support/browser-test.mjs";
import { join } from "node:path";
import { cove } from "../../src/places/camera-scene.mjs";
import { home, dimensions } from "../../src/streets/lot.mjs";
const { env } = process;
const scenes = {};
for (const [i, name] of ["borgo", "kyoto", "villa"].entries()) {
  const [w, d] = dimensions[i];
  const h = home({
    id: i + 1,
    x: -0.85,
    z: -6,
    style: i,
    angle: 170,
    w,
    d,
    variant: 1,
    floors: 2,
    ...JSON.parse(env.HOME_PATCH || "{}"),
  });
  scenes[name] = { houses: [h], treeKind: i === 1 ? 4 : i + 1 };
}
scenes.debarcadero = {
  ...scenes.kyoto,
  islands: 0,
  marks: [],
  wind: 3,
  depth: 3.4,
};
scenes.sera = { ...scenes.kyoto, hour: 19.2 };
scenes.buio = { ...scenes.borgo, hour: 20 };
scenes.tramonto = { ...scenes.villa, hour: 17.65 };
for (const [i, name] of [
  "primavera",
  "estate",
  "autunno",
  "inverno",
].entries()) {
  scenes[name] = { ...scenes.kyoto, season: i + 1, snow: i === 3 ? 66 : 0 };
}
scenes.nevicata = {
  ...scenes.inverno,
  weather: 5,
  cloud: 69,
  hour: 17.65,
  snow: 86,
};
scenes.abeti = {
  ...scenes.inverno,
  treeKind: 1,
  hour: 14,
  cloud: 24,
  snow: 62,
};
scenes.gelo = { ...scenes.abeti, hour: 18.9, weather: 5, snow: 84 };
scenes.aceri = { ...scenes.autunno, treeKind: 3, cloud: 22, hour: 16.5 };
scenes.rugiada = { ...scenes.primavera, weather: 2, hour: 8, cloud: 64 };
scenes.spoglia = { ...scenes.inverno, snow: 0 };
scenes.brina = { ...scenes.inverno, snow: 29 };
scenes.villaneve = { ...scenes.villa, season: 4, snow: 78 };
scenes.borgoneve = { ...scenes.borgo, season: 4, snow: 78 };
const shared = {
  type: 3,
  bed: 3,
  depth: 5,
  relief: 5,
  hour: 14,
  tide: 1,
  cloud: 9,
  weather: 0,
  wind: 4,
  theme: 3,
  boatMode: 0,
  tilt: 18,
  growth: 49,
  treeSize: 84,
  marks: [
    [-1, -5.5, 12, 0, 4, 0.98, 0.46, 1.16],
    [-6, -1, 8.5, 0, 4, 0.63, 0.52, 1.63],
    [5, -1, 8, 0, 4, 0.71, 0.63, 1.1],
  ],
  seed: 6,
  ...JSON.parse(env.PATCH || "{}"),
};
const server = await preview({
  build: { outDir: env.BUILD_DIR || "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  await withChrome(async (browser, out) => {
    const p = await browser.newPage({
      viewport: { width: 1376, height: 997 },
      deviceScaleFactor: Number(env.DPR || 1),
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message.slice(0, 600));
    });
    p.on("console", (e) => {
      if (e.type() === "error" || /GL_INVALID/.test(e.text())) {
        if (!errors.length) console.error(e.text().slice(-1100));
        errors.push(e.text().slice(-700));
      }
    });
    await p.addInitScript(
      ({ key, scenes, shared }) => {
        const name = new URLSearchParams(location.search).get("prova");
        localStorage[key] = JSON.stringify({ ...shared, ...scenes[name] });
        let seed = 611;
        Math.random = () =>
          (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
        let frame = 0,
          last,
          goal = 62;
        const req = window.requestAnimationFrame.bind(window);
        performance.now = () => (frame * 1000) / 60;
        window.requestAnimationFrame = (cb) =>
          req((time) => {
            if (
              last !== time &&
              frame < goal &&
              document.querySelector("#meter")
            ) {
              frame++;
              last = time;
            }
            cb(performance.now());
          });
        window.tick = (n) => (goal += n);
        window.readyHome = () => frame === goal;
      },
      { key: cove.key, scenes, shared },
    );
    const shot = async (label) => {
      await p.waitForTimeout(170);
      assert.deepEqual(errors.slice(0, 1), []);
      const status = await p
        .locator("canvas")
        .evaluate((c) => [
          c.dataset.houses,
          c.dataset.bricks,
          c.getContext("webgl2").getError(),
        ]);
      assert(+status[0] > 0 && +status[1] > 500);
      assert.equal(status[2], 0);
      let bytes = await p.screenshot({
        path: join(out, label + ".jpg"),
        quality: 96,
        scale: "css",
      });
      console.log(
        label,
        status,
        bytes.length,
        await p
          .locator("canvas")
          .evaluate((c) => [c.dataset.pathTriangles, c.dataset.spans]),
      );
      assert(bytes.length > 40000);
    };
    for (const name of (
      env.VIEWS || "borgo,kyoto,villa,sera,buio,tramonto,debarcadero"
    ).split(",")) {
      await p.goto(
        "http://127.0.0.1:" +
          server.httpServer.address().port +
          "/?acqua&scatto=caraibi&prova=" +
          name,
      );
      await p.waitForFunction(
        () =>
          window.readyHome?.() || document.querySelector("output")?.textContent,
        null,
        { timeout: 20000 },
      );
      assert.deepEqual(errors.slice(0, 1), []);
      await p.keyboard.press("h");
      if (!env.ALIGN) await p.mouse.click(681, 330);
      if (env.PAN || env.PANX) {
        await p.mouse.move(655, 500);
        await p.mouse.down({ button: "right" });
        await p.mouse.move(
          655 + Number(env.PANX || 0),
          500 + Number(env.PAN || 0),
          { steps: 5 },
        );
        await p.mouse.up({ button: "right" });
      }
      await p.waitForTimeout(888);
      await shot(name);
      if (env.TIMES)
        for (const dt of env.TIMES.split(",")) {
          await p.evaluate((n) => window.tick(n), Number(dt));
          await p.waitForFunction(() => window.readyHome());
          await shot(name + "-" + dt);
        }
      if (env.ROTATE) {
        await p.mouse.move(689, 463);
        await p.mouse.down();
        await p.mouse.move(
          689 + Number(env.ROTATE),
          463 + Number(env.LIFT || 0),
          { steps: 6 },
        );
        await p.mouse.up();
        await shot(name + "-ruota");
      }
      if (env.ZOOM) {
        const [x, y, d] = env.ZOOM.split(",").map(Number);
        await p.mouse.move(x, y);
        await p.mouse.wheel(0, d);
        await p.evaluate(() => window.tick(42));
        await p.waitForFunction(() => window.readyHome());
        if (env.ALIGN) {
          const [sx, sy] = env.ALIGN.split(",").map(Number);
          await p.mouse.click(sx, sy);
          await p.evaluate(() => window.tick(12));
          await p.waitForFunction(() => window.readyHome());
        }
        if (env.ALIGN) {
          await p.waitForFunction(
            () => document.querySelector("canvas").dataset.focus === "spot",
          );
          await p.evaluate(() =>
            Promise.all(
              document
                .querySelector(".focus-ring")
                .getAnimations()
                .map((anim) => anim.finished),
            ),
          );
        }
        await shot(name + "-vicino");
      }
    }
  });
} finally {
  await server.close();
}
