export const TLC_EXPORT_ERROR = "Unable to export CSV. Please try again.";
export const TLC_EXPORT_EMPTY = "No matching records to export.";

export function tlcExportParams(query) {
  return { search: query.search.trim(), ...query.filters };
}

export function requireTlcCsv(response) {
  const blob = response?.data;
  const type = response?.headers?.["content-type"] || blob?.type || "";
  if (!(blob instanceof Blob) || blob.size === 0 || !/^text\/csv(?:;|$)/i.test(type)) throw new Error(TLC_EXPORT_ERROR);
  return blob;
}

export async function tlcExportErrorData(error) {
  const data = error?.response?.data;
  if (!(data instanceof Blob)) return data && typeof data === "object" ? data : {};
  if (!/^(application\/json|text\/json)(?:;|$)/i.test(data.type)) return {};
  try {
    const parsed = JSON.parse(await data.text());
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch { return {}; }
}

export function saveTlcCsv(blob, filename = "TLC-Submissions.csv") {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    // Give the browser time to claim the download before releasing its object URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
