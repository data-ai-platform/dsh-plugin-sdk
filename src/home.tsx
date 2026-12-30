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
import copy from "./notice.json";
import messages from "./update-labels.json";
import labels from "./home.json";
import skin from "./skin.js";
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
const idleSubscribe = () => () => {};
const emptyInput = () => false;
export function Home({ item, service, input, useInput, navigation }) {
  const language = useSyncExternalStore(
    service?.subscribe ? (fn) => service.subscribe(fn) : idleSubscribe,
    () => {
      const snapshot = service?.getSnapshot?.();
      return typeof snapshot === "string"
        ? snapshot
        : (snapshot?.active ??
            service?.getLocale?.() ??
            document.documentElement.lang);
    },
  );
  const hub = registry();
  useSyncExternalStore(hub.subscribe, hub.snapshot, hub.snapshot);
  useEffect(() => {
    void item.market.enter();
  }, [item]);
  if (hub.members.values().next().value?.market !== item.market) return null;
  return (
    <Center
      hub={hub}
      hostLanguage={language}
      navigation={navigation}
      input={input}
      useInput={useInput ?? emptyInput}
    />
  );
}
function Center({ hub, hostLanguage, navigation, input, useInput }) {
  const empty = useInput((s) => s.draft === "" && !s.attachmentIds?.length);
  const [open, setOpen] = useState(false),
    [expanded, expand] = useState("");
  const details = expanded === "*";
  const [paused, pause] = useState(false),
    [busy, setBusy] = useState(false);
  const [now, clock] = useState(() => Date.now());
  const anchor = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null),
    typing = useRef(false),
    handled = useRef(false);
  const lang = locale(hostLanguage);
  const l = messages[lang],
    [title, all, installed, restart, more, , close, updated, fallback] =
      labels[lang];
  const [view, tryNow, common] = copy[lang];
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
    expand("");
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
    if (!open || paused || progress || expanded) return;
    const id = setTimeout(hide, 8000);
    return () => clearTimeout(id);
  }, [open, paused, progress, expanded, key]);
  useLayoutEffect(() => {
    const el = panel.current,
      button = anchor.current;
    if (!el || !button || !open) return;
    function place() {
      const r = button.getBoundingClientRect();
      const side = innerWidth - r.right + 188 >= 346 && r.right > 640;
      el.style.width = side
        ? Math.min(count === 1 ? 340 : 384, innerWidth - r.right + 188) + "px"
        : "min(376px,calc(100vw - 24px))";
      el.classList.toggle(
        "compact",
        count >= 4 || r.top - (side ? 9 : 79) < 309,
      );
      const w = el.offsetWidth;
      el.style.left =
        Math.max(
          12,
          Math.min(
            innerWidth - w - 12,
            side ? Math.max(r.right - w, r.right - 205) : r.right - w,
          ),
        ) + "px";
      const gap = side || r.top < 340 ? 10 : 64;
      el.style.bottom = innerHeight - r.top + gap + "px";
      el.style.maxHeight = Math.max(100, r.top - gap - 14) + "px";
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
  }, [open, count]);
  useLayoutEffect(() => {
    const list = panel.current?.querySelector(".list");
    if (!open || !list) return;
    if (!expanded || expanded === "*") list.scrollTop = 0;
    else
      list
        .querySelector(".identity[aria-expanded=true]")
        ?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [expanded, open]);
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
  const blocked = items.some(
    (r) => r.phase === "available" && r.market.get().blocked,
  );
  const groups = new Map<string, string[]>();
  for (const r of items) {
    const text = r.note || fallback;
    const group = groups.get(text) ?? [];
    group.push(r.label);
    groups.set(text, group);
  }
  const link = (r) =>
    navigation?.openBundle && (
      <button
        type="button"
        className="go"
        onClick={() => {
          navigation.openBundle(r.name);
          hide();
        }}
      >
        {view} ↗
      </button>
    );
  const display = items.map((r) => {
    const text = r.note || fallback,
      shared = details && groups.get(text).length > 1;
    const shown = (details && !shared) || expanded === r.id;
    const done = r.fresh || r.complete;
    const status = r.fresh
      ? updated
      : r.complete
        ? installed
        : r.phase === "updating"
          ? l.updating + (r.percent == null ? "" : " " + r.percent + "%")
          : r.phase === "failed"
            ? l.failed
            : r.phase === "unknown"
              ? l.unknown
              : l.available;
    const identity = (
      <>
        <img src={r.icon} alt="" />
        <b>{r.label}</b>
        <span className="ver">v{r.version}</span>
        <span
          className="badge"
          data-phase={r.phase}
          title={status}
          aria-label={status}
        >
          {done ? ok : null}
          {!done || single ? status : null}
        </span>
      </>
    );
    return (
      <div key={r.id} className="item" data-sdk-package={r.name}>
        {single ? (
          <button
            className="identity"
            type="button"
            aria-expanded={details}
            onClick={() => expand(details ? "" : "*")}
          >
            {identity}
          </button>
        ) : (
          <button
            type="button"
            className="identity"
            aria-expanded={shown}
            onClick={() => expand(shown && !details ? "" : r.id)}
          >
            {identity}
            {icon(shown ? "m6 15 6-6 6 6" : "m9 6 6 6-6 6")}
          </button>
        )}
        {r.phase === "updating" && r.percent != null && (
          <progress max="100" value={r.percent} />
        )}
        {(shown || (r.level === "important" && !shared)) && (
          <div className="detail">
            {!shared && <div>{text}</div>}
            {shown && r.phase === "available" && r.market.get().install && (
              <div>{l.install}</div>
            )}
            {shown && link(r)}
            {r.example &&
              empty &&
              input?.captureInsertion &&
              input?.insertText && (
                <button
                  className="go"
                  type="button"
                  onClick={() => {
                    if (input.insertText(r.example, input.captureInsertion())) {
                      hide();
                      void r.market.introduced();
                    }
                  }}
                >
                  {tryNow} →
                </button>
              )}
          </div>
        )}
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
          lang={lang}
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
            {!single && (
              <>
                <strong>{title}</strong>
                <span className="total">{count}</span>
              </>
            )}
            <button
              className="close"
              type="button"
              aria-label={close}
              onClick={hide}
            >
              {icon("M6 6l12 12M18 6 6 18")}
            </button>
          </div>
          <div className="list">
            {details &&
              [...groups].map(
                ([s, names]) =>
                  names.length > 1 && (
                    <div className="shared" key={s}>
                      <strong>{common}</strong>
                      {names.length < count && (
                        <small>{names.join(" · ")}</small>
                      )}
                      <span>{s}</span>
                    </div>
                  ),
              )}
            {display}
          </div>
          {(blocked || finished) && (
            <div className="notice-status" role="status">
              {blocked ? l.busy : restart}
            </div>
          )}
          <div className="bottom">
            <button
              type="button"
              className="minor"
              aria-expanded={details}
              onClick={() => expand(details ? "" : "*")}
            >
              {details ? l.hide : more}
              {icon(details ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6")}
            </button>
            <button
              type="button"
              className="main"
              data-primary={!!pending.length && !progress}
              onClick={act}
            >
              {action}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
