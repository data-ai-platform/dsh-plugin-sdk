import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const sdk = fileURLToPath(new URL("../", import.meta.url));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "sdk-fleet-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const runs = join(root, "runs");
  writeFileSync(runs, "");
  for (const target of [
    "us-stock-analysis",
    "crypto-analysis",
    "global-llm-usage-ranking",
    "video-generator",
    "html-report",
    "data-dashboard",
    "visual-data-report",
    "semantic-layer",
  ]) {
    const name = (target === "semantic-layer" ? "dsh-" : "dsh-ai-") + target,
      dir = join(root, name);
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name, version: "1.0.0", devDependencies: {} }),
    );
    writeFileSync(
      join(dir, "scripts/release-check.mjs"),
      `
  import {createRequire} from 'node:module';const require=createRequire(import.meta.url);const fs=require('node:fs');
  fs.appendFileSync(process.env.RUNS,require('../package.json').name+' '+process.argv[2]+'\\n');
  if(require('../package.json').name.includes('crypto'))process.exitCode=1;
  `,
    );
  }
  return (...args) => ({
    ...spawnSync(process.execPath, [join(sdk, "scripts/fleet.mjs"), ...args], {
      cwd: root,
      env: { ...process.env, DSH_FLEET_ROOT: root, RUNS: runs },
      encoding: "utf8",
    }),
    log: readFileSync(runs, "utf8").trim(),
  });
}
test("verify reports all eight even if one fails", (t) => {
  const { status, log } = fixture(t)("verify", "all");
  assert.equal(status, 1);
  assert.equal(log.split("\n").length, 8);
  assert.ok(log.endsWith("semantic-layer --verify"));
});
test("publisher needs explicit opt-in and preflight stops at first unsafe version", (t) => {
  const run = fixture(t);
  assert.match(run("stage", "all").stderr, /--confirm-stage required/);
  const { status, log } = run("preflight", "all");
  assert.notEqual(status, 0);
  assert.equal(log.split("\n").length, 2);
  assert.ok(log.endsWith("crypto-analysis --publish"));
});
test("reject arbitrary paths and mutable pins before trying a remote operation", (t) => {
  const run = fixture(t);
  assert.notEqual(run("sync", "video-generator", "main").status, 0);
  assert.notEqual(run("local", "../other").status, 0);
});

test("new adapters resolve their own release checks", (t) => {
  const run = fixture(t);
  for (const id of ["data-dashboard", "visual-data-report", "semantic-layer"]) {
    const { status, log } = run("preflight", id);
    assert.equal(status, 0);
    assert.ok(log.endsWith(id + " --publish"));
  }
});
