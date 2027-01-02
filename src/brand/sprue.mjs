// The mark of Bonseki: a model kit whose letters and parts still hang from
// their sprue. Everything is drawn here, as vectors, and nothing else draws it:
// the bar, the entry screen, the tab icon and the social picture ask this file.
//
// Each letter is a list of strokes in the order plastic would run through them
// from the lower gate: [path, from, to, cut]. `from` and `to` are fractions of
// the time the letter takes to fill; `cut` is the outline of a stroke with level
// ends, such as the arms of the k. The loading screen follows that order.

export const colours = {
  ground: "#14222e",
  raised: "#182733",
  plastic: "#f0b93a",
  paper: "#f6ecd4",
};

// Widths and heights run between the centres of the strokes.
const W = 36, // stroke
  wide = 60,
  top = 58, // height of the small letters
  base = 150,
  tall = 10, // top of b and k
  bend = 26,
  half = W / 2,
  middle = (top + base) / 2,
  centre = wide / 2;
const space = 40 + W - 25; // between one letter and the next
const round = (n) => Math.round(n * 100) / 100;
const draw = (strings, ...values) =>
  strings.reduce((out, s, i) => out + round(values[i - 1]) + s);

function alphabet() {
  const q = Math.min(bend, (middle - top) / 2);
  const level = W * 1.24;
  const slab = (x1, y1, x2, y2) =>
    draw`M${x1 - level / 2} ${y1}H${x1 + level / 2}L${x2 + level / 2} ${y2}H${x2 - level / 2}Z`;
  // The k: an arm from the stem, and a leg that leaves it a third of the way up.
  const arm = [W * 0.14, middle + 16, wide + half - level / 2, top - half];
  const knee = [
    arm[0] + (arm[2] - arm[0]) * 0.36,
    arm[1] + (arm[3] - arm[1]) * 0.36,
  ];
  const foot = [arm[2] + 3, base + half];
  const dot = top - half - W * 0.36;
  const left = draw`H${bend}Q0 ${base} 0 ${base - bend}`;
  const right = draw`H${wide - bend}Q${wide} ${base} ${wide} ${base - bend}`;
  const shoulder = draw`V${top + bend}Q${wide} ${top} ${wide - bend} ${top}`;
  const from = (d) => draw`M${centre + d} ${base}`;
  return {
    b: {
      runs: [
        [from(1) + left + draw`V${tall}`, 0, 0.8],
        [from(0) + right + shoulder + "H0", 0, 1],
      ],
      wide,
      crest: tall,
      gates: [0, centre],
    },
    o: {
      runs: [
        [
          from(1) +
            left +
            draw`V${top + bend}Q0 ${top} ${bend} ${top}H${centre + 0.5}`,
          0,
          1,
        ],
        [from(0) + right + shoulder + draw`H${centre - 0.5}`, 0, 1],
      ],
      wide,
      crest: top - half,
      gates: [centre, centre],
    },
    n: {
      runs: [
        [draw`M${wide} ${base + half}` + shoulder + draw`H${-half}`, 0, 0.65],
        [draw`M0 ${top}V${base + half}`, 0.6, 1],
      ],
      wide,
      crest: top - half,
      gates: [0, wide],
    },
    s: {
      runs: [
        [
          from(1) + draw`H${q}Q0 ${base} 0 ${base - q}V${base - q - 2}`,
          0,
          0.35,
        ],
        [
          from(0) +
            draw`H${wide - q}Q${wide} ${base} ${wide} ${base - q}T${wide - q} ${middle}` +
            draw`H${q}Q0 ${middle} 0 ${middle - q}T${q} ${top}` +
            draw`H${wide - q}Q${wide} ${top} ${wide} ${top + q}V${top + q + 2}`,
          0,
          1,
        ],
      ],
      wide,
      crest: top - half,
      gates: [centre, centre],
    },
    e: {
      runs: [
        [
          from(1) +
            left +
            draw`V${top + bend}Q0 ${top} ${bend} ${top}H${wide - bend}` +
            draw`Q${wide} ${top} ${wide} ${top + bend}V${middle + half}`,
          0,
          1,
        ],
        [from(0) + draw`H${wide + half - 3}`, 0, 0.3],
        [draw`M0 ${middle}H${wide}`, 0.4, 0.9],
      ],
      wide,
      crest: top - half,
      gates: [centre, centre],
    },
    k: {
      runs: [
        [draw`M0 ${base + half}V${tall}`, 0, 0.7],
        [
          draw`M${arm[0] - W * 0.4} ${arm[1] + half}L${arm[2] + half} ${arm[3] - half}`,
          0.35,
          0.9,
          slab(...arm),
        ],
        [
          draw`M${knee[0] - W * 0.3} ${knee[1] - W * 0.6}L${foot[0] + W * 0.4} ${foot[1] + W * 0.7}`,
          0.5,
          1,
          slab(...knee, ...foot),
        ],
      ],
      wide: wide + 3,
      crest: tall,
      gates: [0, 0],
    },
    i: {
      runs: [
        [draw`M0 ${base + half}V${top - half}`, 0, 0.7],
        [draw`M0 ${dot}V${dot - W * 0.92}`, 0.8, 1],
      ],
      wide: 0,
      crest: dot - W * 0.92,
      dot,
      gates: [0, 0],
    },
  };
}
const letters = alphabet();

