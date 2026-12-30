import { settingsSkin, useTabOrder } from "./settings.js";
import { visit } from "./queue.js";
import { chooseNotice, release } from "./notes.js";
import { registerNotice, locale } from "./registry.js";
import { Home } from "./home.tsx";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createUpdater } from "./updates.js";
import messages from "./update-labels.json";

export function createPluginUpdates({
  name,
  version,
  history,
  useDisplay = (meta, _key, supplied) =>
    supplied ?? { lang: locale(meta.uiLang) },
  transport = undefined,
  label,
  icon,
}) {
  const market = createUpdater(
    name,
    version,
    transport ??
      (async (data) => {
        const r = await fetch("/api/" + name + "/cloud", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "maintenance", ...data }),
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) throw Error("settings");
        return r.json();
      }),
  );
  const item = { name, version, history, market, label, icon };
  function startUpdates() {
    const stop = market.start(),
      leave = registerNotice(item);
    return () => {
      leave();
      stop();
    };
  }
  function registerHome(ctx) {
    const slot = "conversation.hero.options";
    ctx.slots.inject(slot, () =>
      ctx.slots.register({ name: slot, id: name + "/updates" }, (props) => {
        return (
          <Home
            item={item}
            service={ctx.locale}
            input={props.inputActions}
            useInput={props.useInput}
            navigation={ctx.get?.("pluginNavigation")}
          />
        );
      }),
    );
  }
  function usePluginView(working = false) {
    useEffect(() => {
      const leave = visit(working);
      void market.enter();
      return leave;
    }, [working]);
  }
  function claim() {
    const key = "dsh.analysis.feature.day",
      day = new Date().toLocaleDateString("sv-SE");
    try {
      if (localStorage.getItem(key) === day) return false;
      localStorage.setItem(key, day);
      return true;
    } catch {
      return false;
    }
  }

  const line = {
    display: "flex",
    gap: "6px 12px",
    alignItems: "center",
    flexWrap: "wrap",
    fontSize: 13,
    lineHeight: 1.6,
  } as const;
  const button = {
    border: 0,
    padding: "3px 0",
    background: "transparent",
    font: "inherit",
    cursor: "pointer",
    color: "inherit",
  } as const;
  function tone(important: boolean) {
    const hue = important ? "#d78a19" : "#0b9a90";
    return {
      ...line,
      gap: "6px 10px",
      marginTop: 14,
      padding: "11px 14px",
      background: hue + "0e",
      border: "1px solid " + hue + "30",
      borderRadius: 12,
    };
  }
  const pill = {
    ...button,
    fontWeight: 600,
    padding: "5px 12px",
    borderRadius: 20,
    background: "light-dark(#006b63,#83e5d4)",
    color: "light-dark(white,#07352f)",
  };
  function Mark({ kind }) {
    return (
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke={
          kind === "important" || kind === "error"
            ? "light-dark(#955514,#ffca80)"
            : "light-dark(#007970,#6de3cd)"
        }
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        {kind === "feature" ? (
          <path d="M10 3 Q11 11 19 12 Q11 13 10 21 Q9 13 1 12 Q9 11 10 3 M19 2v6m-3-3h6" />
        ) : (
          <>
            <circle cx="12" cy="12" r="9.5" />
            <path
              d={
                kind === "restart"
                  ? "m7 12 3 3 7-7"
                  : kind === "important" || kind === "error"
                    ? "M12 7v6m0 3v.2"
                    : kind === "progress"
                      ? "M12 6v6l4 2"
                      : "M12 17V7m-4 4 4-4 4 4"
              }
            />
          </>
        )}
      </svg>
    );
  }
  function Version({ t, settings = false }) {
    const s = useSyncExternalStore(market.subscribe, market.get, market.get);
    const [confirm, setConfirm] = useState(false);
    const [now, tick] = useState(() => Date.now());
    const l = messages[t.lang] || messages.en;
    const p = s.phase;
    const [expanded, expand] = useState(false);
    const [intro, introduce] = useState(false);
    const note =
      release(s.notes, s.target || "", t.lang) ??
      release(history, s.target || "", t.lang);
    const current = release(history, version, t.lang);
    const kind = chooseNotice(
      p,
      note?.level,
      s.install === true && s.desktop === true,
      s.failures || 0,
    );
    useEffect(() => {
      void market.enter();
      const timer = setInterval(() => tick(Date.now()), 60000);
      return () => clearInterval(timer);
    }, []);
    useEffect(() => {
      if (
        settings ||
        !s.saved ||
        s.seen === version ||
        !s.auto ||
        current?.level !== "feature" ||
        !["current", "local"].includes(p)
      )
        return;
      const id = setTimeout(() => {
        if (document.hidden || !claim()) return;
        introduce(true);
        void market.introduced();
      }, 1200);
      return () => clearTimeout(id);
    }, [settings, s.saved, s.seen, s.auto, p, current?.level]);
    if (
      !settings &&
      kind === "none" &&
      intro &&
      ["current", "local"].includes(p)
    )
      return (
        <div style={tone(false)} data-feature={version}>
          <Mark kind="feature" />
          <strong style={{ color: "light-dark(#006f66,#6de3cd)" }}>
            {l.feature}
          </strong>
          <span style={{ flex: "1 1 240px" }}>
            {p === "local" ? l.localIntro : current?.text}
          </span>
          <button style={button} type="button" onClick={() => introduce(false)}>
            {l.ok}
          </button>
        </div>
      );
    if (
      !settings &&
      (kind === "none" ||
        (kind === "restart" && s.dismiss === s.version) ||
        ((p === "available" || p === "manual") && (!s.auto || s.until > now)))
    )
      return null;
    const status = {
      idle: "",
      local: l.local,
      manual: l.available,
      current: l.current,
      held: s.waiting ? l.waiting : l.held,
      checking: l.checking,
      available:
        note?.level === "important"
          ? l.important
          : note?.level === "feature"
            ? l.feature
            : l.available,
      missing: l.missing,
      updating: l.updating + (s.percent == null ? "" : " " + s.percent + "%"),
      failed: l.failed,
      unknown: l.unknown,
      refresh: l.refresh,
      restart: l.restart,
    }[p];
    return (
      <div
        data-notice={kind}
        data-update-plugin={name}
        data-build={version}
        data-update-phase={p}
        style={
          !settings
            ? tone(kind === "important" || kind === "error")
            : {
                ...line,
                marginTop: 10,
                padding: settings ? "12px 16px" : "6px 0",
                border: settings ? "1px solid #8e99ac42" : undefined,
                maxWidth: settings ? 560 : undefined,
                borderTop: "1px solid #8e99ac42",
                borderRadius: settings ? 14 : 0,
              }
        }
      >
        {settings && (
          <>
            <strong>
              {l.version} <span className="build">v{s.version}</span>
            </strong>
            <div className="choices">
              <label style={{ ...line, gap: 6 }}>
                <input
                  type="checkbox"
                  checked={s.auto}
                  onChange={(e) => market.toggle(e.target.checked)}
                  style={{ accentColor: "#078579" }}
                />
                {l.auto}
              </label>
              <label style={{ ...line, gap: 6 }}>
                <input
                  type="checkbox"
                  data-action="auto-install"
                  style={{ accentColor: "#078579" }}
                  disabled={
                    !s.saved ||
                    s.source !== "npm" ||
                    !s.desktop ||
                    p === "updating"
                  }
                  checked={!!s.install}
                  onChange={(e) => market.optIn(e.target.checked)}
                />
                {l.install}
              </label>
              {(s.saved === false || s.source !== "linked") && (
                <small style={{ opacity: 0.72, flexBasis: "100%" }}>
                  {s.saved === false ? l.error : l.idleHint}
                </small>
              )}
            </div>
          </>
        )}
        {!settings && <Mark kind={kind} />}
        <span
          role="status"
          style={{
            opacity: 0.95,
            fontWeight: settings ? 500 : 600,
            flex: settings ? undefined : "1 1 155px",
            color:
              kind === "important" ? "light-dark(#955514,#ffca80)" : undefined,
          }}
        >
          {s.blocked ? l.busy : status}
          {!settings && p === "restart" ? " · v" + s.version : ""}
          {s.target &&
          s.target !== s.version &&
          ["available", "held", "manual"].includes(p)
            ? (settings ? " · v" : " v") + s.target
            : ""}
        </span>
        {!settings && kind === "restart" && (
          <button type="button" style={pill} onClick={() => market.dismiss()}>
            {l.ok}
          </button>
        )}
        {note && ["important", "feature"].includes(kind) && (
          <span
            data-level={kind}
            style={{
              flexBasis: "100%",
              order: settings ? 0 : 1,
              paddingInlineStart: settings ? 0 : 29,
              opacity: 0.78,
              overflowWrap: "anywhere",
            }}
          >
            {note.text}
          </span>
        )}
        {p === "manual" && <span>{l.local}</span>}
        {(p === "available" || p === "manual") && (
          <>
            {p === "available" && (
              <button
                type="button"
                data-action="update"
                style={
                  !settings
                    ? pill
                    : {
                        ...button,
                        color: "light-dark(#006f66,#6de3cd)",
                        fontWeight: 600,
                      }
                }
                onClick={market.update}
              >
                {l.update}
              </button>
            )}
            {!settings && (
              <button
                type="button"
                data-action="later"
                style={{ ...button, opacity: 0.8, padding: "5px 3px" }}
                onClick={market.later}
              >
                {l.later}
              </button>
            )}
          </>
        )}
        {p === "refresh" &&
          (confirm ? (
            <>
              <span>{l.save}</span>
              <button
                type="button"
                data-action="reload"
                style={button}
                onClick={() => window.location.reload()}
              >
                {l.reload}
              </button>
              <button
                type="button"
                style={button}
                aria-label={l.cancel}
                onClick={() => setConfirm(false)}
              >
                ×
              </button>
            </>
          ) : (
            <button
              type="button"
              data-action="refresh"
              style={button}
              onClick={() => setConfirm(true)}
            >
              {l.reload}
            </button>
          ))}
        {settings && (
          <button
            type="button"
            data-action="history"
            aria-expanded={expanded}
            style={button}
            onClick={() => expand(!expanded)}
          >
            {expanded ? l.hide : l.history}
          </button>
        )}
        {(settings || p === "failed" || p === "unknown") &&
          !["updating", "checking", "restart", "refresh"].includes(p) && (
            <button
              data-action="check"
              type="button"
              style={{ ...button, marginInlineStart: "auto", fontWeight: 600 }}
              onClick={() => market.check(true)}
            >
              {l.check}
            </button>
          )}
        {settings && expanded && (
          <div
            style={{
              flexBasis: "100%",
              borderTop: "1px solid #8e99ac30",
              paddingTop: 6,
            }}
          >
            {history.map((n) => (
              <div
                key={n.version}
                style={{
                  display: "grid",
                  gridTemplateColumns: "5.4em minmax(0,1fr)",
                  gap: 6,
                  paddingBlock: 6,
                }}
              >
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                  v{n.version}
                </strong>
                <span style={{ opacity: 0.85 }}>
                  {n.text[t.lang] || n.text.en}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
  function Preferences({ Account, t }) {
    usePluginView();
    const display = useDisplay({ uiLang: t.lang }, name + "/settings", t);
    const root = useTabOrder();
    return (
      <div ref={root} data-sdk-settings={name} lang={display.lang}>
        <style>{settingsSkin}</style>
        {Account && <Account t={display} />}
        <Version t={display} settings />
      </div>
    );
  }

  return {
    startUpdates,
    registerHome,
    usePluginView,
    useAnalysisView: usePluginView,
    Version,
    Preferences,
  };
}

export { locale as updateLocale };
