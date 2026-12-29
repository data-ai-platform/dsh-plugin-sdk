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
      if (s.seen === version || !s.saved || note?.level !== "feature") continue;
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
    result.push({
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
