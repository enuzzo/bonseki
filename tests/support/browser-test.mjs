import { chromium } from "playwright";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

// Each run owns exactly the folder returned by mkdtemp, never a shared path.
export async function withChrome(run, args = []) {
  const out = await mkdtemp(join(tmpdir(), "isola-qa-"));
  let browser, guard;
  try {
    // Apple silicon exposes no GPU temperature here and throttles by itself.
    if (process.env.ISOLA_GPU_LIMIT && process.arch !== "arm64") {
      const { watchGpu } = await import("./carico.mjs");
      guard = await watchGpu(Number(process.env.ISOLA_GPU_LIMIT), async () =>
        browser?.close(),
      );
    }
    browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      args,
    });
    guard?.check();
    if (process.env.KEEP_SHOTS === "1") console.log(out);
    return await run(browser, out);
  } finally {
    try {
      try {
        await browser?.close();
      } finally {
        await guard?.();
      }
    } finally {
      if (process.env.KEEP_SHOTS !== "1")
        await rm(out, { recursive: true, force: true });
    }
  }
}

// Where an element is once it has stopped moving: a panel slides in, and a box
// measured on the way is not where it will be touched.
export async function restingBox(locator) {
  let before = "";
  for (let i = 0; i < 50; i++) {
    const box = await locator.boundingBox();
    const now = JSON.stringify(box);
    if (box && now === before) return box;
    before = now;
    await new Promise((done) => setTimeout(done, 60));
  }
  throw Error("L’elemento non si ferma");
}
