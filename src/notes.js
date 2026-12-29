export function release(list, version, lang) {
  if (!Array.isArray(list)) return;
  const n = list.find((n) => n?.version === version);
  if (!n || !["routine", "feature", "important"].includes(n.level)) return;
  const text = n.text?.[lang] ?? n.text?.en;
  if (
    typeof text !== "string" ||
    !text.trim() ||
    text.length > 220 ||
    /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(text)
  )
    return;
  return {
    text,
    level: n.level,
  };
}
export function chooseNotice(phase, level, autoInstall, failures) {
  if (phase === "restart" || phase === "refresh") return "restart";
  if (phase === "updating") return "progress";
  if (phase === "unknown" || phase === "failed")
    return !autoInstall || failures >= 3 ? "error" : "none";
  if (phase === "available" || phase === "manual") {
    if (level === "important") return "important";
    if (autoInstall && phase === "available") return "none";
    return level === "feature" ? "feature" : "normal";
  }
  return "none";
}