// Parts of the places. Each stands on y = 0 in a box 90 wide and grows upward.
const parts = {
  house: [
    96,
    25,
    "M-6-50 45-96 96-50 88-41 82-46V0H8V-46L2-41ZM22-42V-22H42V-42ZM54-42V0H70V-42Z",
  ],
  pine: [
    104,
    45,
    "M45-104 66-76H57L76-50H64L86-20H52V0H38V-20H4L26-50H14L33-76H24Z",
  ],
  bridge: [
    59,
    89,
    "M-10 0V-34Q45-84 100-34V0H84V-8Q45-46 6-8V0ZM4-33V-22Q12-30 20-35V-43Q12-39 4-33ZM30-48V-40Q37-43 41-43.5V-52Q35-51 30-48ZM51-52V-43.5Q55-43 62-40V-48Q56-51 51-52ZM72-43V-35Q80-30 88-22V-33Q80-39 72-43Z",
  ],
  lantern: [
    106,
    45,
    "M45-106 52-92Q66-88 78-76V-70H66V-46H74V-36H56V-12H70V0H20V-12H34V-36H16V-46H24V-70H12V-76Q24-88 38-92ZM36-68V-48H54V-68Z",
  ],
  stone: [
    57,
    45,
    "M2-6Q-6-30 18-48 44-70 68-50 94-34 88-8 84 0 70 0H14Q5 0 2-6Z",
  ],
  boat: [
    72,
    45,
    "M-8-30H98Q92-4 74 0H16Q-2-4-8-30ZM10-36V-62H4V-72H86V-62H80V-36H68V-62H52V-36H40V-62H22V-36Z",
  ],
};

// A gate narrows where it touches the part, as on a real sprue.
function gate(x, from, to, g = 8) {
  const neck =
    to - Math.sign(to - from) * Math.min(9, Math.abs(to - from) * 0.7);
  return draw`M${x - g / 2} ${from}V${neck}L${x - g / 4} ${to}H${x + g / 4}L${x + g / 2} ${neck}V${from}Z`;
}

// Where everything stands. The plain word and the kit share the same letters.
function lay() {
  let x = 0;
  return [..."bonseki"].map((name) => {
    const letter = { ...letters[name], name, x };
    x += letter.wide + space;
    return letter;
  });
}
const row = lay();
const end = row.at(-1).x + half;
const dotTop = row.at(-1).crest;

