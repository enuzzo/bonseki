import { preview } from "vite";
import { withChrome } from "../support/browser-test.mjs";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { decodeProject } from "../../src/app/project-file.mjs";
import { places } from "../../src/places/places.mjs";
import { choose } from "./choice-test.mjs";
const server = await preview({
  preview: { port: 0, open: false, host: "127.0.0.1" },
});
try {
  await withChrome(async (b, out) => {
    const page = await b.newPage({
      viewport: { width: 1376, height: 997 },
      acceptDownloads: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(15500);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message.slice(0, 360));
    });
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("GL_INVALID")) {
        errors.push(m.text());
        console.error(m.text().slice(-460));
      }
    });
    const name = (n) => page.getByRole("button", { name: n, exact: true });
    const title = name("Luoghi"),
      sheet = page.getByRole("dialog");
    const verify = async () => {
      assert.deepEqual(errors, []);
      assert.equal(
        await page
          .locator("canvas")
          .evaluate((c) => c.getContext("webgl2").getError()),
        0,
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    };
    const shot = async (n) => {
      await page.waitForTimeout(460);
      await verify();
      await page.screenshot({ path: join(out, n + ".jpg"), quality: 95 });
    };
    const until = async () => {
      await page.waitForFunction(
        () => document.querySelector("canvas[data-ready],.lostPlace,output"),
        null,
        { timeout: 35000 },
      );
      if (await page.locator(".lostPlace,output").count())
        throw Error(
          await page.locator(".lostPlace,output").first().innerText(),
        );
      await page.locator(".openingView").waitFor({ state: "detached" });
      await verify();
    };
    const open = async () => {
      await title.click();
      await sheet.waitFor();
      await page.waitForFunction(() =>
        [...document.querySelectorAll(".placesGrid img")].every(
          (i) => i.naturalWidth > 100,
        ),
      );
      await page.waitForTimeout(363);
    };
    const go = async (fn) => {
      const nav = page.waitForNavigation({ waitUntil: "domcontentloaded" });
      await fn();
      await nav;
      await until();
    };
    const read = async () => {
      const download = page.waitForEvent("download");
      await name("Esporta").click();
      const file = await download;
      assert(file.suggestedFilename().endsWith(".isola.json"));
      const bytes = await readFile(await file.path());
      await file.delete();
      return bytes;
    };
    const home = JSON.stringify({
      seed: 82,
      type: 3,
      bed: 3,
      level: 0.4,
      wind: 8,
      tilt: 31,
      boatMode: 0,
    });
    await page.addInitScript((saved) => {
      if (!localStorage["isola.lab1"]) localStorage["isola.lab1"] = saved;
    }, home);
    const url = `http://127.0.0.1:${server.httpServer.address().port}/?acqua`;
    const untouched = async () => {
      assert.equal(await page.evaluate(() => localStorage["isola.lab1"]), home);
      assert.equal(
        await page.evaluate(() => localStorage["isola.prova.caraibi.09"]),
        undefined,
      );
    };
    await page.goto(url);
    await until();
    await page.mouse.click(658, 483);
    await page.waitForFunction(
      () => document.querySelector("canvas").dataset.focus === "spot",
    );
    await page.mouse.move(655, 500);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(730, 555, { steps: 4 });
    await page.mouse.up({ button: "right" });
    await open();
    await page.locator(".myDesk img").waitFor();
    await shot("raccolta");
    const original = decodeProject((await read()).toString());
    assert(original.pose.pin);
    assert.equal(original.state.seed, 82);
    assert.equal(await sheet.locator(".localCopies").count(), 0);
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
    assert(await title.evaluate((b) => b === document.activeElement));
    await title.press("Enter");
    await sheet.waitFor();
    await go(() => name("Via Sakura").click());
    assert(page.url().endsWith("luogo=sakura"));
    await shot("sakura-aperta");
    await untouched();
    assert.equal(
      await page.locator("canvas").getAttribute("data-houses"),
      String(places[0].state.houses.length),
    );
    await page.locator("aside button").nth(2).click();
    await choose(page, "Stagione", "Autunno");
    await page.waitForURL(/progetto=/);
    const firstUrl = page.url();
    await page.reload();
    await until();
    await open();
    console.log("copia aperta");
    const changed = decodeProject((await read()).toString());
    assert.equal(changed.state.season, 3);
    assert.equal(changed.state.houses.length, places[0].state.houses.length);
    assert.equal(await page.locator(".fileRow").count(), 1);
    assert.deepEqual(changed.pose.pin, places[0].pose.pin);
    console.log(
      "Prima modifica e ricarica su copia",
      changed.name,
      changed.state.season,
    );
    await name("Rinomina " + changed.name).click();
    await page.getByLabel("Nome del diorama").fill("Brezza fh [1]");
    await name("Salva").click();
    await name("Brezza fh [1]").waitFor();
    assert(await page.locator("header").isVisible());
    await shot("copia");
    await name("Salva una copia").click();
    await page.getByLabel("Nome del diorama").fill("Il ponte – sera");
    await go(() => name("Salva").click());
    assert.notEqual(page.url(), firstUrl);
    await open();
    const bytes = await read();
    const payload = decodeProject(bytes.toString());
    assert.equal(payload.name, "Il ponte – sera");
    assert.deepEqual(payload.state, changed.state);
    await go(() => name("Via Sakura").click());
    await open();
    const pristine = decodeProject((await read()).toString());
    assert.equal(pristine.state.season, 1);
    assert.equal(await page.locator(".fileRow").count(), 2);
    const ingest = (buffer) =>
      sheet.locator('input[type="file"]').setInputFiles({
        name: "test.isola.json",
        mimeType: "application/json",
        buffer,
      });
    await ingest(
      Buffer.from(
        JSON.stringify({
          ...pristine,
          state: { ...pristine.state, seed: 1e11 },
        }),
      ),
    );
    await sheet.getByRole("alert").waitFor();
    assert(page.url().endsWith("luogo=sakura"));
    await go(() => ingest(bytes));
    await untouched();
    await open();
    const returned = decodeProject((await read()).toString());
    assert.deepEqual(returned.state, payload.state);
    assert.equal(returned.name, payload.name + " · 2");
    for (const [i, v] of returned.pose.eye.entries())
      assert(Math.abs(v - payload.pose.eye[i]) < 0.0001);
    assert.equal(await page.locator(".fileRow").count(), 3);
    await name("Elimina Brezza fh [1]").click();
    await sheet.getByRole("button", { name: "Annulla", exact: true }).click();
    assert.equal(await page.locator(".fileRow").count(), 3);
    await name("Elimina Brezza fh [1]").click();
    await name("Elimina").click();
    await page.waitForFunction(
      () => document.querySelectorAll(".fileRow").length === 2,
    );
    await go(() => name("Il mio diorama").click());
    await untouched();
    await open();
    const again = decodeProject((await read()).toString());
    assert.deepEqual(again.state, original.state);
    for (const [i, v] of again.pose.eye.entries())
      assert(Math.abs(v - original.pose.eye[i]) < 0.0001);
    assert.deepEqual(again.pose.pin, original.pose.pin);
    console.log(
      "Esportazione, file respinto, importazione, eliminazione esplicita, tavolo, fuoco e camera OK",
    );
    for (const [width, height] of [
      [1100, 720],
      [900, 672],
      [780, 560],
      [620, 650],
      [398, 812],
      [320, 640],
      [740, 336],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(215);
      const ok = await page.evaluate(() => {
        const d = document.querySelector("dialog");
        const a = d.getBoundingClientRect();
        const actions = d.querySelector(".fileActions").getBoundingClientRect();
        return [
          a.left >= 0,
          a.top >= 0,
          a.right <= innerWidth + 1,
          a.bottom <= innerHeight + 1,
          actions.bottom <= a.bottom + 1,
          d.scrollWidth <= d.clientWidth + 1,
        ];
      });
      assert(ok.every(Boolean), width + " " + ok);
      if (width === 320 || width === 740) await shot("luoghi-" + width);
    }
    await page.setViewportSize({ width: 390, height: 778 });
    await go(() => name("L'isola dei pirati").tap());
    await title.tap();
    await sheet.waitFor();
    await name("Salva una copia").tap();
    await page.getByLabel("Nome del diorama").fill("🌿 Arcipelago");
    await go(() => name("Salva").tap());
    await untouched();
    await verify();
    // Simulate an atomic commit from another tab, without opening a second
    // renderer. A stale snapshot must never overwrite that revision.
    const id = new URL(page.url()).searchParams.get("progetto");
    assert(id);
    await page.evaluate(
      (id) =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open("isola.luoghi");
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction("photos", "readwrite");
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onabort = () => reject(tx.error);
            const cards = tx.objectStore("photos"),
              r = cards.get(id);
            r.onsuccess = () =>
              cards.put(
                {
                  ...r.result,
                  revision: r.result.revision + 1,
                  writer: "vicino",
                  name: "Altra scheda",
                },
                id,
              );
          };
        }),
      id,
    );
    await title.tap();
    await sheet.getByRole("alert").waitFor();
    assert.match(await sheet.getByRole("alert").innerText(), /altra scheda/);
    await name("Altra scheda").waitFor();
    await name("Salva una copia").tap();
    await page.getByLabel("Nome del diorama").fill("Recupero");
    await go(() => name("Salva").tap());
    assert.notEqual(new URL(page.url()).searchParams.get("progetto"), id);
    await open();
    await name("Altra scheda").waitFor();
    await name("Recupero").waitFor();
    await untouched();
    await verify();
    console.log(
      "Conflitto di revisione · originale e copia di recupero distinti",
    );
    console.log(
      "OK · raccolta locale, 7 layout, archivio, posa, tastiera e touch",
    );
  });
} finally {
  await server.close();
}
