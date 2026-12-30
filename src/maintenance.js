import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
const version = (v) =>
  typeof v === "string" && /^\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(v);
const shared = Symbol.for("dsh.analysis.maintenance.v1");
const guards = (globalThis[shared] ??= new Set());
export function guardUpdates(busy) {
  guards.add(busy);
  return () => {
    guards.delete(busy);
  };
}
export function maintenance(
  name,
  root = process.env.DSH_HOME || join(homedir(), ".dsh"),
) {
  const dir = join(root, name),
    path = join(dir, "updates.json");
  let chain = Promise.resolve();
  let notes,
    expires = 0;
  const read = async () => {
    try {
      const saved = JSON.parse(await readFile(path, "utf8"));
      if (!saved || typeof saved !== "object" || Array.isArray(saved))
        return {
          install: false,
        };
      return saved;
    } catch (error) {
      return error.code === "ENOENT"
        ? {}
        : {
            install: false,
          };
    }
  };
  async function save(patch) {
    const prefs = await read();
    for (const key of ["check", "install"])
      if (typeof patch[key] === "boolean") prefs[key] = patch[key];
    if (version(patch.seen)) prefs.seen = patch.seen;
    if (version(patch.later)) {
      prefs.later = patch.later;
      prefs.until = Date.now() + 72 * 3600000;
    }
    if (version(patch.dismiss)) prefs.dismiss = patch.dismiss;
    if (version(patch.retry)) {
      prefs.retry = patch.retry;
      prefs.failures = patch.clear ? 0 : Math.min(4, (prefs.failures || 0) + 1);
      prefs.after = patch.clear
        ? 0
        : Date.now() + [0, 15, 60, 360, 1440][prefs.failures] * 60000;
    }
    if (prefs.check === false) prefs.install = false;
    await mkdir(dir, {
      recursive: true,
      mode: 0o700,
    });
    const tmp = path + "." + randomUUID();
    await writeFile(tmp, JSON.stringify(prefs), {
      mode: 0o600,
    });
    await rename(tmp, path);
  }
  return async (input) => {
    if (input.notes === true) {
      if (!notes || Date.now() >= expires) {
        expires = Date.now() + 3600000;
        notes = fetch(
          "https://raw.githubusercontent.com/data-ai-platform/" +
            name +
            "/main/release-notes.json",
          {
            redirect: "error",
            signal: AbortSignal.timeout(5000),
          },
        )
          .then(async (r) => {
            if (!r.ok) return [];
            const text = await r.text();
            if (text.length > 128000) return [];
            const list = JSON.parse(text);
            return Array.isArray(list) ? list.slice(0, 20) : [];
          })
          .catch(() => []);
      }
      return {
        notes: await notes,
      };
    }
    if (input.patch) {
      const task = chain.then(() => save(input.patch));
      chain = task.catch(() => {});
      await task;
    }
    await chain;
    return {
      prefs: await read(),
      busy: [...guards].some((fn) => fn()),
    };
  };
}

export { createActivity } from "./activity.js";
