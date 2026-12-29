import { enqueue, idle, subscribeUpdates } from "./queue.js";
import { release } from "./notes.js";
const schema = "dsh-market/update-api/v1";
const base = "/dsh-market/api/v1/";
const day = 86400000;
const stable = (v) =>
  typeof v === "string" && /^\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(v);
export function newer(a, b) {
  if (!stable(a) || !stable(b)) return false;
  const right = b.split(".").map(Number);
  for (const [i, x] of a.split(".").map(Number).entries())
    if (x !== right[i]) return x > right[i];
  return false;
}
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
async function request(path, body) {
  const r = await fetch(base + path, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    mode: "same-origin",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(body ? 20000 : 10000),
    ...(body
      ? {
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!r.ok) throw Error("market");
  const data = await r.json();
  if (data.schema !== schema) throw Error("schema");
  return data;
}
export function createUpdater(name, build, local) {
  const key = "dsh.update.v1." + name;
  let state = {
    phase: "idle",
    version: build,
    auto: read(key + ".auto") !== false,
    until: 0,
  };
  const listeners = new Set();
  let active = false,
    next = 0,
    cache = "",
    opKey = "",
    pending;
  function set(part) {
    state = {
      ...state,
      ...part,
    };
    listeners.forEach((f) => f());
  }
  let last = 0,
    disposed = false,
    queued = false,
    after = 0,
    initialized;
  function idleEnabled(p, source = state.source, desktop = state.desktop) {
    return (
      desktop === true &&
      source === "npm" &&
      (p?.check ?? state.auto) === true &&
      !!p &&
      (p.install === undefined || p.install === true)
    );
  }
  function restore(p) {
    prefs = p;
    set({
      auto: p.check ?? state.auto,
      install: idleEnabled(p),
      seen: p.seen,
      dismiss: p.dismiss,
      saved: true,
    });
  }
  function init() {
    return (initialized ??= local
      ? local({})
          .then((r) => restore(r.prefs))
          .catch(() => {
            initialized = undefined;
          })
      : Promise.resolve());
  }
  async function save(patch) {
    if (!local) return;
    try {
      restore(
        (
          await local({
            patch,
          })
        ).prefs,
      );
    } catch {
      set({
        install: false,
        saved: false,
      });
    }
  }
  let prefs = {};
  function valid(x) {
    return (
      x?.name === name &&
      ["npm", "linked"].includes(x.source) &&
      stable(x.installedVersion) &&
      typeof x.updateAvailable === "boolean" &&
      (x.latestVersion === null || stable(x.latestVersion))
    );
  }
  async function discover() {
    const c = await request("capabilities");
    if (!c.features?.check || c.endpoints?.updates !== base + "updates")
      throw Error("unsupported");
    const profile = key + "." + c.profile;
    cache = profile + "." + build + ".cache";
    opKey = profile + ".operation";
    return c;
  }
  async function lookup(manual) {
    const x = (
      await request(
        "updates?name=" + encodeURIComponent(name) + (manual ? "&force=1" : ""),
      )
    ).package;
    if (!valid(x)) throw Error("unsupported source");
    return x;
  }
  function show(x, c, time) {
    next =
      time +
      (x.latestVersion &&
      newer(x.latestVersion, x.installedVersion) &&
      !x.updateAvailable
        ? 3600000
        : day);
    const version = x.installedVersion,
      target = x.latestVersion || undefined;
    const can =
      c.features.update &&
      c.features.progress &&
      c.endpoints.operations === base + "operations";
    const phase = newer(version, build)
      ? c.runtime === "desktop"
        ? "restart"
        : "refresh"
      : x.source === "linked"
        ? target && newer(target, version) && x.updateAvailable
          ? "manual"
          : "local"
        : !target
          ? "missing"
          : newer(target, version)
            ? x.updateAvailable && can
              ? "available"
              : "held"
            : "current";
    const until =
      prefs.later === target ? prefs.until : read(key + ".later." + target);
    after = prefs.retry === target ? prefs.after || 0 : 0;
    if (
      local &&
      target &&
      ["available", "manual"].includes(phase) &&
      !release(state.notes, target, "en")
    ) {
      void local({
        notes: true,
      })
        .then((r) => {
          if (state.target === target)
            set({
              notes: r.notes,
            });
        })
        .catch(() => {});
    }
    set({
      version,
      target,
      source: x.source,
      install:
        state.saved === true &&
        idleEnabled(prefs, x.source, c.runtime === "desktop"),
      desktop: c.runtime === "desktop",
      failures: prefs.retry === target ? prefs.failures : 0,
      phase,
      until: typeof until === "number" ? until : 0,
      percent: undefined,
    });
  }
  async function follow(record) {
    const { id, before, target } = record;
    for (let i = 0; i < 120; i++) {
      await new Promise((resolve) => setTimeout(resolve, i < 10 ? 850 : 2500));
      const data = await request(
        "operations?operationId=" + encodeURIComponent(id),
      );
      const o = data.operation ?? data;
      if (o.operationId !== id || o.packageName !== name || o.kind !== "update")
        throw Error("wrong operation");
      if (["queued", "running"].includes(o.state)) {
        const n = o.progress?.percent;
        set({
          percent: Number.isFinite(n)
            ? Math.min(99, Math.max(0, Math.round(n)))
            : undefined,
        });
        continue;
      }
      pending = null;
      write(opKey, null);
      write(cache, null);
      next = 0;
      if (
        o.state !== "succeeded" ||
        o.beforeVersion !== before ||
        !newer(o.installedVersion, before) ||
        newer(target, o.installedVersion)
      ) {
        set({
          phase: "failed",
        });
        return;
      }
      set({
        phase:
          o.outcome?.restartRequired ||
          (record.desktop && build !== o.installedVersion)
            ? "restart"
            : o.outcome?.refreshRequired || build !== o.installedVersion
              ? "refresh"
              : "current",
        version: o.installedVersion,
        target: o.installedVersion,
      });
      return;
    }
    throw Error("pending");
  }
  async function check(manual = false, foreground = false) {
    if (local) await init();
    const gap = foreground ? 900000 : 3600000;
    const interval = local ? gap : day;
    if (
      active ||
      state.phase === "restart" ||
      (!manual &&
        (!state.auto ||
          (Date.now() < next && (!local || Date.now() - last < interval))))
    )
      return;
    active = true;
    if (manual || state.phase === "idle")
      set({
        phase: "checking",
      });
    try {
      const c = await discover();
      const record = pending || read(opKey);
      if (
        record?.id &&
        record.boot === c.bootId &&
        record.build === build &&
        Date.now() - record.at < 600000
      ) {
        pending = record;
        set({
          phase: "updating",
          desktop: c.runtime === "desktop",
          source: "npm",
          target: record.target,
        });
        await follow(record);
        return;
      }
      pending = null;
      const saved = read(cache),
        now = Date.now();
      if (
        !manual &&
        saved?.at <= now &&
        now - saved.at < interval &&
        valid(saved.value) &&
        saved.value.installedVersion === build
      ) {
        last = saved.at;
        show(saved.value, c, saved.at);
        return;
      }
      const value = await lookup(manual);
      last = now;
      write(cache, {
        at: now,
        value,
      });
      show(value, c, now);
    } catch {
      last = Date.now();
      next = last + 900000;
      set({
        phase: pending ? "unknown" : "missing",
      });
    } finally {
      active = false;
    }
  }
  async function update(background = false) {
    if (active || state.phase !== "available" || disposed) return;
    active = true;
    const before = state.version,
      target = state.target;
    set({
      phase: "updating",
      percent: undefined,
      background,
    });
    let sent = false;
    try {
      const c = await discover(),
        x = await lookup(true);
      write(cache, {
        at: Date.now(),
        value: x,
      });
      if (
        !c.features.update ||
        !c.features.progress ||
        c.endpoints.operations !== base + "operations" ||
        x.source !== "npm" ||
        (background && c.runtime !== "desktop") ||
        !x.updateAvailable ||
        x.installedVersion !== before ||
        x.latestVersion !== target ||
        !target ||
        !newer(target, before)
      ) {
        show(x, c, Date.now());
        return;
      }
      if (background && !(await ready())) {
        set({
          phase: "available",
          background: false,
        });
        return;
      }
      if (disposed) return;
      sent = true;
      const r = await request("updates", {
        packageName: name,
      });
      const id = r.operation?.operationId ?? r.operationId;
      if (typeof id !== "string" || !id) throw Error("missing id");
      pending = {
        id,
        before,
        target,
        build,
        boot: c.bootId,
        desktop: c.runtime === "desktop",
        at: Date.now(),
      };
      write(opKey, pending);
      write(cache, null);
      await follow(pending);
    } catch {
      set({
        phase: sent ? "unknown" : "failed",
      });
      next = 0;
    } finally {
      if (local && target) {
        if (["failed", "unknown"].includes(state.phase)) {
          const failures = Math.min(4, (state.failures || 0) + 1);
          after = Date.now() + [0, 15, 60, 360, 1440][failures] * 60000;
          set({
            failures,
          });
          await save({
            retry: target,
          });
        } else if (state.phase === "restart" || state.phase === "refresh")
          await save({
            retry: target,
            clear: true,
          });
      }
      active = false;
    }
  }
  function eligible() {
    return (
      !disposed &&
      state.auto &&
      state.saved &&
      state.install &&
      state.source === "npm" &&
      state.desktop &&
      state.until <= Date.now() &&
      after <= Date.now() &&
      idle()
    );
  }
  async function ready() {
    if (!eligible() || !local) return false;
    const { prefs: p, busy } = await local({});
    return !busy && idleEnabled(p) && eligible();
  }
  function tick() {
    if (
      active ||
      queued ||
      !eligible() ||
      !["available", "failed", "unknown"].includes(state.phase)
    )
      return;
    queued = true;
    void enqueue(async () => {
      if (!(await ready())) return;
      if (state.phase !== "available") await check(true);
      if (eligible() && state.phase === "available") await update(true);
    })
      .catch(() => {
        after = Date.now() + 900000;
      })
      .finally(() => {
        queued = false;
      });
  }
  return {
    start() {
      disposed = false;
      const stop = subscribeUpdates(
        (foreground) => void check(false, foreground),
        tick,
      );
      return () => {
        disposed = true;
        stop?.();
      };
    },
    enter: () => check(false, true),
    optIn: (install) =>
      save({
        install,
        ...(install
          ? {
              check: true,
            }
          : {}),
      }),
    introduced: () =>
      save({
        seen: build,
      }),
    dismiss: () =>
      save({
        dismiss: state.version,
      }),
    check,
    update: () => {
      const target = state.target;
      return enqueue(async () => {
        if (target === state.target) await update(false);
      });
    },
    get: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    later() {
      const until = Date.now() + 3 * day;
      write(key + ".later." + state.target, until);
      set({
        until,
      });
      void save({
        later: state.target,
      });
    },
    toggle(auto) {
      write(key + ".auto", auto);
      set({
        auto,
        ...(!auto
          ? {
              install: false,
            }
          : {}),
      });
      void save({
        check: auto,
      });
      if (auto) void check();
    },
  };
}
