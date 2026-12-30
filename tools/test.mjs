// Run every model test in tests/unit, a few at a time. No browser, no network.
// Name one or more files to run only those: npm test -- fish reef
import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const wanted = process.argv.slice(2);
const files = (await readdir(root + "tests/unit"))
  .filter((name) => name.endsWith(".mjs"))
  .filter((name) => !wanted.length || wanted.some((w) => name.includes(w)))
  .sort();
if (!files.length) throw Error("No test matches " + wanted.join(" "));
const queue = [...files];
const failed = [];
async function worker() {
  for (let name; (name = queue.shift()); ) {
    let output = "";
    const child = spawn(process.execPath, ["tests/unit/" + name], {
      cwd: root,
    });
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    const code = await new Promise((done) => child.on("close", done));
    if (code !== 0) {
      failed.push(name);
      console.error("FAILED " + name + "\n" + output);
    }
  }
}
await Promise.all(
  Array.from({ length: Math.min(6, availableParallelism()) }, worker),
);
console.log(files.length - failed.length + " of " + files.length + " passed");
if (failed.length) process.exitCode = 1;
