// Number the next release and rebuild docs/. The number follows the one that is
// online, so trying again before the push does not use up another. It pushes nothing.
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("..", import.meta.url));
const file = "src/app/release.mjs";
const line = /\{ number: (\d+), stamp: "([\d-]+)" \}/;

export function stampOf(date) {
  const two = (n) => String(n).padStart(2, "0");
  return (
    [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join(
      "",
    ) +
    "-" +
    two(date.getHours()) +
    two(date.getMinutes())
  );
}
export function numbered(source, online, date) {
  if (!line.test(source)) throw Error("Numero di versione illeggibile");
  const next = Number(online.match(line)?.[1] ?? 14) + 1;
  return source.replace(line, `{ number: ${next}, stamp: "${stampOf(date)}" }`);
}

if (import.meta.main) {
  const git = (...args) =>
    execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "ignore"] });
  git("fetch", "origin", "main");
  let online = "";
  try {
    online = git("show", "origin/main:" + file).toString();
  } catch {
    // The first fourteen releases carried no number.
  }
  const path = new URL("../" + file, import.meta.url);
  const text = numbered(await readFile(path, "utf8"), online, new Date());
  await writeFile(path, text);
  console.log("Versione", ...text.match(line).slice(1));
  execFileSync(process.execPath, ["tools/sito.mjs"], { cwd, stdio: "inherit" });
}
