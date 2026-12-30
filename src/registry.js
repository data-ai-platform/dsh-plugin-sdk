import { release } from "./notes.js";
import { supported } from "./ui-locale.js";

// One compatible coordinator per renderer. Each package still owns its updater.
const key = Symbol.for("data-ai-platform.dsh.home.v1");
export function registry(root = globalThis) {
  if (root[key]) return root[key];
  const members = new Map(),
    listeners = new Set();
  let revision = 0;
  const notify = () => {
    revision++;
    for (const listener of listeners) listener();
  };
  return (root[key] = {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    snapshot: () => revision,
    members,
    add(item) {
      const prior = members.get(item.name);
      prior?.off();
      const registration = { ...item, off: item.market.subscribe(notify) };
      members.set(item.name, registration);
      notify();
      return () => {
        if (members.get(item.name) !== registration) return;
        registration.off();
        members.delete(item.name);
        notify();
      };
    },
  });
}
// Legacy Home renders only the first Map entry. Keep the same hub, Map and
// registration identities, even when a pre-election SDK created the hub.
// Bump this only when the shared renderer changes, never for plugin releases.
const noticeRevision = 2;
function elect(members) {
  const rank = (entry) => entry.noticeRevision ?? 0;
  const ordered = [...members.values()];
  if (!ordered.some((entry, i) => i && rank(entry) > rank(ordered[i - 1])))
    return;
  ordered.sort((a, b) => rank(b) - rank(a));
  members.clear();
  for (const entry of ordered) members.set(entry.name, entry);
}
export function registerNotice(item, hub = registry()) {
  // Subscribe before add: v1 publishes both replacements and removals.
  // Also handles an older bundle replacing the active owner by name.
  const unsubscribe = hub.subscribe(() => elect(hub.members));
  try {
    const leave = hub.add({ ...item, noticeRevision });
    return () => {
      unsubscribe();
      leave();
    };
  } catch (error) {
    unsubscribe();
    throw error;
  }
}
export function locale(code) {
  const tag = String(code || "")
    .replaceAll("_", "-")
    .toLowerCase();
  if (/^zh-(tw|hk|mo|hant)(-|$)/.test(tag)) return "zh-Hant";
  const short = tag.split("-")[0];
  return supported(short) ? short : "en";
}
export function rows(hub, lang, now = Date.now()) {
  const result = [];
  for (const item of hub.members.values()) {
    const s = item.market.get(),
      p = s.phase;
    if (!s.auto || !s.desktop) continue;
    const complete = p === "restart",
      fresh = ["local", "current"].includes(p);
    const version = complete || fresh ? s.version : s.target;
    if (!version) continue;
    const note =
      release(s.notes, version, lang) ?? release(item.history, version, lang);
    if (fresh) {
      if (
        s.seen === version ||
        !s.saved ||
        !["important", "feature"].includes(note?.level)
      )
        continue;
    } else if (complete) {
      if (s.dismiss === version) continue;
    } else {
      if (s.source !== "npm" || s.until > now) continue;
      if (!["available", "updating", "failed", "unknown"].includes(p)) continue;
      if (
        (p === "failed" || p === "unknown") &&
        s.install &&
        (s.failures || 0) < 3
      )
        continue;
    }
    const level = note?.level || "routine";
    // Only bundled examples may enter the composer. Market notes are plain text.
    const local = item.history?.find((n) => n.version === version);
    const example =
      fresh && local?.level === "important"
        ? (local.example?.[lang] ?? local.example?.en)
        : undefined;
    result.push({
      example:
        typeof example === "string" && example.trim() && example.length <= 500
          ? example
          : undefined,
      ...item,
      version,
      note: note?.text,
      level,
      phase: p,
      complete,
      fresh,
      percent: s.percent,
      prompt:
        (p === "available" && level !== "routine") ||
        fresh ||
        (complete && level !== "routine"),
      id: item.name + "@" + version,
    });
  }
  return result.sort(
    (a, b) =>
      Number(b.level === "important") - Number(a.level === "important") ||
      a.name.localeCompare(b.name),
  );
}
export function canPrompt(list, storage, day) {
  try {
    return list.some(
      (r) =>
        r.prompt &&
        !storage.getItem("dsh.sdk.shown." + r.id) &&
        (r.level === "important" ||
          storage.getItem("dsh.analysis.feature.day") !== day),
    );
  } catch {
    return false;
  }
}
export function viewed(list, storage, day) {
  try {
    storage.setItem("dsh.analysis.feature.day", day);
    for (const row of list) storage.setItem("dsh.sdk.shown." + row.id, "1");
  } catch {}
}
export async function installSelected(hub, items) {
  for (const item of items) {
    const current = hub.members.get(item.name);
    if (
      current !== undefined &&
      current.market === item.market &&
      current.market.get().target === item.version &&
      current.market.get().phase === "available"
    ) {
      await current.market.update();
    }
  }
}
