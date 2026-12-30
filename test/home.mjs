import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  registry,
  registerNotice,
  locale,
  rows,
  installSelected,
  canPrompt,
  viewed,
} from "../src/registry.js";
import { locales } from "../src/ui-locale.js";
const item = (name, state = {}) => ({
  name,
  market: {
    subscribe: () => () => {},
    get: () => ({
      phase: "available",
      auto: true,
      desktop: true,
      source: "npm",
      target: "2.0.0",
      ...state,
    }),
  },
});
test("Independent bundles elect a single renderer, hand off and ignore stale disposal", async () => {
  const root = {},
    a = registry(root),
    b = (await import("../src/registry.js?other")).registry(root);
  assert.equal(a, b);
  const old = a.add(item("a")),
    second = b.add(item("b")),
    first = b.add(item("a"));
  old();
  assert.deepEqual([...a.members.keys()], ["a", "b"]);
  first();
  assert.deepEqual([...a.members.keys()], ["b"]);
  second();
  assert.equal(rows(a, "en").length, 0);
});
test("Local installations can show a change once and cannot install from the bubble", async () => {
  const h = registry({}),
    entry = item("test", {
      phase: "local",
      version: "1",
      source: "linked",
      saved: true,
    });
  entry.history = [{ version: "1", level: "feature", text: { en: "New" } }];
  h.add(entry);
  let list = rows(h, "en");
  assert.equal(list.length, 1);
  await installSelected(h, list);
  const data = new Map(),
    storage = {
      getItem: (k) => data.get(k),
      setItem: (k, v) => data.set(k, v),
    };
  assert.ok(canPrompt(list, storage, "today"));
  viewed(list, storage, "today");
  assert.ok(!canPrompt(list, storage, "tomorrow"));
});
test("Skip stale targets during batch update and skip muted packages", async () => {
  const h = registry({}),
    a = item("a"),
    calls = [];
  a.market.update = async () => {
    calls.push("a");
    h.add(item("b", { target: "3" }));
  };
  h.add(a);
  h.add(item("b"));
  h.add(item("c", { auto: false }));
  h.add(item("d", { until: 100 }));
  const list = rows(h, "en", 50);
  assert.equal(list.length, 2);
  await installSelected(h, list);
  assert.deepEqual(calls, ["a"]);
});
test("Each UI language has localized home actions", () => {
  const words = JSON.parse(
    readFileSync(new URL("../src/home.json", import.meta.url)),
  );
  assert.equal(Object.keys(words).length, 12);
  for (const k of Object.keys(locales)) {
    assert.equal(locale(k), k);
    assert.equal(words[k].filter(Boolean).length, 10);
  }
  assert.equal(locale("zh_TW"), "zh-Hant");
  assert.equal(locale("unknown"), "en");
});
test("highlight only important local examples and never trust remote prompts", () => {
  const h = registry({}),
    v = item("video", {
      phase: "local",
      version: "1",
      saved: true,
      notes: [
        {
          version: "1",
          level: "important",
          text: { en: "new" },
          example: { en: "remote" },
        },
      ],
    });
  h.add(v);
  assert.equal(rows(h, "en")[0].example, undefined);
  v.history = [
    {
      version: "1",
      level: "important",
      text: { en: "local" },
      example: { en: "bundled" },
    },
  ];
  h.add(v);
  assert.equal(rows(h, "en")[0].example, "bundled");
  assert.equal(rows(h, "en")[0].note, "new");
});
test("home actions in all supported languages", () => {
  const copy = JSON.parse(
    readFileSync(new URL("../src/notice.json", import.meta.url)),
  );
  for (const lang of Object.keys(locales))
    assert.equal(copy[lang].filter(Boolean).length, 3);
});
test("one upgraded plugin takes over a legacy hub in every startup order", async () => {
  const other = await import("../src/registry.js?independent");
  for (let index = 0; index < 4; index++) {
    const hub = registry({});
    const original = hub.members;
    const members = ["video", "crypto", "stock", "llm"].map((name) =>
      item(name),
    );
    const leaves = members.map((m, i) =>
      i === index ? other.registerNotice(m, hub) : hub.add(m),
    );
    assert.equal(hub.members, original);
    assert.equal(original.values().next().value.market, members[index].market);
    assert.equal(rows(hub, "en").length, 4);
    leaves[index]();
    assert.deepEqual(
      [...original.keys()],
      members.filter((_, i) => i !== index).map((m) => m.name),
    );
    leaves.forEach((f) => f());
    assert.equal(original.size, 0);
  }
});
test("live replacements preserve peer order, prefer future UI and ignore stale cleanup", () => {
  const hub = registry({}),
    owner = () => hub.members.values().next().value?.name;
  const stale = hub.add(item("video"));
  const old = hub.add(item("crypto"));
  const a = registerNotice(item("crypto"), hub);
  const b = registerNotice(item("stock"), hub);
  old();
  assert.equal(owner(), "crypto");
  const future = hub.add({ ...item("llm"), noticeRevision: 3 });
  assert.equal(owner(), "llm");
  future();
  assert.equal(owner(), "crypto");
  const downgrade = hub.add(item("crypto"));
  a();
  assert.equal(owner(), "stock");
  b();
  assert.equal(owner(), "crypto");
  downgrade();
  stale();
  assert.equal(hub.members.size, 0);
});
