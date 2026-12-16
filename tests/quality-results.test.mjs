import test from "node:test";
import assert from "node:assert/strict";
import { requireQualityResults } from "../src/utils/qualityResults.js";
const ready = { state: "ready", months: [], failed_months: [], export_allowed: true, results_revision: "saved-version" };
test("only a verified complete response allows export", () => {
  assert.deepEqual(requireQualityResults({ success: true, data: ready }), ready);
  for (const data of [{ ...ready, state: "updating", months: ["2026-11"], export_allowed: false }, { ...ready, state: "failed", failed_months: ["2026-11"], export_allowed: false }]) assert.equal(requireQualityResults({ success: true, data }).export_allowed, false);
});
test("missing, contradictory and invalid status responses fail closed", () => {
  for (const envelope of [{}, { success: false, data: ready }, { success: true, data: { ...ready, state: "updating", months: ["2026-11"] } }, { success: true, data: { ...ready, state: "ready", failed_months: ["2026-11"] } }, { success: true, data: { ...ready, state: "updating", months: ["invalid"], export_allowed: false } }]) assert.throws(() => requireQualityResults(envelope), /verify current results/);
});
