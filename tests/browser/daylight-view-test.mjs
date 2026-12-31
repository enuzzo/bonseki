import assert from "node:assert/strict";
import { inspectSet } from "../support/inspect-set.mjs";
import { restingBox } from "../support/browser-test.mjs";
import { studio } from "../support/inquadrature.mjs";

await inspectSet(
  {
    pose: studio("riva"),
    patch: {
      school: [4.1, -13.7],
      tilt: 0,
      wind: 0,
      tide: 0,
      fish: 0,
      leafFall: 0,
      sway: 0,
    },
    areas: {
      porch: [520, 43, 265, 151],
      shore: [321, 213, 225, 164],
      red: [778, 491, 264, 139, "red"],
      blue: [778, 491, 264, 139, "blue"],
    },
  },
  async ({ p, slider, sample, ready }) => {
    const tap = (idx) => p.locator("aside button").nth(idx).tap();
    const start = await sample();
    await tap(2);
    const turn = slider("Ruota la luce");
    const key = slider("Sole diretto");
    assert.equal(await turn.inputValue(), "-108");
    await turn.fill("49");
    const other = await sample();
    await key.press("Home");
    const soft = await sample();
    await turn.fill("-108");
    const diffuse = await sample();
    await key.fill("82");
    const restore = await sample();
    await tap(0);
    const tone = slider("Tono ambrato");
    await tone.press("End");
    const strong = await sample();
    await tone.press("Home");
    const clear = await sample();
    console.table({ start, other, soft, diffuse, restore, strong, clear });
    for (const v of [other, soft, diffuse, restore, strong, clear])
      assert.equal(v.gen, start.gen);
    assert(
      Math.abs(start.shore - other.shore) +
        Math.abs(start.porch - other.porch) >
        4,
    );
    for (const k of ["shore", "porch"]) {
      assert(Math.abs(start[k] - restore[k]) < 0.7);
      // The light meter follows the tint too, by a hair.
      assert(Math.abs(clear[k] - strong[k]) < 2);
    }
    // The amber slider changes colour. A weighted brightness can
    // cancel the red gain and the blue loss in an otherwise valid image.
    assert(clear.blue - strong.blue > 8);
    assert(strong.red - strong.blue > clear.red - clear.blue + 10);
    assert(Math.abs(soft.shore - diffuse.shore) < 0.7);
    assert(Math.abs(soft.porch - diffuse.porch) < 0.7);
    await tone.fill("78");
    await p.waitForFunction(
      () => JSON.parse(localStorage["isola.lab1"]).amber === 78,
    );
    await p.reload();
    await ready();
    await p.setViewportSize({ width: 375, height: 720 });
    await tap(0);
    assert.equal(await tone.getAttribute("aria-valuetext"), "78%");
    await tap(2);
    await turn.press("End");
    assert.equal(await turn.getAttribute("aria-valuetext"), "180°");
    for (const knob of [turn, key]) {
      await knob.scrollIntoViewIfNeeded();
      const rect = await restingBox(knob);
      assert(
        rect &&
          rect.x >= 0 &&
          rect.x + rect.width <= 375 &&
          rect.y >= 0 &&
          rect.y + rect.height <= 720,
      );
      await knob.tap({
        position: { x: rect.width * 0.19, y: rect.height * 0.5 },
      });
    }
    assert(+(await key.inputValue()) < 30);
    console.log("Luce · tocco e tastiera, ripristino, ambra, 375 px");
  },
);
