// This atlas is typeset at first use. All shop names, labels and motifs
// are invented here. No image, downloaded typeface, or network request.
import * as T from "three";
import { counterArt } from "./editions.mjs";
import { shopGraphics } from "./shop-graphics.mjs";
import { menus } from "./orders.mjs";
import {
  letters,
  accents,
  signInks,
  extraNames,
  kanbanRows,
  festival,
} from "./mise.mjs";

// Lamps sit in a lip. Frosted acrylic is brightest under their centres
// and catches old grime mostly inside the channel at top and bottom.
// Paint once, not on every frame. Stamps and food labels stay untouched.
function diffuser(ctx, tall, key) {
  const fall = tall
    ? ctx.createLinearGradient(0, 0, 160, 0)
    : ctx.createLinearGradient(0, 0, 0, 160);
  for (const [stop, alpha] of [
    [0, 0.42],
    [0.06, 0.18],
    [0.21, 0.033],
    [0.4, 0],
    [0.57, 0.032],
    [0.66, 0],
    [0.9, 0.09],
    [1, 0.32],
  ])
    fall.addColorStop(stop, "rgba(25,18,17," + alpha + ")");
  ctx.fillStyle = fall;
  ctx.fillRect(0, 0, 160, 160);
  let seed = 893 + key;
  const unit = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < 90; j++) {
    const x = unit() * 160,
      edge = j % 3 ? 0 : 160;
    const h = (j % 3 ? 1 : -1) * unit() ** 5 * 14;
    ctx.fillStyle = "rgba(62,37,18,0.18)";
    ctx.fillRect(x, edge, 0.6 + unit() * 0.8, h);
  }
  ctx.scale(tall ? 2.45 : 0.54, 1);
  for (const x of tall ? [4.6, 60.7] : [10, 286])
    for (const y of tall ? [5, 155] : [13, 147]) {
      ctx.fillStyle = "#110b0a9c";
      ctx.beginPath();
      ctx.arc(x, y, tall ? 1.12 : 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff6dcba";
      ctx.fillRect(
        x - (tall ? 0.57 : 1.6),
        y - (tall ? 0.98 : 2.2),
        tall ? 1.37 : 3.1,
        tall ? 0.68 : 1.45,
      );
    }
}

