export function requireQualityResults(envelope) {
  const data = envelope?.data;
  if (envelope?.success !== true || !data || !["ready", "updating", "failed"].includes(data.state)
    || !Array.isArray(data.months) || !Array.isArray(data.failed_months)
    || ![...data.months, ...data.failed_months].every(month => typeof month === "string" && /^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/.test(month))
    || (data.state === "updating" && data.months.length === 0)
    || (data.state === "failed" && (data.months.length > 0 || data.failed_months.length === 0))
    || (data.state === "ready" && (data.months.length > 0 || data.failed_months.length > 0))
    || typeof data.results_revision !== "string" || typeof data.export_allowed !== "boolean"
    || data.export_allowed !== (data.state === "ready" && data.failed_months.length === 0)) {
    throw new Error("Could not verify current results. Please try again.");
  }
  return data;
}
