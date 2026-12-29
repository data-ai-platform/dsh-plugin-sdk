import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  registry,
  locale,
  rows,
  canPrompt,
  viewed,
  installSelected,
} from "./registry.js";
import { locales, supported } from "./ui-locale.js";
import messages from "./update-labels.json";
import labels from "./home.json";
import skin from "./skin.js";
const choiceKey = "dsh.sdk.home.lang";
function preferred() {
  try {
    return localStorage.getItem(choiceKey) || "";
  } catch {
    return "";
  }
}
function day() {
  return new Date().toLocaleDateString("sv-SE");
}
const icon = (d: string) => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const ok = icon("m4 12 5 5L20 6");
const stars = icon(
  "M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3M19 2v6m-3-3h6",
);
export function Home({ item, hostLanguage }) {
  const hub = registry();
  useSyncExternalStore(hub.subscribe, hub.snapshot, hub.snapshot);
  useEffect(() => {
    void item.market.enter();
  }, [item]);
  if (hub.members.values().next().value?.market !== item.market) return null;
  return <Center hub={hub} hostLanguage={hostLanguage} />;
}
function Center({ hub, hostLanguage }) {
  const [choice, select] = useState(preferred),
    [open, setOpen] = useState(false),
    [details, expand] = useState(false);
  const [paused, pause] = useState(false),
    [busy, setBusy] = useState(false);
  const [now, clock] = useState(() => Date.now());
  const anchor = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null),
    typing = useRef(false),
    handled = useRef(false);
  const lang = supported(choice) ? choice : locale(hostLanguage);
  const l = messages[lang],
    [
      title,
      all,
      installed,
      restart,
      more,
      language,
      close,
      updated,
      fallback,
      auto,
    ] = labels[lang];
  const items = rows(hub, lang, now),
    count = items.length;
  const key = items.map((r) => r.id + r.phase + r.level).join(",");
  const pending = items.filter((r) => r.phase === "available"),
    finished = items.some((r) => r.complete);
  const progress = busy || items.some((r) => r.phase === "updating");
  const retry = items.filter((r) => ["failed", "unknown"].includes(r.phase));
  const hide = () => {
    handled.current = true;
    setOpen(false);
    expand(false);
    pause(false);
  };
  useEffect(() => {
    const input = (e) => {
      if (e.target.closest?.("textarea,input,[contenteditable=true]")) {
        typing.current = true;
        hide();
      }
    };
    const outside = (e) => {
      if (
        !panel.current?.contains(e.target) &&
        !anchor.current?.contains(e.target)
      )
        hide();
    };
    const escape = (e) => {
      if (e.key === "Escape" && panel.current) {
        hide();
        anchor.current?.focus();
      }
    };
    const visible = () => {
      if (document.hidden) hide();
    };
    document.addEventListener("input", input, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape, true);
    document.addEventListener("visibilitychange", visible);
    const timer = setInterval(() => clock(Date.now()), 60000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("input", input, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  useEffect(() => {
    if (!count) {
      setOpen(false);
      return;
    }
    if (open) {
      try {
        viewed(items, localStorage, day());
      } catch {}
      return;
    }
    if (handled.current || typing.current) return;
    const id = setTimeout(() => {
      if (document.hidden || handled.current || typing.current) return;
      try {
        if (canPrompt(items, localStorage, day())) {
          handled.current = true;
          setOpen(true);
        }
      } catch {}
    }, 2000);
    return () => clearTimeout(id);
  }, [key, open]);
  useEffect(() => {
    if (!open || paused || progress || details) return;
    const id = setTimeout(hide, 8000);
    return () => clearTimeout(id);
  }, [open, paused, progress, details, key]);
  useLayoutEffect(() => {
    const el = panel.current,
      button = anchor.current;
    if (!el || !button || !open) return;
    function place() {
      const r = button.getBoundingClientRect();
      const side = innerWidth - r.right + 188 >= 326 && r.right > 640;
      el.style.width = side
        ? Math.min(390, innerWidth - r.right + 188) + "px"
        : "min(400px,calc(100vw - 24px))";
      el.classList.toggle("compact", r.top - (side ? 9 : 79) < 309);
      const w = el.offsetWidth;
      el.style.left =
        Math.max(
          12,
          Math.min(
            innerWidth - w - 12,
            side ? Math.max(r.right - w, r.right - 205) : r.right - w,
          ),
        ) + "px";
      const gap = side || r.top < 270 ? 9 : 79;
      el.style.bottom = innerHeight - r.top + gap + "px";
      el.style.maxHeight = Math.max(100, r.top - gap - 34) + "px";
    }
    el.showPopover?.();
    place();
    const observer = new ResizeObserver(place);
    observer.observe(button);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      el.hidePopover?.();
    };
  }, [open, !!count]);
  if (!count) return null;
  async function act() {
    if (progress) {
      hide();
      return;
    }
    if (pending.length) {
      setBusy(true);
      try {
        await installSelected(hub, pending);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (retry.length) {
      for (const r of retry) await r.market.check(true);
      return;
    }
    hide();
    for (const r of items) {
      if (r.complete) void r.market.dismiss();
      if (r.fresh) void r.market.introduced();
    }
  }
  const caption = progress
    ? l.updating
    : finished && !pending.length
      ? installed
      : title;
  const action = progress
    ? l.hide
    : pending.length > 1
      ? all
      : pending.length
        ? l.update
        : retry.length
          ? l.check
          : l.ok;
  const single = count === 1;
  const duplicate = new Set<string>();
  const badge = (r) => {
    const status = r.complete
      ? installed
      : r.fresh
        ? updated
        : r.phase === "updating"
          ? l.updating + (r.percent == null ? "" : " " + r.percent + "%")
          : r.phase === "failed"
            ? l.failed
            : r.phase === "unknown"
              ? l.unknown
              : r.level === "important"
                ? l.important
                : r.level === "feature"
                  ? l.feature
                  : l.available;
    return (
      <i data-tone={r.fresh || r.complete ? "done" : r.level}>
        {(r.complete || r.fresh) && ok}
        {status}
      </i>
    );
  };
  const display = items.map((r) => {
    const summary = r.note || fallback;
    const shared =
      items.filter((i) => (i.note || fallback) === summary).length > 1;
    const omit = !details && shared;
    if (omit) duplicate.add(summary);
    return (
      <div key={r.id} className="item" data-sdk-package={r.name}>
        {!single && <img src={r.icon} alt="" />}
        <div style={{ flex: 1 }}>
          {!single && (
            <div className="row">
              <b>{r.label}</b>
              {badge(r)}
            </div>
          )}
          {!omit && <small>{summary}</small>}
          {details && (
            <div className="expanded">
              {l.version} · v{r.version}
              {r.phase === "available" && r.market.get().install
                ? " · " + l.install
                : ""}
            </div>
          )}
          {r.phase === "updating" && r.percent != null && (
            <div className="progress">
              <span style={{ width: r.percent + "%" }} />
            </div>
          )}
        </div>
      </div>
    );
  });
  return (
    <div className="dsh-sdk-notice" lang={lang} data-sdk-home="v1">
      <style>{skin}</style>
      <button
        type="button"
        ref={anchor}
        className="entry"
        aria-label={caption + " " + count}
        aria-expanded={open}
        onClick={() => {
          if (open) hide();
          else {
            handled.current = true;
            setOpen(true);
          }
        }}
      >
        {finished ? ok : stars}
        <span className="caption">{caption}</span>
        <span className="num">{count}</span>
      </button>
      {open && (
        <div
          ref={panel}
          popover="manual"
          className="dsh-sdk-notice panel"
          data-single={single}
          role="dialog"
          aria-label={title}
          onMouseEnter={() => pause(true)}
          onMouseLeave={() =>
            pause(!!panel.current?.contains(document.activeElement))
          }
          onFocus={() => pause(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node))
              pause(false);
          }}
        >
          <div className="top">
            {single ? <img src={items[0].icon} alt="" /> : stars}
            {single ? (
              <div className="identity">
                <strong>{items[0].label}</strong>
                <div className="row">{badge(items[0])}</div>
              </div>
            ) : (
              <strong>{title}</strong>
            )}
            <label
              className="translate"
              title={language + " · " + (choice ? locales[lang] : auto)}
            >
              {icon(
                "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20",
              )}
              <select
                aria-label={language}
                value={choice}
                onChange={(e) => {
                  const v = e.target.value;
                  select(v);
                  try {
                    localStorage.setItem(choiceKey, v);
                  } catch {}
                }}
              >
                <option value="">{auto}</option>
                {Object.entries(locales).map(([k, n]) => (
                  <option key={k} value={k}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" aria-label={close} onClick={hide}>
              {icon("M6 6l12 12M18 6 6 18")}
            </button>
          </div>
          <div className="list">
            {display}
            {[...duplicate].map((s) => (
              <div key={s} className="footnote">
                {s}
              </div>
            ))}
            {finished && <div className="footnote">{restart}</div>}
          </div>
          <div className="bottom">
            <button
              type="button"
              className="minor"
              aria-expanded={details}
              onClick={() => expand(!details)}
            >
              {details ? l.hide : more}
              {icon(details ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6")}
            </button>
            <button type="button" className="main" onClick={act}>
              {action}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
