export function parseBatchProgress(data) {
  const { processedCount, uploadedCount, failedCount, lastProcessedId } = data;
  const ignoredCount = data.ignoredCount ?? 0;

  if (![processedCount, uploadedCount, failedCount, ignoredCount, lastProcessedId].every(Number.isInteger) ||
      processedCount < 0 || uploadedCount < 0 || failedCount < 0 || ignoredCount < 0 ||
      processedCount !== uploadedCount + failedCount + ignoredCount) {
    throw new Error("Backend returned invalid batch progress.");
  }

  return { processedCount, uploadedCount, failedCount, ignoredCount, lastProcessedId };
}

export function isLegacyEmptyAnswersStop({ uploadedCount, failedCount, ignoredCount }) {
  return uploadedCount === 0 && failedCount === 0 && ignoredCount > 0;
}
