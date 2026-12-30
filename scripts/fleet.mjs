import { impact } from "./impact.mjs";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const sdk = fileURLToPath(new URL("../", import.meta.url));
const key = "@data-ai-platform/dsh-plugin-sdk";
const [mode = "status", target = "all", sha] = process.argv.slice(2);
import { fleet } from "./fleet-config.mjs";
const inventory = mode === "status" || mode === "plan";
const plugins = Object.keys(fleet).filter(
  (id) => inventory || fleet[id].enabled,
);
assert.ok(
  [
    "plan",
    "status",
    "local",
    "sync",
    "candidate",
    "verify",
    "audit",
    "pr",
    "preflight",
    "stage",
  ].includes(mode),
);
assert.ok(target === "all" || plugins.includes(target));
const root = process.env.DSH_FLEET_ROOT || resolve(sdk, "..");
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const run = (cwd, cmd, ...args) =>
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
const gh = (cwd, ...args) =>
  execFileSync(process.env.GH_BIN || "gh", args, {
    cwd,
    encoding: "utf8",
  }).trim();
if (mode === "stage") {
  assert.equal(sha, "--confirm-stage", "Explicit --confirm-stage required");
  const version = execFileSync("npm", ["--version"], {
    encoding: "utf8",
  }).trim();
  const [major, minor] = version.split(".").map(Number);
  assert.ok(
    major > 11 || (major === 11 && minor >= 15),
    "npm >=11.15.0 required",
  );
}
const ready = [];
const local = mode === "local";
const remote = ["sync", "pr"].includes(mode);
if (remote) {
  assert.match(sha || "", /^[a-f0-9]{40}$/);
  assert.equal(git(sdk, "rev-parse", "HEAD"), sha);
  assert.equal(
    git(sdk, "status", "--porcelain", "--untracked-files=normal"),
    "",
    "Commit SDK changes before remote sync",
  );
  assert.ok(
    git(
      sdk,
      "ls-remote",
      "https://github.com/data-ai-platform/dsh-plugin-sdk.git",
      "refs/heads/main",
      "refs/tags/*",
    )
      .split("\n")
      .some((line) => line.startsWith(sha + "\t")),
    "Publish the SDK commit first",
  );
}
const ref = local
  ? "file:../dsh-plugin-sdk"
  : "https://codeload.github.com/data-ai-platform/dsh-plugin-sdk/tar.gz/" + sha;
if (mode === "pr")
  assert.equal(gh(sdk, "api", "user", "--jq", ".login"), "answerzhong");
