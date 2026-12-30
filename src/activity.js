// A lease outlives the initiating tool and its mounted view. Never store task payloads.
export function createActivity(now = Date.now) {
  const leases = new Map();
  let requests = 0;
  function hold(id, ms) {
    if (!id || !Number.isFinite(ms) || ms <= 0)
      throw new Error("Invalid lease");
    leases.set(id, now() + ms);
  }
  function busy() {
    const time = now();
    for (const [id, until] of leases) if (until <= time) leases.delete(id);
    return requests > 0 || leases.size > 0;
  }
  async function during(fn) {
    requests++;
    try {
      return await fn();
    } finally {
      requests--;
    }
  }
  return { busy, during, hold, release: (id) => leases.delete(id) };
}
