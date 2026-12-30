// Printed matter and the submerged parts of the two broths are drawn
// once per material. The lip, toppings and visible noodles are in relief.
// No photo, downloaded font or network request is used here.
import * as T from "three";
import { menus } from "./orders.mjs";
const tau = 2 * Math.PI;
const typeface = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
const condensed =
  '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';
export function pantry() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 768;
  const p = c.getContext("2d", { alpha: false });
  let seed = 3819;
  function r() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rect = (x, y, w, h, ink) => {
    p.fillStyle = ink;
    p.fillRect(x, y, w, h);
  };
  function oval(x, y, a, b, col, rot = 0) {
    p.beginPath();
    p.ellipse(x, y, a, b, rot, 0, tau);
    p.fillStyle = col;
    p.fill();
  }
  rect(0, 0, c.width, c.height, "#eecc91");
  p.textAlign = "center";
  p.textBaseline = "middle";
  for (let j = 0; j < 3; j++) {
    const cafe = j === 1;
    menus[2 * j].forEach(([name, price], i) => {
      p.save();
      p.translate(i * 84, 256 * j);
      const muted = cafe ? "#fbeac2" : j ? "#f8dda6" : "#edc082",
        ink = cafe ? "#431e16" : "#1c120d";
      rect(0, 0, 84, 256, muted);
      for (let d = 0; d < 380; d++)
        rect(
          r() * 84,
          r() * 256,
          0.33 + r() * 0.9,
          2 + r() * 22,
          r() > 0.4 ? "#572b0a0a" : "#ffefcc26",
        );
      if (cafe) {
        p.strokeStyle = "#ad602e";
        p.lineWidth = 1.6;
        p.strokeRect(8, 10, 68, 236);
        p.strokeRect(11, 13, 62, 230);
      }
      const glyphs = [...name],
        step = Math.min(67, 158 / glyphs.length);
      for (const [a, letter] of glyphs.entries()) {
        p.save();
        p.translate(
          42 + r() * 1.8 - 1,
          102 + step * (a - 0.5 * (glyphs.length - 1)),
        );
        if (letter === "ー") p.rotate(Math.PI * 0.5);
        p.rotate(r() * 0.064 - 0.032);
        p.font =
          "800 " + Math.min(step, 55) + "px " + (cafe ? typeface : condensed);
        p.fillStyle = ink;
        p.fillText(letter, 0, 0, 55);
        p.restore();
      }
      p.fillStyle = "#a11c10";
      p.font = "bold 22px " + condensed;
      p.fillText(price + "円", 42, 216, 54);
      p.restore();
    });
    // The eighth column carries a pressure gauge and paper seals.
    p.save();
    p.translate(7 * 84 + 42, j * 256 + 128);
    if (j === 0) {
      rect(-42, -128, 84, 256, "#e8e3cc");
      for (let k = 0; k < 19; k++) {
        p.save();
        p.rotate(-2.2 + (4.4 * k) / 18);
        rect(-0.8, -33, 1.6, k % 3 ? 4 : 8, k > 14 ? "#ca280d" : "#573521");
        p.restore();
      }
      p.rotate(0.6);
      rect(-1.36, -28, 2.72, 37, "#301c13");
      oval(0, 0, 3.8, 3.8, "#23160c");
    } else {
      rect(-42, -128, 84, 256, j === 1 ? "#ffdfa5" : "#ab2c0f");
      p.font = "800 53px " + typeface;
      p.fillStyle = j === 1 ? "#552212" : "#ffe6b4";
      for (let i = 0; i < 2; i++)
        p.fillText((j === 1 ? "醤油" : "七味")[i], 0, -35 + 70 * i);
    }
    p.restore();
  }

  for (const light of [0, 1]) {
    p.save();
    p.translate(672, 352 * light);
    p.beginPath();
    p.rect(0, 0, 352, 352);
    p.clip();
    const stock = p.createRadialGradient(159, 144, 36, 176, 176, 166);
    stock.addColorStop(0, light ? "#d28b36" : "#81320d");
    stock.addColorStop(0.79, light ? "#d37d2e" : "#9d400e");
    stock.addColorStop(1, light ? "#7d2f09" : "#360f05");
    rect(0, 0, 352, 352, stock);
    // Each strand curls underneath the others. The shadows are tinted
    // by the broth. A radial fade leaves a dark edge around the bowl.
    for (let i = 0; i < 61; i++) {
      let x = 25 + 300 * r(),
        y = 35 + 270 * r(),
        a = r() * tau;
      p.beginPath();
      p.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        a += 2.05 * (r() - 0.5);
        const L = 18 + 18 * r(),
          u = Math.cos(a) * L,
          v = Math.sin(a) * L,
          b = 1.1 * (r() - 0.5);
        p.bezierCurveTo(
          x + 0.34 * u - v * b,
          y + 0.34 * v + u * b,
          x + 0.62 * u + v * b,
          y + 0.62 * v - u * b,
          (x += u),
          (y += v),
        );
      }
      const q = r();
      p.strokeStyle = "rgba(62,23,4," + (0.09 + 0.26 * q) + ")";
      p.lineWidth = 7;
      p.stroke();
      p.strokeStyle = "rgba(255,195,82," + (0.09 + 0.58 * q) + ")";
      p.lineWidth = 4.8;
      p.stroke();
      p.strokeStyle = "rgba(255,231,141," + (0.04 + 0.46 * q) + ")";
      p.lineWidth = 1.3;
      p.stroke();
    }
    const edge = p.createRadialGradient(176, 176, 100, 176, 176, 168);
    edge.addColorStop(0, "#50200823");
    edge.addColorStop(1, light ? "#9d5b29cc" : "#421100df");
    rect(0, 0, 352, 352, edge);
    for (let i = 0; i < 465; i++) {
      const radius = 0.49 + 6 * Math.pow(r(), 4),
        x = r() * 352,
        y = r() * 352;
      oval(x, y, radius * 1.1, radius, "#44160144");
      oval(x, y - 0.8, radius * 0.98, radius * 0.9, "#ffa4206a");
      oval(
        x + 0.2 * radius,
        y - 0.55 * radius,
        0.6 * radius,
        Math.min(0.91, 0.28 * radius),
        "#ffe19595",
        r() * 0.78,
      );
    }
    p.restore();
  }
  // Square spirals along the inside rim. The wrap is hidden in the gap.
  rect(672, 704, 352, 64, "#ffe9cb");
  for (let i = 0; i < 6; i++) {
    p.save();
    p.translate(672 + (i * 352) / 6, 706);
    p.strokeStyle = (i + 1) % 3 ? "#b8220d" : "#146041";
    p.lineWidth = 6.4;
    p.beginPath();
    p.moveTo(6, 54);
    p.lineTo(6, 8);
    p.lineTo(52, 8);
    p.lineTo(52, 51);
    p.lineTo(21, 51);
    p.lineTo(21, 23);
    p.lineTo(36, 23);
    p.lineTo(36, 39);
    p.stroke();
    p.restore();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
