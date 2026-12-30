import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";

// Conservative reachability for our static ESM bundles. Unknown dependencies
// force a review instead of silently excluding a consumer from a rollout.
export function impact(sdk, dir, paths) {
  const result = new Set(),
    seen = new Set();
  const exports = JSON.parse(
    readFileSync(join(sdk, "package.json"), "utf8"),
  ).exports;
  const load = (file) => readFileSync(join(sdk, file), "utf8");
  function visit(file) {
    if (!file) throw Error("Unknown entry");
    file = posix.normalize(file);
    if (seen.has(file)) return;
    seen.add(file);
    if (file.endsWith(".json")) return;
    const src = load(file);
    if (/\b(?:import|require)\s*\(/.test(src)) throw Error("Dynamic entry");
    for (const [, ref] of src.matchAll(
      /(?:from|import)\s*["'](\.\.?\/[^"']+)["']/g,
    ))
      visit(posix.join(posix.dirname(file), ref));
  }
  try {
    const entries = ["index.js", "client.js", "scripts/build.mjs"].filter((f) =>
      existsSync(join(dir, f)),
    );
    if (existsSync(join(dir, "src")))
      entries.push(
        ...readdirSync(join(dir, "src"), { recursive: true }).map((f) =>
          join("src", f),
        ),
      );
    for (const f of entries) {
      if (!/\.m?[jt]sx?$/.test(f)) continue;
      const src = readFileSync(join(dir, f), "utf8");
      for (const [, entry] of src.matchAll(
        /["']@data-ai-platform\/dsh-plugin-sdk\/([^"']+)["']/g,
      )) {
        result.add(entry);
        const target = exports["./" + entry];
        if (target?.types) seen.add(posix.normalize(target.types));
        visit(target?.default ?? target);
      }
    }
    if (!result.size) return { review: true, reason: "no static entry" };
  } catch {
    return { review: true, reason: "unknown module graph" };
  }
  const affected = paths.filter(
    (f) =>
      seen.has(f) ||
      f === "package.json" ||
      f.startsWith(".github/") ||
      f.startsWith("scripts/") ||
      (f.startsWith("src/") && !/\.m?[jt]sx?$|\.json$/.test(f)),
  );
  return { review: affected.length > 0, entries: [...result].sort(), affected };
}
