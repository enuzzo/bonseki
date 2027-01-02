// Count the response bodies actually requested, workers included. Cold
// HTTP cache on every URL. A single isolated, disposable Chrome profile.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { gzipSync } from "node:zlib";
import { extname } from "node:path";
import { strict as assert } from "node:assert";
import { withChrome } from "../support/browser-test.mjs";
import {
  release,
  releaseName,
  compressed,
  size,
  base,
} from "../../tools/sito.mjs";
import { places } from "../../src/places/places.mjs";

const files = await release();
for (const name of [
  ".env",
  "stone.glb",
  "test/index.html",
  "mock/index.html",
  "studio.mp4",
  "assets/main-12345678.js.map",
  "../index.html",
])
  assert.equal(releaseName(name), false);
assert.match(
  files.get("index.html").toString(),
  /name="robots" content="noindex,nofollow"/,
);
assert.match(files.get("index.html").toString(), /<title>Bonseki<\/title>/);
assert.match(files.get("index.html").toString(), /rel="icon" href="data:image/);
assert.match(
  files.get("index.html").toString(),
  /property="og:image" content="https:[^"]+\/anteprima\.jpg"/,
);
const data = new Map();
for (const [name, bytes] of files)
  data.set(name, compressed(name) ? gzipSync(bytes) : bytes);