const solid = ({ runs, x }) =>
  `<g transform="translate(${x})">` +
  runs
    .map(([d, , , cut]) =>
      cut
        ? `<path d="${cut}" fill="currentColor" stroke="none"/>`
        : `<path d="${d}"/>`,
    )
    .join("") +
  "</g>";
const strokes = `fill="none" stroke="currentColor" stroke-width="${W}" stroke-linejoin="round"`;

/** The word alone, for small places. It takes the colour of the text around it. */
export const word = (attributes = "") =>
  `<svg ${attributes} viewBox="${[-half, dotTop, end + half, base + half - dotTop].map(round).join(" ")}"><g ${strokes}>${row.map(solid).join("")}</g></svg>`;

/** The b on its sprue: tab icon, touch icon, and the sign before the word. */
export function icon({
  attributes = "",
  ground = colours.plastic,
  ink = colours.ground,
  corner = 14,
} = {}) {
  const b = { ...letters.b, x: 0 };
  return (
    `<svg ${attributes} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="${corner}" fill="${ground}"/>` +
    `<g color="${ink}"><rect x="9" y="9" width="46" height="46" rx="6" fill="none" stroke="currentColor" stroke-width="5"/>` +
    `<path fill="currentColor" d="${gate(25.2, 9, 17.5, 5.5)}${gate(31.7, 55, 46.5, 5.5)}"/>` +
    `<g transform="translate(25.2 14.6) scale(.214)" ${strokes}>${solid(b)}</g></g></svg>`
  );
}

// Numbers are strokes as well, so the mark never waits for a typeface.
const digits = {
  0: "M0 3Q0 0 3 0H5Q8 0 8 3V11Q8 14 5 14H3Q0 14 0 11Z",
  1: "M1 2.500 4.500 0V14",
  2: "M0 3.500V3Q0 0 3 0H5Q8 0 8 3V4.500Q8 6 7 7L0 14H8.500",
  3: "M0 0H8L4 5.500H5Q8 5.500 8 8.500V11Q8 14 5 14H3Q0 14 0 11",
  4: "M4.500 0 0 10H8.500M6.500 6V14",
  5: "M8 0H1V6H5Q8 6 8 9V11Q8 14 5 14H3Q0 14 0 11",
  6: "M7 0Q0 3 0 9V11Q0 14 3 14H5Q8 14 8 11V9Q8 6 5 6H3Q0 6 0 9",
  7: "M0 0H8L3 14",
  8: "M3 6.500Q.5 6.500 .5 4V3Q.5 0 3 0H5Q7.500 0 7.500 3V4Q7.500 6.500 5 6.500ZM3 6.500H5Q8 6.500 8 9.500V11Q8 14 5 14H3Q0 14 0 11V9.500Q0 6.500 3 6.500Z",
  9: "M1 14Q8 11 8 5V3Q8 0 5 0H3Q0 0 0 3V5Q0 8 3 8H5Q8 8 8 5",
};
const number = (n, x, y) =>
  [...String(n)]
    .map(
      (c, i, all) =>
        `<path transform="translate(${round(x - 4 - (all.length - 1) * 6.5 + i * 13)} ${y})" d="${digits[c]}"/>`,
    )
    .join("");

/** The whole kit. With `filling`, every piece is drawn twice: pale and still,
 * then full, held back by the custom property --bk-full, from 0 to 1. */
