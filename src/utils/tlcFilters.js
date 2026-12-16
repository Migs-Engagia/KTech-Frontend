import { isCityValidForProvince } from "./locationFilters.js";

export const EMPTY_TLC_FILTERS = Object.freeze({ species: "all", province: "All", city: "All", visited: "All",
  lkDateCreatedFrom: "", lkDateCreatedTo: "", visitDateFrom: "", visitDateTo: "" });

const validDate = value => {
  if (!/^[1-9][0-9]{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function validateTlcFilters(filters, options, appliedFilters) {
  const errors = {};
  if (!["all", "dog", "cat"].includes(filters.species)) errors.species = "Select All, Dog or Cat.";
  if (!["All", "Y", "N"].includes(filters.visited)) errors.visited = "Select All, Yes or No.";
  // A successful tag can remove the last current choice. The server still revalidates this pair.
  const retainedLocation = appliedFilters && filters.province === appliedFilters.province && filters.city === appliedFilters.city;
  if (options && !retainedLocation) {
    if (filters.province !== "All" && !options.provinces.includes(filters.province)) errors.province = "Select an available province.";
    const validCity = filters.province === "All" ? options.cities.includes(filters.city) : isCityValidForProvince(filters.province, filters.city, options.provinceCities);
    if (filters.city !== "All" && !validCity) errors.city = "Select a city valid for the selected province.";
  }
  for (const [prefix, label] of [["lkDateCreated", "LK Date Created"], ["visitDate", "Visit Date"]]) {
    for (const suffix of ["From", "To"]) if (filters[prefix + suffix] && !validDate(filters[prefix + suffix])) errors[prefix + suffix] = `${label}: enter a valid date.`;
    if (!errors[prefix + "From"] && !errors[prefix + "To"] && filters[prefix + "From"] && filters[prefix + "To"] && filters[prefix + "From"] > filters[prefix + "To"]) errors[prefix + "To"] = `${label}: From must be on or before To.`;
  }
  return errors;
}

export function tlcQueryParams(query) {
  return { page: query.page + 1, search: query.search.trim(), ...query.filters };
}

export function tlcFilterSummary(filters) {
  const labels = [];
  if (filters.species !== "all") labels.push(`Species: ${filters.species === "dog" ? "Dog" : "Cat"}`);
  if (filters.province !== "All") labels.push(`Province: ${filters.province}`);
  if (filters.city !== "All") labels.push(`City or Municipality: ${filters.city}`);
  if (filters.visited !== "All") labels.push(`Visited: ${filters.visited === "Y" ? "Yes" : "No"}`);
  for (const [prefix, label] of [["lkDateCreated", "LK Date Created"], ["visitDate", "Visit Date"]]) {
    const from = filters[prefix + "From"], to = filters[prefix + "To"];
    if (from || to) labels.push(`${label}: ${from || "Any start"} to ${to || "Any end"}`);
  }
  return labels.length ? labels.join(" · ") : "All permitted TLC submissions";
}
