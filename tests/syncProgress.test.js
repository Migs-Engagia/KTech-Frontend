import test from "node:test";
import assert from "node:assert/strict";
import { isLegacyEmptyAnswersStop, parseBatchProgress } from "../src/utils/syncProgress.js";

test("blank answers are scanned without being uploaded or reported as failures", () => {
  const progress = parseBatchProgress({
    processedCount: 200,
    uploadedCount: 183,
    failedCount: 0,
    ignoredCount: 17,
    lastProcessedId: 98061,
  });

  assert.equal(progress.ignoredCount, 17);
  assert.equal(isLegacyEmptyAnswersStop(progress), false);
});

test("a batch containing only blank answers stops like the old sync", () => {
  const progress = parseBatchProgress({
    processedCount: 200,
    uploadedCount: 0,
    failedCount: 0,
    ignoredCount: 200,
    lastProcessedId: 98061,
  });

  assert.equal(isLegacyEmptyAnswersStop(progress), true);
});

test("nonblank failures continue to count as failures", () => {
  const progress = parseBatchProgress({
    processedCount: 200,
    uploadedCount: 183,
    failedCount: 17,
    lastProcessedId: 98061,
  });

  assert.equal(progress.ignoredCount, 0);
  assert.equal(isLegacyEmptyAnswersStop(progress), false);
  assert.throws(() => parseBatchProgress({ ...progress, processedCount: 199 }), /invalid batch progress/);
});