export function kit({ attributes = "", filling = false, id = "bk" } = {}) {
  const bar = 12,
    L = -half - 40,
    R = end + 40,
    sky = dotTop - 34,
    shelf = base + half + 30,
    ground = shelf + 168,
    mid = (L + R) / 2,
    reach = (R - L) / 2;
  // When a piece starts and how long it takes, as fractions of the loading.
  const held = (from, to) =>
    filling
      ? ` style="--q:clamp(0,(var(--bk-full) - ${round(from)})/${round(to - from)},1)"`
      : "";
  const flow = (d, from, to, more = "") =>
    `<path class="bk-run" pathLength="1" d="${d}"${more}${held(from, to)}/>`;
  const frame = [
    [L, 20],
    [R, -20],
  ]
    .map(([x, r]) =>
      flow(
        draw`M${mid} ${ground}H${x + r}Q${x} ${ground} ${x} ${ground - 20}V${sky + 20}Q${x} ${sky} ${x + r} ${sky}H${mid}`,
        0,
        0.72,
        ` stroke-width="${bar}"`,
      ),
    )
    .join("");
  const beam = [L, R]
    .map((x) =>
      flow(draw`M${x} ${shelf}H${mid}`, 0.3, 0.56, ' stroke-width="8"'),
    )
    .join("");
  const gates = (d, from, to, up) =>
    `<path class="bk-gate${up ? " bk-up" : ""}" d="${d}"${held(from, to)}/>`;
  let body = "",
    tags = "";
  const names = Object.keys(parts),
    step = (R - L - 40) / names.length;
  names.forEach((name, i) => {
    const [height, leg, d] = parts[name];
    const x = L + 20 + step * (i + 0.5),
      y = shelf + 138,
      size = 1.02,
      wait = (Math.abs(x - mid) / reach) * 0.16;
    const stand = x + (leg - 45) * size;
    body +=
      gates(gate(stand, ground, y - 1), 0.02 + wait, 0.06 + wait, true) +
      `<path class="bk-part" fill-rule="evenodd" transform="translate(${round(x - 45 * size)} ${y}) scale(${size})" d="${d}"${held(0.06 + wait, 0.4 + wait)}/>` +
      gates(gate(x, shelf, y - height * size + 2), 0.4 + wait, 0.46 + wait);
    tags += number(
      8 + i,
      x + (name === "bridge" ? 0 : name === "house" ? 12 : 32),
      ground - 27,
    );
  });
  row.forEach((letter, i) => {
    const { x, runs, crest, dot } = letter,
      [up, down] = letter.gates.map((g) => g + x);
    const start = 0.44 + (1 - Math.abs(down - mid) / reach) * 0.16,
      last = 0.36;
    body += gates(
      gate(down, shelf, base + half - 1),
      start - 0.04,
      start,
      true,
    );
    body +=
      `<g transform="translate(${x})" ${strokes}>` +
      runs
        .map(([d, from, to, cut], n) => {
          const at = [start + from * last, start + to * last];
          if (!cut) return flow(d, ...at);
          const name = id + i + n;
          return (
            `<clipPath id="${name}"><path d="${cut}"/></clipPath>` +
            `<g clip-path="url(#${name})">${flow(d, ...at, ` stroke-width="${W * 2}"`)}</g>`
          );
        })
        .join("") +
      "</g>";
    if (dot)
      body += gates(
        draw`M${x - 2.5} ${dot - 1}H${x + 2.5}V${top - half + 1}H${x - 2.5}Z`,
        start + last * 0.7,
        start + last * 0.8,
      );
    body += gates(gate(up, sky, crest + 1), 0.96, 1);
    tags += number(i + 1, down + (dot ? -17 : 17), shelf - 26);
  });
  const all =
    `<g fill="none" stroke="currentColor">${frame}${beam}</g><g fill="currentColor">${body}</g>` +
    `<g class="bk-tags" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round">${tags}</g>`;
  const box = [
    L - bar / 2 - 2,
    sky - bar / 2 - 2,
    R - L + bar + 4,
    ground - sky + bar + 4,
  ];
  // The pale copy has no clip of its own to share: same ids, same shapes.
  const pale = filling
    ? `<g class="bk-pale">${all
        .replaceAll(/ style="[^"]*"/g, "")
        .replaceAll(/<clipPath.*?<\/clipPath>/g, "")
        .replaceAll(/ class="bk-(?:run|part|gate)[^"]*"/g, "")}</g>`
    : "";
  return `<svg ${attributes} viewBox="${box.map(round).join(" ")}">${pale}${all}</svg>`;
}
