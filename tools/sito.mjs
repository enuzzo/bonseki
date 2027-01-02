// Prepare an in-memory production release. The publish command never walks
// the workspace, a previous dist/ directory, or the private reference tree.
import { build } from "vite";
import {
  readFile,
  lstat,
  writeFile,
  mkdir,
  mkdtemp,
  readdir,
  rename,
  rm,
} from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { icon, kit } from "../src/brand/sprue.mjs";
import { ingresso } from "../src/visit/ingresso.mjs";
import { tratti } from "../src/visit/tratti.mjs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { places } from "../src/places/places.mjs";
import { release as version } from "../src/app/release.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
export const origin = "https://enuzzo.github.io/bonseki/";
export const base = new URL(origin).pathname;
export const staticFiles = [
  "Vita-Ignota-LICENSE.txt",
  "people-LICENSES.txt",
  "anteprima.jpg",
  "icona.png",
  "ultra/LICENSE",
  "ultra/THIRD_PARTY_NOTICES.md",
  ...places.map(({ id }) => "luoghi/" + id + ".jpg"),
];
export const compressed = (name) =>
  /\.(?:html|css|js|txt|md|glb|json)$|\/LICENSE$/.test(name);
export function releaseName(name) {
  return (
    staticFiles.includes(name) ||
    name === "index.html" ||
    name === "licenze.txt" ||
    // Photographs too, or a retired place would block the next build.
    /^luoghi\/[a-z]+(?:\.jpg|-[a-f0-9]{12}\.json)$/.test(name) ||
    /^assets\/[a-zA-Z0-9._-]+-[a-zA-Z0-9_-]{8}\.(?:js|css|mp3|png|webp|woff2|bin)$/.test(
      name,
    )
  );
}
export function size(files) {
  let total = 0,
    gzip = 0;
  for (const [name, data] of files) {
    total += data.length;
    gzip += compressed(name) ? gzipSync(data).length : data.length;
  }
  return { files: files.size, bytes: total, gzip };
}

export async function release() {
  // Bind the menu preview to its bytes. A browser can keep an unchanged
  // JPEG across deployments without showing a stale road or storefront.
  const staticData = new Map();
  const coverURLs = {};
  for (const name of staticFiles) {
    const file = join(root, "public", name);
    if (!(await lstat(file)).isFile())
      throw Error("Risorsa statica irregolare");
    const bytes = await readFile(file);
    staticData.set(name, bytes);
    if (name.endsWith(".jpg")) {
      const rev = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
      coverURLs["./" + name] = "./" + name + "?v=" + rev;
    }
  }
  const output = await build({
    root,
    base,
    mode: "pages",
    define: { "import.meta.env.BONSEKI_COVERS": JSON.stringify(coverURLs) },
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: "error",
    build: {
      write: false,
      sourcemap: false,
      license: { fileName: "licenze.txt" },
    },
  });
  const result = new Map();
  function add(name, source) {
    if (!releaseName(name) || result.has(name) || !source.length)
      throw Error("File inatteso, vuoto o doppio nel pacchetto");
    result.set(name, Buffer.from(source));
  }
  for (const item of output.output) {
    if (
      item.type === "chunk" &&
      Object.keys(item.modules).some((id) =>
        id.startsWith(join(root, "src/legacy/")),
      )
    )
      throw Error("Il pacchetto contiene il vecchio editor");
    add(item.fileName, item.type === "chunk" ? item.code : item.source);
  }
  for (const [name, bytes] of staticData) add(name, bytes);
  // Ask search engines to leave this test site out of their index.
  // This is public hosting. No secrets or personal files belong in it.
  const html = result.get("index.html").toString();
  if (!html.includes('<div id="root"></div>') || !result.has("licenze.txt"))
    throw Error("Build incompleta");
  const [ink, paper] = await Promise.all(
    ["css", "html"].map((ext) =>
      readFile(join(root, "src/visit/ingresso." + ext), "utf8"),
    ),
  );
  const drawings = places.map((place) => {
    const data = JSON.stringify(tratti(place));
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 12);
    const src = "luoghi/" + place.id + "-" + hash + ".json";
    add(src, data);
    const { hour } = place.state;
    return {
      id: place.id,
      name: place.name,
      ...(place.formerly && { formerly: place.formerly }),
      night: hour >= 18.5 || hour < 6,
      src,
    };
  });
  // The entry screen speaks before any stylesheet arrives: its typeface is named
  // in the page itself, at the same address the application will ask for.
  const face = [...result.keys()].filter((name) =>
    /^assets\/sofia-sans-latin-wght-normal-.{8}\.woff2$/.test(name),
  );
  if (face.length !== 1) throw Error("Carattere dell’ingresso mancante");
  const type =
    '@font-face{font-family:"Sofia Sans Variable";font-weight:1 1000;' +
    `font-display:swap;src:url(${base + face[0]}) format("woff2")}`;
  const args = JSON.stringify(drawings).replaceAll("<", "\\u003c");
  const markup =
    "<style>" +
    type +
    ink +
    "</style>" +
    paper.replace("<!-- kit -->", () =>
      kit({
        attributes: 'class="kit" role="img" aria-label="Bonseki"',
        filling: true,
      }),
    ) +
    '<div id="root"></div><script>(' +
    ingresso.toString() +
    ")(" +
    args +
    ")</script>";
  result.set(
    "index.html",
    Buffer.from(
      html
        .replace('<div id="root"></div>', () => markup)
        .replace(
          /<title>.*?<\/title>/,
          "<title>Bonseki</title>" +
            card +
            `\n<link rel="preload" as="font" type="font/woff2" crossorigin href="${base + face[0]}">`,
        )
        .replace(
          'href="data:,"',
          () => 'href="data:image/svg+xml,' + encodeURIComponent(icon()) + '"',
        )
        .replace(
          /<html[^>]*>/,
          '$&\n<meta name="robots" content="noindex,nofollow">' +
            `\n<meta name="release" content="${version.number} ${version.stamp}">`,
        ),
    ),
  );
  return result;
}

