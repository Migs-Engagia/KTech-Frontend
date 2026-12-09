import { EMPTY_TLC_FILTERS, validateTlcFilters } from "./tlcFilters.js";
export const EMPTY_DUPLICATE_FILTERS = Object.freeze({ search: "", province: "All", city: "All", lkDateCreatedFrom: "", lkDateCreatedTo: "", visitDateFrom: "", visitDateTo: "" });
export const DUPLICATE_HEADERS = [["pet_owner_name","Pet Owner Name"],["province","Province"],["city","City or Municipality"],["lk_date_created","LK Date Created"],["visit_date","Visit Date"],["remarks","Remarks"],["tagged_by","Tagged By"],["tagged_date","Tagged Date"]];
export const DUPLICATE_EMPTY = "No matching duplicate records";
export function duplicateParams(filters) {
  return Object.fromEntries(Object.keys(EMPTY_DUPLICATE_FILTERS).map(key => [key, key === "search" ? filters[key].trim() : filters[key]]));
}
export function validateDuplicateFilters(filters, options, applied) {
  const errors = validateTlcFilters({ ...EMPTY_TLC_FILTERS, ...filters }, options, { ...EMPTY_TLC_FILTERS, ...applied });
  if (typeof filters.search !== "string" || filters.search.length > 255) errors.search = "Enter at most 255 characters.";
  return errors;
}
export function parseDuplicateRecords(response) {
  const data = response?.data;
  if (response?.success !== true || !data || !Array.isArray(data.rows) || !Number.isSafeInteger(data.total) || data.total < 0 || !Number.isSafeInteger(data.page) || data.page < 1 || data.limit !== 10 || data.rows.length > 10 || data.rows.some(row => !Number.isSafeInteger(row.id) || !row.values || DUPLICATE_HEADERS.some(([key]) => !["string","number"].includes(typeof row.values[key])))) throw new Error("Invalid duplicate records response.");
  return data;
}
const dateFormatter = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" });
export function duplicateCell(key, value) {
  if (!["lk_date_created","visit_date","tagged_date"].includes(key) || !value) return value;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}
