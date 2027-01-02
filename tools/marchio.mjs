// The two pictures of the mark that must be files: the icon of a phone's home
// screen and the card shown when somebody sends a link to the site.
//   node tools/marchio.mjs <frame from the engine, 1200 x 630 or larger>
import { readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { colours, icon, kit } from "../src/brand/sprue.mjs";
import { withChrome } from "../tests/support/browser-test.mjs";

const photo = process.argv[2];
if (!photo) throw Error("Manca il fotogramma per l’anteprima");
const type = extname(photo) === ".png" ? "png" : "jpeg";
const frame = `data:image/${type};base64,${await readFile(photo, "base64")}`;
const target = fileURLToPath(new URL("../public", import.meta.url));

await withChrome(async (browser) => {
  const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await page.setContent(
    `<style>*{margin:0}svg{display:block;width:180px}</style>${icon({ corner: 0 })}`,
  );
  await writeFile(join(target, "icona.png"), await page.screenshot());
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<style>
    * { margin: 0; box-sizing: border-box; }
    body { height: 630px; display: flex; background: ${colours.ground}; }
    div { width: 590px; display: grid; place-items: center; }
    svg { width: 510px; color: ${colours.plastic}; }
    img { width: 610px; height: 630px; object-fit: cover; }
  </style><div>${kit()}</div><img src="${frame}">`);
  await page.locator("img").evaluate((image) => image.decode());
  const card = await page.screenshot({ type: "jpeg", quality: 88 });
  await writeFile(join(target, "anteprima.jpg"), card);
});
