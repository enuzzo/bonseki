import { CanvasTexture } from "three";

// One leaf, one fan of needles or one flower per cell. The final cell is bark.
export function shoots() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 4 * size;
  const c = canvas.getContext("2d");
  let seed = 6376;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { cos, sin, PI, floor } = Math;
  const tone = (v, r = 1, b = 1) =>
    "rgb(" + floor(v * r) + "," + floor(v) + "," + floor(v * b) + ")";
  const line = (x, y, u, v, w, color) => {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  // Each image has exactly one organ. No broad silhouette of a leafy
  // branch is painted here. Side views come from geometry in sprout.mjs.
  function blossom(k) {
    c.save();
    c.translate(128, 128);
    c.scale(0.81, 0.81);
    for (let i = 0; i < 5; i++) {
      c.rotate((PI * 2) / 5);
      const grad = c.createLinearGradient(0, 0, 0, -108);
      grad.addColorStop(0, "#a54b51");
      grad.addColorStop(
        0.21,
        k === 3 ? "#c95557" : k === 2 ? "#e78f85" : "#ffbcab",
      );
      grad.addColorStop(
        0.65,
        k === 3 ? "#e98b8e" : k === 2 ? "#fbe1e6" : "#fff7f4",
      );
      grad.addColorStop(1, k === 3 ? "#ffc3bb" : "#fffdfa");
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(-2, 1);
      const length = 107 + random() * 11;
      c.bezierCurveTo(-14, -18, -46, -46, -46, -79);
      c.bezierCurveTo(-46, -118, -13, -length - 6, 1, -length + 7);
      c.bezierCurveTo(22, -length - 15, 52, -length + 3, 47, -70);
      c.bezierCurveTo(44, -48, 23, -14, 2, 1);
      c.fill();
      for (let j = 0; j < 14; j++) {
        const a = random() - 0.5;
        line(
          a * 13,
          -11,
          75 * a,
          -length * (0.38 + 0.48 * random()),
          0.5 + random(),
          "rgba(196,88,103,.18)",
        );
      }
    }
    for (let i = 0; i < 23; i++) {
      const a = 2.4 * i,
        r = 13 + random() * 28;
      line(0, 0, cos(a) * r, sin(a) * r, 1.8, "#ffdfb6");
      c.beginPath();
      c.arc(cos(a) * r, sin(a) * r, 2.4, 0, PI * 2);
      c.fillStyle = "#bb712a";
      c.fill();
    }
    c.restore();
  }
  function petal() {
    c.save();
    c.translate(128, 0);
    c.beginPath();
    c.moveTo(-2, 248);
    c.bezierCurveTo(-31, 193, -109, 143, -111, 85);
    c.bezierCurveTo(-114, 12, -36, -8, 0, 34);
    c.bezierCurveTo(45, -15, 105, 19, 109, 66);
    c.bezierCurveTo(116, 142, 40, 208, 2, 248);
    c.closePath();
    const body = c.createLinearGradient(0, 242, 0, 14);
    body.addColorStop(0, "#823634");
    body.addColorStop(0.21, "#dc847d");
    body.addColorStop(0.44, "#efc8c0");
    body.addColorStop(0.76, "#fff4f3");
    body.addColorStop(1, "#fff9f5");
    c.fillStyle = body;
    c.fill();
    c.clip();
    for (let i = 0; i < 32; i++) {
      const a = i / 31 - 0.5;
      const x = a * 207;
      const y = 19 + 4 * random() + 81 * random() * random();
      c.beginPath();
      c.moveTo(5 * a, 244);
      c.bezierCurveTo(a * 95, 151, x * 0.94, 136, x, y);
      c.lineWidth = 0.85 + random() * 1.95;
      c.strokeStyle = i % 2 ? "rgba(255,255,255,.32)" : "rgba(186,78,73,.17)";
      c.stroke();
    }
    c.restore();
  }
  function leaf(maple, k) {
    const l = maple ? 7 : 1;
    c.save();
    c.translate(128, 231);
    c.strokeStyle = tone(154);
    line(0, 14, 0, -36, 5, tone(156));
    for (let p = 0; p < l; p++) {
      c.save();
      const f = maple ? (p - 3) / 3 : 0;
      c.translate(0, maple ? -69 : 0);
      c.rotate(f * 1.93 + (random() - 0.5) * 0.09);
      const d = maple ? 139 - 68 * f * f : 218,
        w = (maple ? 28 : 79) * (1 - 0.18 * Math.abs(f));
      const gradient = c.createLinearGradient(-w, 0, w, 0);
      gradient.addColorStop(0, tone(168 + random() * 47));
      gradient.addColorStop(0.49, tone(217 + 12 * k));
      gradient.addColorStop(0.51, tone(242));
      gradient.addColorStop(1, tone(198));
      c.fillStyle = gradient;
      c.beginPath();
      c.moveTo(0, 0);
      for (const sign of [-1, 1])
        for (let j = 0; j <= 60; j++) {
          const f = sign === 1 ? 1 - j / 60 : j / 60;
          const x =
            sign *
            w *
            Math.pow(Math.max(0, sin(f * PI)), maple ? 0.92 : 0.76) *
            (1 - 0.39 * (f - 0.5)) *
            (j % 2 ? 0.91 : 1);
          c.lineTo(x, -d * f);
        }
      c.fill();
      line(0, 0, 0, -d * 0.94, 2.7, tone(246));
      for (let j = 1; j < 10; j++)
        for (const sign of [-1, 1]) {
          const v = j / 10;
          line(
            0,
            -v * d,
            sign * w * 0.77 * sin(PI * (v + 0.07)),
            -(v + 0.092) * d,
            1.4,
            tone(226),
          );
        }
      c.restore();
    }
    c.restore();
  }
  function needles() {
    line(128, 246, 128, 20, 7, tone(127));
    for (let i = 0; i < 33; i++)
      for (const k of [-1, 1]) {
        const f = i / 33;
        line(
          128,
          244 - 181 * f,
          128 + k * (63 + random() * 36) * (1 - f * f),
          190 - 178 * f,
          6 + random() * 4,
          tone(125 + random() * 93 + f * 33),
        );
      }
  }
  for (let i = 0; i < 16; i++) {
    c.save();
    c.translate((i % 4) * size, Math.floor(i / 4) * size);
    c.beginPath();
    c.rect(4, 4, 248, 248);
    c.clip();
    if (i === 15) {
      // One cell for the trees. The right half carries cherry lenticels.
      seed = 4282770989;
      c.fillStyle = tone(192);
      c.fillRect(0, 0, size, size);
      for (let j = 0; j < 800; j++) {
        const x = random() * 256,
          y = random() * 280;
        line(
          x,
          y,
          x + (random() - 0.5) * 6,
          y - 9 - random() * 65,
          1.1 + 2.6 * random(),
          tone(115 + 139 * random()),
        );
      }
      c.fillStyle = tone(157, 0.93, 1.035);
      c.fillRect(128, 0, 128, 256);
      for (let j = 0; j < 485; j++) {
        const x = 126 + random() * 132,
          y = random() * 279;
        const grain = 42 + random() * 148;
        line(
          x,
          y,
          x + 8 * (random() - 0.5),
          y - 6 - 28 * random(),
          0.34 + 1.1 * random(),
          tone(grain, 0.98, 0.92),
        );
      }
      for (let j = 0; j < 925; j++) {
        const x = 128 + random() * 128,
          y = random() * 256,
          h = random();
        const len = 0.8 + random() ** 3 * 13;
        line(
          x,
          y,
          x + len,
          y + (random() - 0.5) * 0.81,
          0.38 + random() * 0.86,
          tone(38 + 100 * h, 0.86, 0.97),
        );
        if (h > 0.64)
          line(
            x,
            y + 1.15,
            x + len,
            y + 1.04,
            0.36 + random() * 0.63,
            tone(205 + 50 * h, 1.15, 0.81),
          );
      }
      // Scattered pale lichen around fractures, grouped on the older bark.
      for (let l = 0; l < 24; l++) {
        const x = 138 + random() * 106,
          y = random() ** 1.8 * 192;
        for (let q = 0; q < 22; q++) {
          const a = random() * 6.28,
            d = random() ** 0.7 * 9;
          c.fillStyle = tone(116 + random() * 125, 0.66, 0.85);
          c.beginPath();
          c.arc(
            x + cos(a) * d,
            y + sin(a) * d * 0.76,
            0.49 + random() * 1.45,
            0,
            PI * 2,
          );
          c.fill();
        }
      }
    } else if (i === 14) {
      const amber = c.createLinearGradient(0, 22, 0, 223);
      amber.addColorStop(0, "#e89928");
      amber.addColorStop(0.19, "#e0701c");
      amber.addColorStop(0.22, "#fff4bd");
      amber.addColorStop(0.72, "#ebbd76");
      amber.addColorStop(1, "#b5502a");
      c.fillStyle = amber;
      c.fillRect(0, 0, size, size);
    } else if (i === 13) petal();
    else if (i < 3) needles();
    else if (i < 9) leaf(i >= 6, i % 3);
    else if (i < 13) blossom(i - 9);
    c.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.anisotropy = 2;
  return texture;
}
