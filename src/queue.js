const key = Symbol.for("dsh.analysis.update.queue.v1");
const room = (globalThis[key] ??= {
  tail: Promise.resolve(),
  views: 0,
  working: 0,
  last: Date.now(),
});
export const touch = () => {
  room.last = Date.now();
};
export function visit(working = false) {
  const field = working ? "working" : "views";
  room[field]++;
  touch();
  return () => {
    room[field]--;
    touch();
  };
}
export function idle(now = Date.now()) {
  return (
    !room.working &&
    (!room.views || document.hidden || !document.hasFocus()) &&
    now - room.last >= 120000
  );
}
export function enqueue(fn) {
  const run = async () => {
    if (typeof navigator !== "undefined" && navigator.locks?.request)
      await navigator.locks.request("dsh-analysis-update", fn);
    else await fn();
  };
  const task = room.tail.then(run);
  room.tail = task.catch(() => {});
  return task;
}
export function scheduler(check, tick) {
  if (typeof window === "undefined" || !window.addEventListener) return;
  const enter = () => {
    touch();
    if (!document.hidden) check(true);
  };
  const start = setTimeout(() => check(false), 60000);
  const timer = setInterval(() => check(false), 3600000);
  const auto = setInterval(tick, 15000);
  const inputs = ["keydown", "pointerdown", "wheel", "input", "pointermove"];
  for (const event of inputs)
    window.addEventListener(event, touch, {
      capture: true,
      passive: true,
    });
  window.addEventListener("focus", enter);
  window.addEventListener("blur", touch);
  document.addEventListener("visibilitychange", enter);
  return () => {
    clearTimeout(start);
    clearInterval(timer);
    clearInterval(auto);
    for (const event of inputs) window.removeEventListener(event, touch, true);
    window.removeEventListener("focus", enter);
    window.removeEventListener("blur", touch);
    document.removeEventListener("visibilitychange", enter);
  };
}

// Share input listeners and timers without changing the old queue contract.
const poolKey = Symbol.for("data-ai-platform.dsh.refresh.v1");
export function subscribeUpdates(check, tick) {
  const pool = (globalThis[poolKey] ??= { clients: new Set() });
  const client = { check, tick };
  pool.clients.add(client);
  if (pool.clients.size === 1)
    pool.stop = scheduler(
      (foreground) => {
        for (const c of pool.clients) c.check(foreground);
      },
      () => {
        for (const c of pool.clients) c.tick();
      },
    );
  return () => {
    if (pool.clients.delete(client) && !pool.clients.size) {
      pool.stop?.();
      delete pool.stop;
    }
  };
}
