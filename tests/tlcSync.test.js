import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TLC_COUNTS, TLC_HEADERS, parseTlcBatch, tlcOutcome } from "../src/utils/tlcSync.js";

const batch = () => ({ success: true, data: { ...EMPTY_TLC_COUNTS, last_id: 0, through_id: 0, done: true,
  mapping_revision: "a".repeat(64), scope_revision: "b".repeat(64), run_reference: "c".repeat(24), failures: [] } });
test("TLC 13-column contract preserves species fields", () => {
  assert.equal(TLC_HEADERS.length, 13);
  assert.equal(new Set(TLC_HEADERS.map(([key]) => key)).size, 13);
  assert.equal(TLC_HEADERS[7][0], "adult_dogs"); assert.equal(TLC_HEADERS[10][0], "adult_cats");
});
test("empty manual sync is complete and malformed cursor never loops", () => {
  assert.equal(parseTlcBatch(batch()).done, true);
  for (const change of [{ done: false }, { failed: -1 }, { last_id: 10 }, { through_id: "0" }, { created: 0.5 }, { scope_revision: {} }, { failures: [{}] }]) {
    assert.throws(() => parseTlcBatch({ success: true, data: { ...batch().data, ...change } }));
  }
  assert.throws(() => parseTlcBatch({ success: false }));
});
test("all sync outcomes count unchanged as success and retain failures", () => {
  assert.equal(tlcOutcome(EMPTY_TLC_COUNTS), "complete");
  assert.equal(tlcOutcome({ ...EMPTY_TLC_COUNTS, failed: 1 }), "failed");
  assert.equal(tlcOutcome({ ...EMPTY_TLC_COUNTS, failed: 1, unchanged: 2 }), "partial");
});
