import assert from "node:assert/strict";
import { createServer } from "vite";
import { withChrome } from "../support/browser-test.mjs";

// The clock of the Tokyo alley, moved by hand in the panel.
const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
const url = "http://127.0.0.1:" + server.httpServer.address().port;
try {
  await withChrome(async (b) => {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto(url + "/?acqua&luogo=neon");
    await p.locator("canvas[data-ready]").waitFor({ timeout: 40000 });
    const keys = ["hour", "rainfall", "weather", "cloud", "theme", "sunTurn"];
    const read = () =>
      p.evaluate((keys) => {
        const s = window.__alpeggio.state;
        return Object.fromEntries(keys.map((k) => [k, s[k]]));
      }, keys);
    const until = (hour) =>
      p.waitForFunction((h) => window.__alpeggio.state.hour === h, hour, {
        timeout: 8000,
      });
    const clock = p.getByRole("slider", { name: "Ora locale", exact: true });
    for (let i = 0; i < 12 && !(await clock.isVisible()); i++)
      await p.locator("aside button").nth(i).click();
    await clock.fill("22.5");
    await until(22.5);
    const night = await read();
    assert(night.rainfall > 0, "it rains at night");
    await clock.fill("16.5");
    await until(16.5);
    const day = await read();
    assert.equal(day.rainfall, 0, "the rain stops by day");
    assert.notEqual(day.sunTurn, night.sunTurn);
    await clock.fill("22.5");
    await until(22.5);
    assert.deepEqual(await read(), night, "the night returns as it was");
    console.log("daybreak: rain, sun and back again");
  });
} finally {
  await server.close();
}
