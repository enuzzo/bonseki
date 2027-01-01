import { choose } from "./choice-test.mjs";
import assert from "node:assert/strict";

import { inspectSet } from "../support/inspect-set.mjs";
import { restingBox } from "../support/browser-test.mjs";
await inspectSet(
  {
    patch: { hour: 21, lanterns: 85 },
    pose: {
      eye: [2.6, 7.3, -26.44],
      target: [-0.04, 3.8, -7.91],
      pin: [-0.47, 3.75, -8.25],
    },
    areas: {
      lamp: [472, 378, 17, 29],
      paper: [617, 390, 29, 55],
      floor: [488, 522, 110, 13],
      rail: [656, 593, 143, 59],
      // The plaster beside the windows: no lamp of its own.
      unlit: [300, 159, 41, 40],
      upstairs: [639, 159, 41, 40],
      beside: [459, 159, 41, 40],
      roof: [550, 35, 124, 39],
    },
  },
  async ({ p, sample, ready, slider }) => {
    const panel = p.locator("aside button").nth(2);
    const bulbs = slider("Lanterne"),
      master = slider("Luci delle case");
    const full = await sample();
    await panel.click();
    await bulbs.press("Home");
    const zero = await sample();
    await bulbs.fill("42");
    const middle = await sample();
    await bulbs.press("End");
    const bright = await sample();
    await master.fill("0");
    const dark = await sample();
    assert.equal(await bulbs.count(), 0);
    console.table({ zero, middle, full, bright, dark });
    for (const name of ["lamp", "paper", "floor"]) {
      assert(full[name] > zero[name] + 4, name + " unchanged");
      assert(
        middle[name] > zero[name] && middle[name] < full[name],
        name + " nonlinear reversal",
      );
      assert(bright[name] >= full[name], name + " bright");
    }
    // Elsewhere only the light meter answers, closing a hair for the lamps.
    assert(Math.abs(zero.upstairs - full.upstairs) < 2);
    assert(Math.abs(zero.unlit - full.unlit) < 2);
    assert(full.upstairs > full.unlit + 38);
    assert(Math.abs(zero.roof - full.roof) < 1);
    assert(full.upstairs > dark.upstairs + 38);
    assert(Math.abs(dark.upstairs - dark.beside) < 12);
    assert.equal(full.gen, dark.gen);
    await master.fill("85");
    await bulbs.fill("37");
    const studio = p.locator("aside button").nth(3);
    await studio.click();
    const wear = slider("Patina");
    await wear.press("Home");
    const newWood = await sample();
    await wear.press("End");
    const oldWood = await sample();
    assert.equal(newWood.gen, oldWood.gen);
    assert(
      Math.abs(newWood.rail - oldWood.rail) > 0.25 ||
        Math.abs(newWood.floor - oldWood.floor) > 1,
      "Patina assente",
    );
    await slider("Ombre vicine").fill("0");
    const flat = await sample();
    // The rail stands among things that shade it. The plaster marked as unlit
    // does not: what is near sends it light too, and the two nearly cancel out.
    assert(
      flat.paper > oldWood.paper && flat.rail > oldWood.rail + 2,
      "Contatti invariati",
    );
    await slider("Ombre vicine").fill("82");
    for (const [mode, n] of [
      ["Leggeri", "0"],
      ["Fini", "4"],
    ]) {
      await choose(p, "Contorni", mode);
      await p.waitForFunction(
        (count) => document.querySelector("canvas").dataset.samples === count,
        n,
      );
      const observed = await sample();
      assert(Math.abs(observed.upstairs - oldWood.upstairs) < 9);
    }
    console.log(
      "Legno",
      newWood.floor,
      oldWood.floor,
      "Contatto",
      flat.unlit,
      oldWood.unlit,
    );
    await p.waitForFunction(
      () =>
        JSON.parse(localStorage["isola.lab1"]).lanterns === 37 &&
        JSON.parse(localStorage["isola.lab1"]).wear === 100,
    );
    await p.reload();
    await ready();
    await p.setViewportSize({ width: 375, height: 720 });
    await panel.tap();
    assert.equal(await bulbs.inputValue(), "37");
    await bulbs.scrollIntoViewIfNeeded();
    const rect = await restingBox(bulbs);
    assert(
      rect &&
        rect.x >= 0 &&
        rect.y >= 0 &&
        rect.x + rect.width <= 375 &&
        rect.y + rect.height <= 720,
    );
    await bulbs.tap({
      position: { x: rect.width * 0.82, y: rect.height * 0.5 },
    });
    assert(+(await bulbs.inputValue()) > 63);
    await studio.tap();
    assert.equal(await wear.inputValue(), "100");
    await wear.scrollIntoViewIfNeeded();
    assert.equal(await wear.getAttribute("aria-valuetext"), "100%");
    console.log(
      "Lanterne · portico, intensità, stanze, persistenza, tocco e tastiera.",
    );
  },
);