export function kanban() {
  const cell = 192,
    unit = 160,
    pad = (cell - unit) / 2;
  const sheet = document.createElement("canvas");
  sheet.width = cell * 8;
  sheet.height = cell * kanbanRows;
  const ctx = sheet.getContext("2d", { alpha: false });
  const white = "#fff5df",
    ink = "#131322",
    red = "#df243c";
  const jp =
    '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP","Noto Sans JP",sans-serif';
  const classic =
    '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
  const rect = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  };
  function rule(x, y, w, h, col, t = 2) {
    ctx.lineWidth = t;
    ctx.strokeStyle = col;
    ctx.strokeRect(x, y, w, h);
  }
  function text(s, x, y, size, color, weight = 700, face = jp, width = 150) {
    ctx.font = weight + " " + size + "px " + face;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y, width);
  }
  function horizontal(s, x, y, w, height, fg, serif = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / (s.length * 40), height / 40);
    text(s, 0, 0, 39, fg, 800, serif ? classic : jp, s.length * 40);
    ctx.restore();
  }
  function vertical(s, x, y, w, h, fg, serif = false) {
    const lines = [...s];
    for (let j = 0; j < lines.length; j++) {
      const letter = lines[j];
      ctx.save();
      ctx.translate(x, y + ((j + 0.5) * h) / lines.length);
      ctx.scale(w / 40, h / (lines.length * 40));
      if ("ー｜".includes(letter)) ctx.rotate(Math.PI * 0.5);
      text(letter, 0, 1.4, 39, fg, 800, serif ? classic : jp, 40);
      ctx.restore();
    }
  }
  function circle(x, y, r, colour, t = 0) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (t) {
      ctx.lineWidth = t;
      ctx.strokeStyle = colour;
      ctx.stroke();
    } else {
      ctx.fillStyle = colour;
      ctx.fill();
    }
  }
  function line(points, t, col) {
    ctx.lineWidth = t;
    ctx.strokeStyle = col;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }
  function emblem(k, c) {
    const col = c;
    ctx.shadowBlur = 10;
    ctx.shadowColor = c;
    if (k === 3) {
      for (let j of [16, 36, 47, 58]) circle(80, 80, j, col, j === 58 ? 6 : 2);
      circle(80, 80, 5, col);
      line(
        [
          [89, 76],
          [117, 35],
          [132, 35],
        ],
        6,
        "#ff6c94",
      );
    } else if (k === 5) {
      rule(23, 51, 114, 75, col, 6);
      rule(34, 37, 35, 13, col, 5);
      circle(84, 89, 29, col, 6);
      circle(84, 89, 18, col, 2);
      rect(37, 65, 13, 7, col);
    } else if (k === 4 || k === 2) {
      line(
        [
          [21, 73],
          [139, 73],
          [109, 115],
          [52, 115],
          [21, 73],
        ],
        6,
        col,
      );
      if (k === 2)
        line(
          [
            [139, 77],
            [152, 77],
            [151, 94],
            [125, 102],
          ],
          4,
          col,
        );
      line(
        [
          [49, 125],
          [111, 125],
        ],
        6,
        col,
      );
      for (let x = 58; x <= 102; x += 22)
        line(
          [
            [x, 59],
            [x + 5, 48],
            [x, 38],
            [x + 4, 27],
          ],
          4,
          "#ffe9a9",
        );
    } else if (k === 1) {
      line(
        [
          [90, 22],
          [38, 88],
          [74, 87],
          [64, 137],
          [124, 66],
          [86, 69],
          [90, 22],
        ],
        7,
        col,
      );
    } else if (k === 7) {
      line(
        [
          [37, 61],
          [66, 61],
          [73, 45],
          [93, 45],
          [105, 61],
          [126, 61],
          [142, 116],
          [125, 121],
          [104, 99],
          [58, 99],
          [36, 121],
          [19, 117],
          [37, 61],
        ],
        6,
        col,
      );
      circle(104, 76, 6, "#ff8b89");
      circle(119, 85, 5, "#f4df77");
      line(
        [
          [41, 81],
          [63, 81],
        ],
        6,
        col,
      );
      line(
        [
          [52, 71],
          [52, 91],
        ],
        6,
        col,
      );
    } else if (k === 6) {
      circle(80, 80, 58, col, 6);
      text("24", 80, 72, 64, white, 900);
      text("時間", 80, 111, 20, col);
    } else {
      circle(80, 80, 58, col, 6);
      text("酒", 80, 81, 79, white, 900, classic);
    }
  }
  const css = (n) => "#" + n.toString(16).padStart(6, "0");
  for (let i = 0; i < 8 * kanbanRows; i++) {
    const k = i % 8,
      r = letters[k],
      b = Math.floor(i / 8),
      swap = (b & 1) !== 0;
    let c = css(accents[k][0]),
      old = [0, 2, 4].includes(k);
    ctx.save();
    ctx.translate((i % 8) * cell + pad, (kanbanRows - 1 - b) * cell + pad);
    ctx.beginPath();
    ctx.rect(-pad, -pad, cell, cell);
    ctx.clip();
    const base = (color) => rect(-pad, -pad, cell, cell, color);
    if (i >= festival.cell) {
      base("#ffffff");
      if (i === festival.cell)
        for (const dx of [-1.6, 0, 1.6])
          vertical(festival.words, 80 + dx, 2, 128, 156, "#000000", true);
    } else if (i >= 64 && i < 80)
      shopGraphics(i, ctx, {
        base,
        rect,
        rule,
        circle,
        line,
        text,
        horizontal,
        vertical,
        white,
        ink,
        css,
      });
    else if (i === counterArt.cabinet) {
      base("#30123d");
      for (let j = 0; j < 2; j++) {
        ctx.save();
        ctx.translate(0, j * 88);
        ctx.scale(1, 0.45);
        rect(-15, -8, 190, 176, j ? "#2d113f" : "#ff5db9");
        const color = j ? "#ff51c9" : "#321643";
        rule(4, 8, 152, 144, color, 3);
        horizontal(j ? "雷パズル" : "流星レース", 80, 62, 132, 78, color);
        horizontal("PLAY", 80, 121, 49, 22, color);
        for (const x of [13, 111]) rect(x, 116, 36, 6, color);
        diffuser(ctx, false, i + j);
        ctx.restore();
      }
    } else if (b < 4 || i >= 80) {
      // Print the materials on both projecting panels and marquees.
      const [bg, fg, trim] = signInks[k][i >= 80 ? 2 : b % 2];
      base(bg);
      if (i >= 80 && k !== 6) {
        rule(3, 8, 154, 144, fg, 1.8);
        horizontal(
          extraNames[k],
          80,
          62,
          Math.min(128, 23 * extraNames[k].length),
          88,
          fg,
          old,
        );
        horizontal(r[4], 80, 119, 63, 26, fg);
        for (const x of [9, 119]) {
          rect(x, 113, 32, 5, trim);
          rect(x, 123, 32, 4, trim);
        }
      } else if (b < 2 || i >= 80) {
        if (k === 6) {
          rect(-10, 4, 180, 13, trim);
          rect(-10, 140, 180, 13, trim);
          rect(-10, 20, 180, 5, swap ? "#ff8241" : "#1866af");
        } else if (k === 1 || k === 3 || k === 7) {
          rule(4, 8, 152, 144, fg, 2);
          for (const x of [10, 121]) rect(x, 120, 29, 5, trim);
        } else {
          rule(4, 9, 152, 142, old ? trim : fg, 1.8);
          if (old) rule(6, 14, 148, 132, trim, 0.8);
        }
        const name = i >= 80 ? extraNames[k] : r[b];
        horizontal(
          name,
          80,
          66,
          Math.min(132, 23 * name.length),
          k === 6 ? 76 : 88,
          fg,
          old,
        );
        horizontal(r[4], 80, 121, k === 6 ? 65 : 60, 25, fg);
      } else {
        if (k === 5 || k === 1 || k === 6) {
          rect(-2, 0, 164, 6, trim);
          rect(-2, 154, 164, 6, trim);
        } else rule(8, 3, 144, 154, fg, 2.2);
        const span = Math.min(134, r[b].length * 46);
        vertical(r[b], 80, 80 - span / 2, 118, span, fg, old);
      }
      diffuser(ctx, b === 2 || b === 3, i);
    } else if (b === 4) {
      base("#111227");
      emblem(k, c);
    } else if (b === 5) {
      base(old ? "#ffeac4" : "#e4f6ed");
      rect(4, 4, 152, 29, old ? red : ink);
      horizontal(r[2], 80, 19, 118, 22, white);
      for (let j = 0; j < 4; j++) {
        const label = r[5][j];
        const y = 49 + j * 29;
        horizontal(label, 53, y, 78, 19, ink, old);
        text(
          (menus[k]?.[j][1] ?? [680, 500, 980, 300][j]) + "円",
          125,
          y,
          14,
          red,
          600,
          jp,
          50,
        );
        rect(10, y + 12, 140, 1, "#a58067");
      }
    } else if (b === 6) {
      base(old ? "#741628" : ink);
      // One glyph per fabric strip keeps ink clear of the slits.
      const kana = [...r[2]];
      const first = kana.length === 2 ? 1 : 0;
      for (const [j, glyph] of kana.entries())
        horizontal(glyph, 20 + 40 * (first + j), 80, 32, 104, white, true);
      rect(0, 142, 160, 2, "#f0ca93");
    } else if (k === 0) {
      base("#fce9c5");
      rule(10, 4, 140, 152, "#812018", 3);
      vertical("営業中", 80, 8, 101, 145, "#210f0e", true);
    } else if (k === 1) {
      base("#9b9d92");
      circle(80, 80, 71, "#312f32");
      for (let j = 0; j < 5; j++) {
        ctx.save();
        ctx.translate(80, 80);
        ctx.rotate(j * Math.PI * 0.4);
        ctx.beginPath();
        ctx.ellipse(18, 30, 18, 31, -0.14, 0, Math.PI * 2);
        ctx.fillStyle = "#757878";
        ctx.fill();
        ctx.restore();
      }
      circle(80, 80, 14, "#211f20");
      for (let i = 15; i < 73; i += 7) circle(80, 80, i, "#999c97", 1.3);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        line(
          [
            [80, 80],
            [80 + 70 * Math.cos(a), 80 + 70 * Math.sin(a)],
          ],
          1,
          "#908d87",
        );
      }
    } else if (k === 2) {
      base(ink);
      rule(4, 4, 152, 152, "#ffb148", 3);
      horizontal("宵町横丁", 80, 68, 132, 89, white, true);
      horizontal("YOIMACHI", 80, 124, 104, 22, "#ff5e83");
    } else if (k === 3) {
      base("#f7d8a8");
      vertical("拉麺", 80, 4, 109, 152, "#321311", true);
    } else if (k === 4) {
      base("#124184");
      circle(81, 93, 109, "#1774ad");
      circle(122, 126, 65, "#1099b6");
      vertical("飲み物", 81, 9, 101, 135, white);
      circle(21, 83, 9, "#d4f7ff", 3);
      circle(137, 53, 14, "#d4f7ff", 3);
      circle(123, 29, 5, "#defbff");
    } else if (k === 5) {
      base("#ffdbb3");
      vertical("焼鳥", 80, 6, 108, 150, ink, true);
    } else if (k === 6) {
      base("#1c293c");
      rule(5, 5, 150, 150, "#3dcede", 3);
      horizontal("入口", 80, 80, 125, 94, "#dffaff");
    } else {
      base("#ffdfae");
      vertical("珈琲", 80, 5, 109, 150, ink, true);
    }
    ctx.restore();
  }
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
