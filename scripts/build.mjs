import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const run = (file, ...args) =>
  execFileSync(process.execPath, [file, ...args], {
    cwd: fileURLToPath(root),
    stdio: "inherit",
  });

run("scripts/generate-details.mjs");
run("scripts/verify-source.mjs");
run("scripts/verify-vine-game.mjs");
run("scripts/verify-round-scheduler.mjs");
run("node_modules/vite/bin/vite.js", "build");

const commit = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: fileURLToPath(root),
  encoding: "utf8",
}).trim();
const dirty = Boolean(
  execFileSync("git", ["status", "--porcelain"], {
    cwd: fileURLToPath(root),
    encoding: "utf8",
  }).trim(),
);
await writeFile(
  new URL("../dist/version.json", import.meta.url),
  JSON.stringify({ commit, dirty }) + "\n",
);
run("scripts/verify-build.mjs");
