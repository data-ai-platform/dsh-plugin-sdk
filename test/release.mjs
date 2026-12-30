import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = fileURLToPath(
  new URL("../scripts/release-check.mjs", import.meta.url),
);
const key = "@data-ai-platform/dsh-plugin-sdk";
function sample(t, local = false) {
  const cwd = mkdtempSync(join(tmpdir(), "sdk-pack-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const name = "dsh-ai-fixture",
    version = "1.10.0",
    stem = name + "-" + version;
  const pin = local
    ? "file:../dsh-plugin-sdk"
    : "https://codeload.github.com/data-ai-platform/dsh-plugin-sdk/tar.gz/" +
      "a".repeat(40);
  const pkg = { name, version, devDependencies: { [key]: pin } };
  const write = (f, data) =>
    writeFileSync(
      join(cwd, f),
      typeof data === "string" ? data : JSON.stringify(data),
    );
  for (const dir of ["dist", "lib", "locale"]) mkdirSync(join(cwd, dir));
  write("package.json", pkg);
  write("package-lock.json", {
    packages: {
      "": pkg,
      ["node_modules/" + key]: { resolved: pin, integrity: "sha512-example" },
    },
  });
  write("release-notes.json", [
    {
      version,
      level: "feature",
      text: Object.fromEntries(
        "en zh zh-Hant ja ko es fr de pt ru id vi"
          .split(" ")
          .map((k) => [k, k]),
      ),
    },
  ]);
  write("lib/client.js", "data-ai-platform.dsh.home.v1");
  for (const path of [
    "lib/index.js",
    "locale/zh.json",
    "locale/en.json",
    "cordis.patch.yml",
  ])
    write(path, {});
  const archive = stem + ".tgz";
  execFileSync(
    "npm",
    ["pack", "--ignore-scripts", "--offline", "--pack-destination", "dist"],
    {
      cwd,
      stdio: "pipe",
      env: { ...process.env, npm_config_cache: join(cwd, "cache") },
    },
  );
  execFileSync("zip", ["-q", stem + "-mac.zip", archive], {
    cwd: join(cwd, "dist"),
  });
  write(
    "mock.mjs",
    `
 import {readFileSync} from 'node:fs';
 globalThis.fetch=async url=>{
  if(url.endsWith('.tgz'))return new Response(readFileSync('./dist/${archive}'));
  if(url.endsWith('index.json'))return Response.json({plugins:[{name:'${name}',versions:[{version:'${version}',source:{type:'npm'}}]}]});
  const latest=process.env.FAKE_LATEST;
  return Response.json({'dist-tags':{latest},versions:{[latest]:{dist:{tarball:'https://registry.npmjs.org/sample.tgz'}}}});
 };
 `,
  );
  const run = (flag, latest = "1.9.9") =>
    spawnSync(
      process.execPath,
      ["--import", "./mock.mjs", script, ...(flag ? [flag] : [])],
      { cwd, encoding: "utf8", env: { ...process.env, FAKE_LATEST: latest } },
    );
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  return { run, write, archive };
}
test("release guard compares versions numerically and verifies registry, both assets and indexes", (t) => {
  const { run } = sample(t);
  assert.equal(run("--publish").status, 0);
  assert.match(run("--publish", "1.10.1").stderr, /Must exceed/);
  assert.match(run("--publish", "1.10.0").stderr, /already published/);
  assert.equal(run("--audit", "1.10.0").status, 0);
  assert.match(run("--audit", "1.9.9").stderr, /still staged/);
});
test("reject test SDK, modified checksums and stale bundles", (t) => {
  const { run, write, archive } = sample(t, true);
  assert.match(run("--publish").stderr, /testing only/);
  assert.equal(run("--verify").status, 0);
  write("dist/" + archive + ".sha256", "changed");
  assert.notEqual(run("--verify").status, 0);
  write("lib/index.js", "changed");
  assert.match(run("--verify").stderr, /differs/);
});
