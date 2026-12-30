// Market 1.89's public v1 reports npm latest even while the Installed
// page offers an earlier release. Only pin a candidate confirmed by both.
const options = {
  credentials: "same-origin",
  mode: "same-origin",
  redirect: "error",
  cache: "no-store",
};
export function waiting(x) {
  return (
    x?.staleTarget === true ||
    x?.failureCode === "PROFILE_RELEASE_BLOCKED" ||
    /latest release is held|当前最新版仍在等待期|release-age wait|eligible update target changed/i.test(
      x?.message ?? x?.error ?? "",
    )
  );
}
export async function desktopOffer(x, newer) {
  const held = { ...x, updateAvailable: false };
  // An older Market may only expose v1. Never invent an eligible version.
  const r = await fetch("/dsh-market/updates", {
    ...options,
    signal: AbortSignal.timeout(10000),
  });
  if (r.status === 404) return x;
  if (!r.ok) throw Error("market status");
  const info = (await r.json()).updates?.[x.name];
  if (
    info?.kind === "npm" &&
    info.current === x.installedVersion &&
    info.heldUpdate?.latest === x.latestVersion
  )
    held.waiting = true;
  if (
    !x.updateAvailable ||
    !info ||
    info.kind !== "npm" ||
    info.current !== x.installedVersion ||
    info.profileBlocked ||
    info.updateAvailable !== true ||
    (info.compatibleVersion ?? info.latest) !== x.latestVersion
  )
    return held;
  if (info.compatibleVersion) return x;
  const v = info.eligibleVersion;
  if (!v) return info.heldUpdate ? held : x;
  if (!newer(v, x.installedVersion) || newer(v, x.latestVersion)) return held;
  if (v === x.latestVersion) return x;
  return { ...x, latestVersion: v, pin: v };
}
export async function installEligible(name, eligibleVersion) {
  const r = await fetch("/dsh-market/update", {
    ...options,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, eligibleVersion }),
    signal: AbortSignal.timeout(120000),
  });
  const result = await r.json();
  if (waiting(result)) return { held: true };
  if (!r.ok || result.ok !== true || result.cancelled || result.stale)
    return { failed: true };
  return {
    live: result.activation?.[name]?.state === "live",
    restartRequired: result.activation?.[name]?.state === "restart",
    refreshRequired: result.needsRefresh === true,
  };
}
