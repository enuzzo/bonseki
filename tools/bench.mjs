import { choose } from "../tests/browser/choice-test.mjs";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", console.log);
  p.on("console", (m) => {
    console.log(m.text().slice(0, 1000));
  });
  await p.goto("http://127.0.0.1:5186/?cala");
  console.log(await p.evaluate(() => document.body.innerText));
  await p.waitForSelector("canvas[data-stone]", { timeout: 60000 });
  console.log(
    await p.evaluate(() => document.querySelector("canvas")?.outerHTML),
  );
  console.log(
    await p.evaluate(() => {
      let gl = document.querySelector("canvas").getContext("webgl2");
      return gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  await p.screenshot({ path: "cala.png" });
  for (let phase of ["ferma", "orbita", "alza"]) {
    if (phase === "alza") await p.getByText("Alza", { exact: true }).click();
    if (phase !== "ferma") {
      await p.mouse.move(530, 400);
      await p.mouse.down();
    }
    console.log(
      phase,
      await p.evaluate(
        (phase) =>
          new Promise((resolve) => {
            const c = document.querySelector("canvas"),
              ts = [];
            function fire(type, x) {
              c.dispatchEvent(
                new PointerEvent(type, {
                  clientX: x,
                  clientY: 400,
                  pointerId: 1,
                  pointerType: "mouse",
                  button: 0,
                  buttons: 1,
                  bubbles: true,
                }),
              );
            }
            function frame(t) {
              ts.push(t);
              if (phase !== "ferma") {
                fire("pointermove", 530 + Math.sin((t - ts[0]) * 0.003) * 100);
              }
              if (t - ts[0] < 3300) return requestAnimationFrame(frame);

              let ms = ts
                .slice(3)
                .map((v, i) => v - ts[i + 2])
                .sort((a, b) => a - b);
              resolve([
                (1000 * ms.length) / (ts.at(-1) - ts[2]),
                ms[Math.floor(ms.length * 0.95)],
              ]);
            }
            requestAnimationFrame(frame);
          }),
        phase,
      ),
    );
    if (phase !== "ferma") await p.mouse.up();
  }
  await p.getByLabel("Centra vista").click();
  await p.getByLabel("Ripristina scena").click();
  for (const name of [
    "Specchio",
    "Placida",
    "Alpina",
    "Oceano",
    "Grandi onde",
    "Tempesta",
    "Temporale",
  ]) {
    await choose(p, "Acqua e onde", name);
    if (name === "Temporale" || name === "Alpina")
      await p.screenshot({ path: name + ".png" });
  }
} finally {
  await b.close();
}
