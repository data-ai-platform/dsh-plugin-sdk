import { useLayoutEffect, useRef } from "react";

// The host owns the tab list. Only mark the navigation directly paired with
// our settings panel, leaving other bundles and the selected tab untouched.
export function useTabOrder() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const pane = ref.current?.closest('[role=tabpanel][id$="-settings-panel"]');
    const nav = pane?.closest("[data-compact]")?.previousElementSibling;
    if (!nav?.matches("[data-tabs]")) return;
    const tabs = nav.querySelector("[role=tablist]");
    const settings = tabs?.querySelector(
      '[role=tab][aria-controls$="-settings-panel"]',
    );
    if (!settings || settings.getAttribute("aria-controls") !== pane.id) return;
    nav.setAttribute("data-sdk-navigation", "");
    function key(e) {
      if (e.key !== "Home" && e.key !== "End") return;
      const all = Array.from(tabs.querySelectorAll("[role=tab]"));
      const target =
        e.key === "End" ? settings : all.find((el) => el !== settings);
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        target.focus();
        target.click();
      }
    }
    tabs.addEventListener("keydown", key, true);
    return () => {
      tabs.removeEventListener("keydown", key, true);
      nav.removeAttribute("data-sdk-navigation");
    };
  }, []);
  return ref;
}
export const settingsSkin = `
[data-sdk-navigation] [role=tab][aria-controls$="-settings-panel"]{order:1}
[data-sdk-settings]{--edge:light-dark(#e2e7eb,#3b4149);--muted:light-dark(#5e6875,#b4bec9);--brand:light-dark(#006e60,#78e0c8);--tint:light-dark(#e9f7f2,#173d36);--paper:light-dark(#fff,#21252b);--hover:light-dark(#f6f8fa,#30363e);display:grid;gap:16px;width:100%;max-width:640px;grid-template-columns:minmax(0,1fr);font-size:13px}
[data-sdk-settings] :is(section,[data-update-plugin]){margin:0!important;max-width:none!important;width:100%;box-sizing:border-box;border:1px solid var(--edge)!important;border-radius:15px!important;background:var(--paper)!important;padding:18px 20px!important;box-shadow:0 2px 4px #15253505;gap:12px!important}
[data-sdk-settings] section>div{padding:0!important;gap:10px!important}
[data-sdk-settings] section>div+div{margin-top:13px;align-items:flex-start!important;gap:16px!important}
[data-sdk-settings] section strong,[data-sdk-settings] [data-update-plugin]>strong{font-size:14px;font-weight:610}
[data-sdk-settings] [data-display-language]{order:2;background:transparent!important;color:var(--muted)!important}
[data-sdk-settings] [data-display-language]:hover{background:var(--hover)!important}
[data-sdk-settings] section [role=status]{font-size:12px;display:inline-flex;align-items:center;gap:6px;color:var(--muted);background:var(--hover);border-radius:16px;padding:3px 9px}
[data-sdk-settings] [data-connected=true] [role=status]{color:var(--brand)!important;background:var(--tint)}
[data-sdk-settings] [data-connected=true] [role=status]::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
[data-sdk-settings] section>div+div>div>div{font-size:13px!important;line-height:1.65;opacity:1!important;color:var(--muted)}
[data-sdk-settings] section button,[data-sdk-settings] section a,[data-sdk-settings] [data-action=check]{font-size:13px!important;padding:7px 13px!important;border-radius:9px!important;font-weight:550!important;align-self:center}
[data-sdk-settings] [data-connected=true] button,[data-sdk-settings] [data-action=check]{background:var(--paper)!important;border:1px solid var(--edge)!important;color:inherit!important}
[data-sdk-settings] [data-connected=true] button:hover,[data-sdk-settings] [data-action=check]:hover{background:var(--hover)!important}
[data-sdk-settings] .build{display:inline-block;font-size:12px;font-weight:500;background:var(--hover);color:var(--muted);border-radius:7px;padding:2px 7px;margin-left:4px}
[data-sdk-settings] .choices{display:grid;width:100%;gap:12px;border-block:1px solid var(--edge);padding:14px 0}
[data-sdk-settings] .choices label{cursor:pointer;justify-content:space-between;flex-wrap:nowrap!important;font-size:13px}
[data-sdk-settings] .choices input{order:1;flex:none;appearance:none;cursor:pointer;width:32px;height:19px;margin:0;padding:0;border:none;border-radius:15px;background:#98a2af;display:flex;align-items:center}
[data-sdk-settings] .choices input::after{content:"";height:15px;width:15px;background:white;border-radius:50%;box-shadow:0 1px 3px #15253530;margin-left:2px}
[data-sdk-settings] .choices input:checked{background:#078579}
[data-sdk-settings] .choices input:checked::after{transform:translateX(13px)}
[data-sdk-settings] .choices input:disabled{opacity:.45;cursor:not-allowed}
[data-sdk-settings] .choices label:has(:disabled){cursor:not-allowed;color:var(--muted)}
[data-sdk-settings] [data-update-plugin]>[role=status]{color:var(--muted);font-size:12px;overflow-wrap:anywhere}
[data-sdk-settings] [data-action=history]{margin-left:auto;color:var(--brand)!important;font-weight:500}
[data-sdk-settings] [data-action=history]+[data-action=check]{margin-inline-start:0!important}
@media(prefers-reduced-motion:no-preference){[data-sdk-settings] .choices input::after{transition:transform .14s ease-out}}
`;