console.log("Pacchetto", size(files));
const mime = {
  ".json": "application/json",
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".glb": "model/gltf-binary",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};
let hits = [];
const bad = [];
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://127.0.0.1").pathname;
  const name =
    path === base
      ? "index.html"
      : path.startsWith(base)
        ? path.slice(base.length)
        : "";
  if (!data.has(name)) {
    bad.push(name);
    res.writeHead(404).end();
    return;
  }
  hits.push(name);
  res.writeHead(200, {
    "Cache-Control": "no-store",
    "Content-Type": mime[extname(name)] || "text/plain",
    "Content-Length": data.get(name).length,
    ...(compressed(name) ? { "Content-Encoding": "gzip" } : {}),
  });
  res.end(data.get(name));
});
const routes = [
  ["/", "L'isola dei pirati"],
  ["/?cala", "L'isola dei pirati"],
  ["/?acqua", "Il mio diorama"],
  ["/?acqua&luogo=corallo", "L'isola dei pirati"],
  ["/?acqua&luogo=neon", "Tokyo · Vicoli al neon"],
  // A link shared before two places became one.
  ["/?acqua&luogo=ciliegi", "Via Sakura"],
  ["/?acqua&luogo=forra", "L'isola dei pirati"],
];
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const home = "http://127.0.0.1:" + server.address().port;
  await withChrome(async (b) => {
    const p = await b.newPage({
      viewport: { width: 816, height: 563 },
      deviceScaleFactor: 1,
      hasTouch: true,
    });
    try {
      p.on("pageerror", (err) => bad.push(err.message));
      p.on("response", (response) => {
        if (response.status() >= 400)
          bad.push(response.status() + " " + response.url());
      });
      // Observe the actual master output, with a silent destination in
      // the test profile. Never use the microphone or system volume.
      await p.addInitScript(() => {
        window.audioChecks = [];
        const connect = AudioNode.prototype.connect;
        window.AudioContext = class extends window.AudioContext {
          constructor(opts) {
            super(opts);
            window.audioChecks.push(this);
            this.probe = this.createAnalyser();
            const mute = this.createGain();
            mute.gain.value = 0;
            this.probe.connect(mute);
            connect.call(mute, this.destination);
          }
        };
        AudioNode.prototype.connect = function (node, ...args) {
          const c = this.context;
          if (c.probe && node === c.destination)
            return connect.call(this, c.probe);
          return connect.call(this, node, ...args);
        };
      });
      const speaker = p.getByRole("button", {
        name: "Suoni del luogo",
        exact: true,
      });
      const audible = () =>
        p.waitForFunction(
          () => {
            const ctx = window.audioChecks[0];
            if (ctx?.state !== "running") return false;
            const samples = new Float32Array(ctx.probe.fftSize);
            ctx.probe.getFloatTimeDomainData(samples);
            return samples.some((v) => Math.abs(v) > 0.0001);
          },
          null,
          { timeout: 4200 },
        );
      let gate,
        skip = "";
      await p.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith(home + base)) {
          if (skip && url.endsWith(skip)) return route.abort();
          if (gate && route.request().resourceType() === "script")
            return gate.then(() => route.continue());
        }
        if (url.startsWith(home + base) || /^(blob|data):/.test(url))
          return route.continue();
        bad.push("Richiesta esterna");
        return route.abort();
      });
      const menu = p.getByRole("button", { name: "Luoghi", exact: true });
      for (const [path, name] of routes) {
        await p.goto("about:blank");
        hits = [];
        // Hold the engine only. The first drawing and its title must be
        // live before any client module or worker can run.
        const inspect = path === "/" || path.endsWith("neon");
        if (path === "/?cala") skip = ".json";
        let resume;
        if (inspect) gate = new Promise((done) => (resume = done));
        try {
          await p.goto(home + base + path.slice(1), { waitUntil: "commit" });
          if (inspect) {
            await p.waitForSelector("#ingresso .tavola path", {
              state: "attached",
              timeout: 6000,
            });
            assert.equal(
              await p.locator("#ingresso .titolo").innerText(),
              name,
            );
            assert.equal(
              await p.locator("#root").evaluate((el) => el.inert),
              true,
            );
            assert.equal(await p.locator("canvas").count(), 0);
            // So is its typeface, before the application asks for it.
            await p.waitForFunction(() =>
              [...document.fonts].some(
                (f) => f.family.includes("Sofia Sans") && f.status === "loaded",
              ),
            );
            // The sprue is there from the first moment, and is filling.
            const kit = p.getByRole("img", { name: "Bonseki" });
            assert.equal(await kit.count(), 1);
            const full = () =>
              kit.evaluate((el) =>
                Number(getComputedStyle(el).getPropertyValue("--bk-full")),
              );
            const first = await full();
            await p.waitForFunction(
              (was) =>
                Number(
                  getComputedStyle(
                    document.querySelector("#ingresso .kit"),
                  ).getPropertyValue("--bk-full"),
                ) > was,
              first,
            );
            assert.ok((await full()) < 0.5);
            assert.equal(
              await p.locator("#ingresso.notte").count(),
              Number(/neon|ciliegi/.test(path)),
            );
            assert.equal(hits.filter((f) => f.endsWith(".json")).length, 1);
          }
        } finally {
          gate = null;
          resume?.();
        }
        await p.waitForSelector("canvas[data-population=ready]", {
          timeout: 35000,
        });
        if (skip) {
          assert.equal(hits.filter((f) => f.endsWith(".json")).length, 0);
          skip = "";
        }
        assert.equal(await p.title(), "Bonseki · " + name);
        await p.waitForSelector("#ingresso", { state: "detached" });
        assert.equal(
          await p.locator("#root").evaluate((el) => el.inert),
          false,
        );
        assert.equal(await p.locator(".openingView").count(), 0);
        // The sign is a drawing; whoever listens hears the name of the button.
        assert.equal(await menu.locator(".ro-nome svg").count(), 2);
        assert.equal(await menu.getAttribute("title"), "Luoghi · " + name);
        assert.equal(await p.locator('a[href="?cala"]').count(), 0);
        assert.equal(await p.locator("output,.lostPlace").count(), 0);
        await p.waitForLoadState("networkidle");
        await p.evaluate(() => document.fonts.ready.then(() => true));
        const count = (group) =>
          hits.reduce((n, k) => n + group.get(k).length, 0);
        console.log(
          path,
          hits.length,
          count(files),
          "byte",
          count(data),
          "con gzip",
          hits.join(" "),
        );
        assert.ok(
          hits.includes("index.html") && hits.some((f) => f.endsWith(".js")),
        );
        assert.equal(
          await p
            .locator("canvas")
            .first()
            .evaluate((c) => c.width > 1 && c.height > 1),
          true,
        );
        assert.deepEqual(bad, []);
        assert.equal(await speaker.getAttribute("aria-pressed"), "false");
        assert.equal(await p.evaluate(() => window.audioChecks.length), 0);
        if (path === "/") {
          await speaker.tap();
          await audible();
          assert.equal(await speaker.getAttribute("aria-pressed"), "true");
          assert.equal(p.url(), home + base);
          await menu.press("Enter");
          const grid = p.locator(".placesGrid");
          await grid.waitFor();
          assert.equal(
            await grid.locator("button[aria-current=page]").innerText(),
            name,
          );
          const tokyo = grid.getByRole("button", { name: /Vicoli al neon/ });
          await tokyo.press("Enter");
          await p.waitForURL(home + base + "?acqua&luogo=neon");
          await p.waitForSelector("canvas[data-population=ready]", {
            timeout: 35000,
          });
          assert.equal(await p.title(), "Bonseki · Tokyo · Vicoli al neon");
          await p.waitForSelector("#ingresso", { state: "detached" });
          await audible();
          await p.keyboard.press("m");
          await p.waitForFunction(
            () => window.audioChecks[0]?.state === "closed",
          );
          assert.equal(await speaker.getAttribute("aria-pressed"), "false");
          console.log(
            "Audio · silenzio iniziale, attivazione, cambio di luogo e arresto con M verificati",
          );
          assert.deepEqual(bad, []);
        }
      }
      await p.setViewportSize({ width: 390, height: 768 });
      await p.emulateMedia({ reducedMotion: "reduce" });
      await menu.tap();
      await p.waitForSelector(".placesGrid button");
      const photos = await p
        .locator(".placesGrid img")
        .evaluateAll(async (images) => {
          await Promise.all(images.map((i) => i.decode()));
          return images.map((i) => i.src);
        });
      assert.deepEqual(
        photos.sort(),
        places
          .map(({ id }) => {
            const name = "luoghi/" + id + ".jpg";
            const revision = createHash("sha256")
              .update(files.get(name))
              .digest("hex")
              .slice(0, 12);
            return home + base + name + "?v=" + revision;
          })
          .sort(),
      );
      await p
        .locator(".placesGrid button")
        .filter({ hasText: "L'isola dei pirati" })
        .tap();
      await p.waitForURL(home + base + "?acqua&luogo=isola");
      await p.waitForSelector('canvas[data-population="ready"]');
      await p.waitForSelector("#ingresso", { state: "detached" });
      assert.deepEqual(bad, []);
      await p.goto(home + base + "?acqua&luogo=inesistente");
      await p.waitForSelector(".lostPlace");
      assert.equal(await p.locator("#ingresso").count(), 0);
      assert.equal(await p.locator("#root").evaluate((el) => el.inert), false);
      skip = ".js";
      await p.goto(home + base);
      await p.waitForSelector("#ingresso.errore a", { timeout: 5000 });
      assert.equal(await p.locator("#ingresso a").innerText(), "Riprova");
      assert.deepEqual(bad, []);
      console.log(
        photos.length,
        "anteprime e passaggio con tocco all'isola dei pirati",
      );
    } finally {
      await p.close();
    }
  });
} finally {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}
