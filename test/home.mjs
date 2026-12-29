import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  registry,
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