for (const slug of target === "all" ? plugins : [target]) {
  const { name, build, entries, enabled } = fleet[slug],
    dir = join(root, name);
  const pkg = json(join(dir, "package.json"));
  assert.equal(pkg.name, name);
  const pin = pkg.devDependencies?.[key];
  console.log(name, pkg.version, build, pin || "unlinked");
  if (!enabled) {
    console.log(
      "Adapter pending",
      entries.map((f) => [f, existsSync(join(dir, f))]),
    );
    continue;
  }
  if (mode === "status") continue;
  if (mode === "plan" || mode === "pr") {
    const previous = pin?.match(/\/([a-f0-9]{40})$/)?.[1] || "HEAD";
    let change = { review: true, reason: "missing SDK history" };
    try {
      const paths = [
        ...git(
          sdk,
          "diff",
          "--name-only",
          "--no-renames",
          previous,
          "--",
        ).split("\n"),
        ...git(sdk, "ls-files", "--others", "--exclude-standard").split("\n"),
      ].filter(Boolean);
      change = impact(sdk, dir, paths);
      if (!pin || pin.startsWith("file:"))
        change = { ...change, review: true, reason: "requires remote SDK pin" };
    } catch {}
    console.log(JSON.stringify(change));
    if (mode === "plan" || !change.review) continue;
  }
  if (mode === "stage" || mode === "preflight") {
    run(dir, "node", "scripts/release-check.mjs", "--publish");
    ready.push({ dir, file: "dist/" + name + "-" + pkg.version + ".tgz" });
    continue;
  }
  if (mode === "candidate") {
    run(dir, "npm", "run", "candidate");
    continue;
  }
  if (["verify", "audit"].includes(mode)) {
    try {
      run(
        dir,
        "node",
        "scripts/release-check.mjs",
        ...(mode === "audit" ? ["--audit"] : ["--verify"]),
      );
    } catch {
      console.error(name, mode, "incomplete");
      process.exitCode = 1;
    }
    continue;
  }
  const branch = "sdk/" + sha?.slice(0, 12);
  const repo = "data-ai-platform/" + name;
  if (mode === "pr") {
    assert.equal(
      git(dir, "status", "--porcelain"),
      "",
      "Use clean plugin clones for PRs",
    );
    assert.equal(git(dir, "branch", "--show-current"), "main");
    assert.match(
      git(dir, "remote", "get-url", "origin"),
      new RegExp(
        "^(https://github.com/|git@github.com:)" + repo + "(\\.git)?$",
      ),
    );
    assert.equal(
      git(dir, "ls-remote", "origin", "refs/heads/main").split("\t")[0],
      git(dir, "rev-parse", "HEAD"),
    );
    const existing = gh(
      dir,
      "pr",
      "list",
      "-R",
      repo,
      "--head",
      branch,
      "--state",
      "open",
      "--json",
      "url",
      "--jq",
      ".[0].url // empty",
    );
    if (existing) {
      console.log(existing);
      continue;
    }
    if (pin === ref) continue;
    git(dir, "switch", "-c", branch);
  }
  if (local) assert.equal(resolve(dir, "../dsh-plugin-sdk"), resolve(sdk));
  const paths = ["package.json", "package-lock.json"];
  const before = paths.map((f) => readFileSync(join(dir, f)));
  try {
    pkg.devDependencies[key] = ref;
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify(pkg, null, 2) + "\n",
    );
    run(dir, "npm", "install", "--ignore-scripts", "--no-audit", "--no-fund");
    const lock = json(join(dir, "package-lock.json")).packages;
    assert.equal(lock[""].devDependencies[key], ref);
    assert.equal(
      json(join(dir, "node_modules", key, "package.json")).version,
      json(join(sdk, "package.json")).version,
    );
    if (remote) {
      assert.equal(lock["node_modules/" + key].resolved, ref);
      assert.match(lock["node_modules/" + key].integrity, /^sha512-/);
    }
  } catch (e) {
    paths.forEach((f, i) => writeFileSync(join(dir, f), before[i]));
    throw e;
  }
  for (const file of [
    "scripts/release-check.mjs",
    ".github/workflows/check.yml",
  ]) {
    if (
      !existsSync(join(dir, file)) ||
      !readFileSync(join(dir, file)).equals(readFileSync(join(sdk, file)))
    ) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      copyFileSync(join(sdk, file), join(dir, file));
      paths.push(file);
    }
  }
  if (mode === "pr") {
    run(dir, "npm", "run", "candidate");
    // Report repositories ship their tracked bundles for direct GitHub installs.
    if (build === "tsdown")
      paths.push(
        ...git(dir, "ls-files", "--", "lib/client.js", "lib/index.js")
          .split("\n")
          .filter(Boolean),
      );
    if (build === "esbuild") paths.push("client.js", "src/update-host.js");
    git(dir, "add", "--", ...paths);
    git(dir, "commit", "-m", "Upgrade SDK to " + sha.slice(0, 12));
    git(dir, "push", "origin", "HEAD:refs/heads/" + branch);
    console.log(
      gh(
        dir,
        "pr",
        "create",
        "-R",
        repo,
        "--head",
        branch,
        "--base",
        "main",
        "--title",
        "Upgrade SDK " + sha.slice(0, 12),
        "--body",
        "SDK " +
          sha +
          ". Candidate tests passed locally. Review release notes and version before publishing.",
      ),
    );
    git(dir, "switch", "main");
  }
}

// Validate the complete selection before the first write to npm.
if (mode === "stage")
  for (const { dir, file } of ready) {
    run(
      dir,
      "npm",
      "stage",
      "publish",
      file,
      "--ignore-scripts",
      "--registry=https://registry.npmjs.org/",
    );
    console.log(file, "submitted for review. Run audit after approval.");
  }
