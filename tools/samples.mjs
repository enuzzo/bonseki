// Local, reproducible photographs for the tool shelf. No second WebGL
// context in the running editor. Run this only when plant or architectural geometry changes.
import { createServer } from "vite";
import { withChrome } from "../tests/support/browser-test.mjs";
import { strict as assert } from "node:assert";
import { writeFile } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false, hmr: false },
  logLevel: "error",
});
try {
  await server.listen();
  await withChrome(async (b) => {
    const page = await b.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.route("**/__samples", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><link rel="icon" href="data:,">',
      }),
    );
    await page.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/__samples",
    );
    const houses = process.env.HOUSES === "1";
    const data = await page.evaluate(async (houses) => {
      const { makeSamples } = houses
        ? await import("/tools/sample-houses.js")
        : await import("/tools/sample-plants.js");
      return makeSamples();
    }, houses);
    assert.deepEqual(errors, []);
    const png = Buffer.from(data.split(",")[1], "base64");
    assert.equal(png.readUInt32BE(16), houses ? 384 : 1152);
    console.log("Campioni", png.length);
    await writeFile(
      new URL(
        "../src/app/" + (houses ? "houses.png" : "plants.png"),
        import.meta.url,
      ),
      png,
    );
  });
} finally {
  await server.close();
}
