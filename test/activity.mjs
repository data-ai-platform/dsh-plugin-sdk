import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createActivity,
  guardUpdates,
  maintenance,
} from "../src/maintenance.js";

test("nested calls, rejected requests, two independent leases and unmount", async () => {
  let time = 0;
  const a = createActivity(() => time),
    b = createActivity(() => time);
  const off = guardUpdates(a.busy),
    stop = guardUpdates(b.busy);
  try {
    const host = maintenance("another-plugin", "/nonexistent-sdk-test");
    await assert.rejects(
      a.during(async () => {
        await a.during(async () => assert.ok(a.busy()));
        assert.ok(a.busy());
        throw Error("offline");
      }),
    );
    assert.ok(!a.busy());
    a.hold("one", 5);
    a.hold("two", 10);
    b.hold("preview", 40);
    time = 4;
    a.hold("one", 10);
    a.release("two");
    time = 11;
    assert.ok(a.busy());
    time = 14;
    assert.ok(!a.busy());
    assert.equal((await host({})).busy, true);
    stop();
    assert.equal((await host({})).busy, false);
  } finally {
    off();
    stop();
  }
});
