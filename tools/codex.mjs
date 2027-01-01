// One closed job for Codex: node tools/codex.mjs work/codex/<job>
// Sends the house rules of guides/CODEX.md with the job's brief.md, attaches
// the pictures in rif/, writes codex.log there. A fresh session every time,
// 45 minutes at most, never more than three jobs on this Mac.
import { execFileSync, spawn } from "node:child_process";
import {
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  readdirSync,
} from "node:fs";
import { join, resolve } from "node:path";

const env = new URL("../.env", import.meta.url);
if (existsSync(env)) process.loadEnvFile(env);
const job = resolve(process.argv[2] ?? "");
if (!process.argv[2] || !existsSync(join(job, "brief.md"))) {
  console.error("node tools/codex.mjs <folder with brief.md>");
  process.exit(1);
}
// A prompt spans many lines; only its first one carries the command. The
// wrapper and the program it starts share their arguments and count once.
const running = new Set(
  execFileSync("ps", ["-axo", "args="], {
    encoding: "utf8",
    maxBuffer: 64 << 20,
  })
    .split("\n")
    .map((row) => /\bcodex\b.*? exec (.+)/.exec(row)?.[1])
    .filter(Boolean),
);
if (running.size >= 3) {
  console.error("Three Codex jobs are already running. Wait for one to end.");
  process.exit(1);
}
const guide = readFileSync(
  new URL("../guides/CODEX.md", import.meta.url),
  "utf8",
);
const rules = guide.slice(guide.indexOf("\n## House rules\n") + 1);
const prompt = [
  `Python with numpy and Pillow: ${process.env.CODEX_PYTHON || "python3"}`,
  rules,
  readFileSync(join(job, "brief.md"), "utf8"),
].join("\n\n");
const pictures = existsSync(join(job, "rif"))
  ? readdirSync(join(job, "rif"))
      .filter((name) => /\.(jpe?g|png|webp)$/i.test(name))
      .sort()
      .flatMap((name) => ["-i", join(job, "rif", name)])
  : [];
const log = openSync(join(job, "codex.log"), "w");
const codex = spawn(
  "codex",
  [
    "exec",
    "-C",
    job,
    "--skip-git-repo-check",
    "--sandbox",
    "workspace-write",
    prompt,
    ...pictures,
  ],
  { stdio: ["ignore", log, log], timeout: 45 * 60_000 },
);
codex.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
codex.on("close", (code, signal) => {
  closeSync(log);
  const missing = ["set.glb", "REPORT.md"].filter(
    (name) => !existsSync(join(job, name)),
  );
  console.log(
    signal ? `stopped (${signal})` : `ended with ${code}`,
    missing.length ? "· missing " + missing.join(", ") : "",
  );
  process.exitCode = code ?? 1;
});
