import { createServer } from "vite";
import { strict as assert } from "node:assert";
import { join } from "node:path";
import { withChrome } from "./browser-test.mjs";

// A separate, throwaway Vite dependency cache avoids restarting the
// user's live preview in the middle of a graphics measurement.
export async function gpuProbe(modules, probe, args) {
  return withChrome(async (browser, out) => {
    const server = await createServer({
      configFile: false,
      cacheDir: join(out, "vite"),
      server: {
        host: "127.0.0.1",
        port: 0,
        open: false,
        hmr: false,
        watch: null,
      },
      optimizeDeps: { noDiscovery: true, exclude: ["three"] },
      plugins: [
        {
          name: "isola-gpu-probe",
          resolveId(id) {
            if (id === "/measure.js") return id;
          },
          load(id) {
            if (id === "/measure.js") return modules;
          },
        },
      ],
    });
    try {
      await server.listen();
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(-1300));
      });
      await page.route("**/measure", (r) =>
        r.fulfill({
          contentType: "text/html",
          body: '<link rel="icon" href="data:,">',
        }),
      );
      await page.goto(
        "http://127.0.0.1:" + server.httpServer.address().port + "/measure",
      );
      try {
        return await page.evaluate(probe, args);
      } finally {
        assert.deepEqual(errors, []);
      }
    } finally {
      await server.close();
    }
  });
}
