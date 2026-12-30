import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { impact } from "../scripts/impact.mjs";

test("plan follows reexports and excludes unrelated modules", (t) => {
  const sdk = fileURLToPath(new URL("../", import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), "sdk-impact-"));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  mkdirSync(join(dir, "src"));
  const consumer = join(dir, "src/index.ts");
  writeFileSync(
    consumer,
    'import {createActivity} from "@data-ai-platform/dsh-plugin-sdk/host";',
  );
  assert.equal(impact(sdk, dir, ["src/activity.js"]).review, true);
  assert.equal(impact(sdk, dir, ["src/home.tsx", "README.md"]).review, false);
  assert.equal(impact(sdk, dir, ["scripts/release-check.mjs"]).review, true);
  writeFileSync(consumer, 'import "@data-ai-platform/dsh-plugin-sdk/client";');
  assert.equal(impact(sdk, dir, ["src/home.json"]).review, true);
  writeFileSync(consumer, 'import "@data-ai-platform/dsh-plugin-sdk/unknown";');
  assert.equal(impact(sdk, dir, ["src/home.tsx"]).review, true);
});
