export const TLC_ACTIONS = [
  ["visit-date", "Set Date of Visit"],
  ["recruitment", "Recruitment Status"],
  ["bags-purchase", "Bags Purchase (in kilos)"],
  ["duplicate", "Tag as Duplicate"],
];

export function changedKilos(values, original) {
  const changes = {};
  for (let month = 1; month <= 12; month++) {
    const value = values[month] ?? "";
    if (value === "" || String(original[month]?.kilos ?? "") === String(value)) continue;
    if (!/^\d+(?:\.\d+)?$/.test(String(value)) || !Number.isFinite(Number(value))) throw new Error("Enter a non-negative quantity in kilos.");
    changes[month] = String(value);
  }
  if (!Object.keys(changes).length) throw new Error("Enter at least one changed monthly quantity in kilos.");
  return changes;
}

export function actionPayload(action, form, state) {
  if (action === "visit-date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date ?? "")) throw new Error("Select a valid Date of Visit.");
    return { date: form.date };
  }
  if (action === "recruitment") {
    const status = Number(form.status);
    if (![1, 2, 3].includes(status)) throw new Error("Select a recruitment status.");
    if (status === 1 && !form.remarks?.trim()) throw new Error("Remarks are required.");
    if (status === 2 && (!form.date || !form.freeItems?.trim())) throw new Error("Recruitment Date and Free Items are required.");
    return { status, ...(status === 1 ? { remarks: form.remarks.trim() } : {}), ...(status === 2 ? { date: form.date, free_items: form.freeItems.trim() } : {}) };
  }
  if (action === "bags-purchase") return { year: state.year, months: changedKilos(form.months, state.months) };
  if (!form.remarks?.trim()) throw new Error("Remarks are required when tagging a duplicate.");
  return { remarks: form.remarks.trim() };
}
