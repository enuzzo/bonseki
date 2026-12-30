import { counterArt as art, samples } from "./editions.mjs";

// Draw directly at the resolution of the sign atlas. The canvas is
// created once for the district, separately from the geometry worker.
export function shopGraphics(
  i,
  ctx,
  {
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
  },
) {
  const melon = "#ffab51",
    jade = "#065961",
    straw = "#f5de68";
  function ellipse(x, y, rx, ry, angle, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  function polygon(c, ...ps) {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (const [x, y] of ps) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  function capsule(x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    circle(0, 0, r, white);
    ctx.fillStyle = "#f44942";
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, 0);
    ctx.fill();
    rect(-r, -0.04 * r, 2 * r, 0.08 * r, jade);
    ellipse(-r * 0.36, -r * 0.51, 0.32 * r, 0.12 * r, -0.6, white);
    ctx.restore();
  }
  if (i === art.capsule) {
    base(straw);
    rule(4, 5, 152, 150, jade, 4);
    horizontal("星のカプセル", 80, 65, 136, 82, jade);
    rect(19, 111, 122, 31, jade);
    text("CAPSULE", 80, 128, 26, white, 900);
  } else if (i === art.emblem) {
    base(jade);
    circle(80, 80, 74, straw, 4);
    capsule(80, 82, 52, -0.72);
    circle(29, 47, 5, straw);
    circle(128, 115, 6, melon);
  } else if (i === art.vertical) {
    base(jade);
    rule(3, 3, 154, 154, straw, 3);
    vertical("カプセル", 80, 9, 119, 141, white);
  } else if (i === art.listening) {
    base("#102634");
    rule(3, 4, 154, 150, "#6fd5dc", 3);
    // The entire square tile is mapped onto a long, low lightbox.
    horizontal("試聴室", 80, 58, 60, 90, white, true);
    horizontal("LISTENING ROOM", 80, 127, 54, 29, "#62e3ed");
    for (const x of [10, 118]) {
      rect(x, 64, 32, 4, "#6fd5dc");
      rect(x, 76, 32, 3, "#6fd5dc");
    }
  } else {
    for (let n = 0; n < 4; n++) {
      const index = (i - art.first) * 4 + n;
      ctx.save();
      ctx.translate(80 * (n % 2) + 4.16, 80 * (n >> 1) + 4.16);
      ctx.scale(0.448, 0.448);
      ctx.beginPath();
      ctx.rect(-9.24, -9.24, 178.48, 178.48);
      ctx.clip();
      // Extend the edge colour into the space between neighbouring stamps.
      if (index < art.tea) record(index);
      else if (index < art.price) flavour(index - art.tea);
      else if (index < art.prize) {
        base("#ecdcbf");
        rect(3, 25, 154, 107, white);
        horizontal(
          "¥" + (110 + 10 * (index - art.price)),
          80,
          82,
          130,
          90,
          ink,
        );
      } else if (index < art.coin) {
        base(index === art.prize ? "#304e71" : "#a63947");
        rect(0, 0, 160, 40, white);
        text(index === art.prize ? "星あつめ" : "桜の街", 79, 22, 32, ink, 700);
        for (let j = 0; j < 3; j++)
          capsule(33 + j * 46, 77 + (j % 2) * 18, 21, -0.5 + j * 0.5);
        text("200円", 80, 136, 32, straw, 700);
      } else {
        base("#efe1bc");
        rule(3, 4, 154, 152, ink, 2);
        horizontal(
          index === art.coin ? "投入口" : "1プレイ",
          80,
          45,
          128,
          54,
          ink,
        );
        horizontal(
          index === art.coin ? "100円 →" : "¥100",
          80,
          110,
          130,
          56,
          ink,
        );
      }
      ctx.restore();
    }
  }
  function flavour(k) {
    const [name, c, d, shape] = samples[k],
      bright = k === 3 || k === 10;
    base(css(c));
    const col = css(d);
    rect(0, 5, 160, 3, col);
    rect(0, 149, 160, 4, col);
    if (shape === 0) {
      ellipse(53, 92, 28, 12, 0.73, col);
      ellipse(103, 82, 31, 13, -0.75, col);
      line(
        [
          [64, 100],
          [79, 118],
          [105, 85],
        ],
        4,
        col,
      );
    } else if (shape === 1) {
      circle(78, 93, 30, col);
      circle(78, 93, 28, white, 3);
      for (let n = 0; n < 7; n++)
        line(
          [
            [78, 93],
            [78 + 25 * Math.cos(n * 0.898), 93 + 25 * Math.sin(n * 0.898)],
          ],
          2,
          white,
        );
      ellipse(108, 69, 18, 6, -0.65, "#446c26");
    } else if (shape === 2) {
      for (let n = 0; n < 7; n++)
        circle(24 + n * 18, 69 + ((n * 31) % 49), 2 + ((n * 3) % 8), white, 3);
      for (let n = 0; n < 2; n++) {
        const y = 103 + n * 11;
        line(
          Array.from({ length: 22 }, (_, j) => [
            j * 8,
            y + 7 * Math.sin(j * 0.47),
          ]),
          6,
          col,
        );
      }
    } else {
      for (const [x, y, r] of [
        [53, 85, -0.7],
        [95, 99, 0.63],
      ]) {
        ellipse(x, y, 17, 26, r, col);
        line(
          [
            [x + Math.sin(r) * 23, y - 20],
            [x, y],
            [x - Math.sin(r) * 20, y + 19],
          ],
          5,
          css(c),
        );
      }
    }
    text(name, 80, 37, 35, bright ? ink : white, 900, undefined, 116);
    text("宵町", 80, 136, 15, bright ? ink : white);
  }
  function record(k) {
    const palette = [
      "#173343",
      "#c94b34",
      "#306057",
      "#deb158",
      "#992530",
      "#225a75",
      "#e6cc98",
      "#252138",
      "#e36e38",
      "#6b7663",
      "#872c54",
      "#275879",
    ];
    const a = palette[k % 12],
      c = palette[(k + 5) % 12],
      paper = "#f6ddb3",
      dark = "#151d2a";
    base(k < 12 ? a : c);
    const accent = k < 12 ? c : a;
    ctx.save();
    if (k >= 12) {
      ctx.translate(160, 0);
      ctx.scale(-1, 1);
    }
    switch (k % 12) {
      case 0:
        circle(k < 12 ? 10 : 73, 78, 64, paper);
        circle(72, 76, 45, accent);
        break;
      case 1:
        for (let j = 0; j < 4; j++)
          circle(80, 94 + j * 28, 65, j % 2 ? a : melon);
        break;
      case 2:
        for (let j = 0; j < 12; j++)
          rect(0, 7 + j * 14, 154 - j * 10, 8, accent);
        polygon(straw, [58, 160], [160, 16], [160, 53], [88, 160]);
        break;
      case 3:
        circle(78, 93, 61, paper);
        for (let j = 0; j < 15; j++)
          rect(6 + j * 10, 44 + Math.sin(j * 0.417) * 28, 6, 137, dark);
        break;
      case 4:
        rect(0, 0, 81, 81, accent);
        rect(81, 81, 79, 79, ink);
        rect(42, 43, 76, 76, "#db7343");
        rect(135, 0, 25, 24, paper);
        break;
      case 5:
        circle(84, 74, 45, paper);
        for (let j = 0; j < 12; j++)
          rect(-5, 78 + j * 8, 170, 2.1 + j * 0.31, accent);
        break;
      case 6:
        circle(121, 53, 22, "#ce4535");
        for (let j = 0; j < 4; j++)
          polygon(
            [accent, "#5a7472", "#2b5354", dark][j],
            [0, 42 + j * 31],
            [36, 68 + j * 19],
            [75, 51 + j * 27],
            [139, 70 + j * 22],
            [160, 65 + j * 13],
            [160, 160],
            [0, 160],
          );
        break;
      case 7:
        // A row of windows receding to a single vanishing point.
        polygon(ink, [0, 101], [151, 22], [151, 128]);
        polygon("#3d5672", [0, 101], [160, 125], [160, 160]);
        for (let j = 1; j <= 9; j++) {
          const d = 9 + j * j * 1.6;
          rect(d, 98 - d * 0.32, 1 + d * 0.065, 2 + 0.276 * d, paper);
          rect(d, 102 + d * 0.22, 1 + d * 0.045, 0.091 * d, melon);
        }
        break;
      case 8:
        line(
          [
            [155, 156],
            [86, 69],
            [44, 54],
            [18, -8],
          ],
          6,
          dark,
        );
        for (const [x, y] of [
          [47, 53],
          [17, 17],
          [83, 66],
          [99, 98],
          [127, 125],
        ]) {
          for (let j = 0; j < 5; j++)
            ellipse(
              x + 9 * Math.sin(1.256 * j),
              y + 9 * Math.cos(1.256 * j),
              7,
              8,
              0.27,
              paper,
            );
          circle(x, y, 5, "#dc6546");
        }
        break;
      case 9:
        for (let j = 0; j < 3; j++)
          circle(61 + j * 24, 53 + j * 27, 45, [paper, accent, "#de6844"][j]);
        break;
      case 10:
        for (let j = 0; j < 5; j++)
          circle(80, 157, 86 - j * 16, [paper, dark, melon, accent, a][j]);
        break;
      case 11:
        circle(46, 45, 21, "#ef6f53");
        polygon(
          ink,
          [0, 127],
          [72, 57],
          [92, 57],
          [160, 125],
          [160, 166],
          [0, 166],
        );
        polygon(
          paper,
          [19, 108],
          [72, 57],
          [92, 57],
          [141, 112],
          [85, 78],
          [95, 99],
          [76, 78],
          [63, 97],
          [66, 79],
        );
        break;
    }
    ctx.restore();
    rect(125, 5, 30, 14, white);
    rect(129, 9, 19, 3, dark);
    text(
      ["水面", "灯り", "夜風", "雨音", "鳥の声", "星空"][k % 6],
      9,
      143,
      12,
      k % 3 ? paper : ink,
      600,
      undefined,
      16,
    );
    rule(1, 1, 158, 158, "rgba(255,230,191,.64)", 2);
  }
}