// What a link to the site shows when it is sent to somebody.
const said = "Paesaggi in miniatura da esplorare e modellare";
const card = [
  '<link rel="apple-touch-icon" href="./icona.png">',
  '<meta name="theme-color" content="#14222e">',
  `<meta name="description" content="${said}">`,
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="Bonseki">',
  '<meta property="og:title" content="Bonseki">',
  `<meta property="og:description" content="${said}">`,
  `<meta property="og:url" content="${origin}">`,
  `<meta property="og:image" content="${origin}anteprima.jpg">`,
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
]
  .map((tag) => "\n" + tag)
  .join("");

// The site directory is also the publishing boundary for Pages.
export const site = join(root, "docs");
export async function inspectSite(folder = site) {
  const files = new Map();
  if (!(await lstat(folder)).isDirectory()) throw Error("Cartella non valida");
  async function visit(path, prefix) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name);
      const name = prefix + entry.name;
      if (entry.isDirectory() && ["assets", "luoghi", "ultra"].includes(name))
        await visit(file, name + "/");
      else if (entry.isFile() && (name === ".nojekyll" || releaseName(name)))
        files.set(name, await readFile(file));
      else throw Error("File inatteso in docs/ · " + name);
    }
  }
  await visit(folder, "");
  return files;
}

if (import.meta.main) {
  const files = await release();
  let exists = true;
  try {
    await lstat(site);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    exists = false;
  }
  // Reject unexpected data before retiring any files from an older build.
  if (exists) await inspectSite();
  const work = await mkdtemp(join(root, ".pages-"));
  const next = join(work, "next");
  const old = join(work, "old");
  let cleanup = true;
  try {
    for (const [name, data] of files) {
      const target = join(next, name);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, data, { flag: "wx" });
    }
    await writeFile(join(next, ".nojekyll"), "", { flag: "wx" });
    if (exists) await rename(site, old);
    try {
      await rename(next, site);
    } catch (e) {
      if (exists) {
        cleanup = false;
        await rename(old, site);
        cleanup = true;
      }
      throw e;
    }
    console.log("Pacchetto", size(files));
    console.log(site);
  } finally {
    if (cleanup) await rm(work, { recursive: true, force: true });
    else console.error("Copia precedente da recuperare", old);
  }
}
