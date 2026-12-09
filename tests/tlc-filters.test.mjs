import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TLC_FILTERS, validateTlcFilters, tlcQueryParams, tlcFilterSummary } from "../src/utils/tlcFilters.js";
const options = { provinces: ["Laguna", "Cavite"], cities: ["Calamba", "San Pablo", "Imus"], provinceCities: { Laguna: ["Calamba", "San Pablo"], Cavite: ["Imus"] } };

test("both date ranges accept inclusive single dates and open ends but reject invalid or reversed dates", () => {
  for (const prefix of ["lkDateCreated", "visitDate"]) {
    for (const fields of [{ [prefix + "From"]: "2026-12-01" }, { [prefix + "To"]: "2026-12-03" }, { [prefix + "From"]: "2026-12-03", [prefix + "To"]: "2026-12-03" }]) assert.deepEqual(validateTlcFilters({ ...EMPTY_TLC_FILTERS, ...fields }, options), {});
    assert.match(validateTlcFilters({ ...EMPTY_TLC_FILTERS, [prefix + "From"]: "2026-12-05", [prefix + "To"]: "2026-12-03" }, options)[prefix + "To"], /From must/);
    assert.match(validateTlcFilters({ ...EMPTY_TLC_FILTERS, [prefix + "To"]: "2026-02-30" }, options)[prefix + "To"], /valid date/);
  }
});
test("location validation respects province pairs and supports a city with All provinces", () => {
  assert.deepEqual(validateTlcFilters({ ...EMPTY_TLC_FILTERS, city: "Calamba" }, options), {});
  assert.deepEqual(validateTlcFilters({ ...EMPTY_TLC_FILTERS, province: "Laguna", city: "Calamba" }, options), {});
  assert.match(validateTlcFilters({ ...EMPTY_TLC_FILTERS, province: "Cavite", city: "Calamba" }, options).city, /valid for/);
  assert.ok(validateTlcFilters({ ...EMPTY_TLC_FILTERS, province: "Unknown" }, options).province);
});
test("query serialization keeps search and filters together without mutating shared defaults", () => {
  const filters = { ...EMPTY_TLC_FILTERS, species: "cat", visited: "Y", lkDateCreatedFrom: "2026-12-01" };
  const query = { page: 2, search: " Jeff ", filters };
  assert.deepEqual(tlcQueryParams(query), { ...filters, page: 3, search: "Jeff" });
  assert.equal(query.search, " Jeff "); assert.equal(EMPTY_TLC_FILTERS.species, "all");
  assert.match(tlcFilterSummary(filters), /Species: Cat.*Visited: Yes.*2026-12-01 to Any end/);
  assert.equal(tlcFilterSummary(EMPTY_TLC_FILTERS), "All permitted TLC submissions");
});

test("a previously applied location survives disappearing choices but new invalid pairs and dates do not", () => {
  const applied = { ...EMPTY_TLC_FILTERS, species: "dog", province: "Only Province", city: "Only City" };
  const emptyOptions = { provinces: [], cities: [], provinceCities: {} };
  assert.deepEqual(validateTlcFilters(applied, emptyOptions, applied), {});
  assert.deepEqual(validateTlcFilters({ ...applied, species: "cat" }, emptyOptions, applied), {});
  assert.deepEqual(validateTlcFilters({ ...EMPTY_TLC_FILTERS }, emptyOptions, applied), {});
  assert.ok(validateTlcFilters({ ...applied, city: "Unknown City" }, emptyOptions, applied).city);
  assert.ok(validateTlcFilters({ ...applied, province: "Unknown Province" }, emptyOptions, applied).province);
  assert.ok(validateTlcFilters({ ...applied, visitDateFrom: "2026-12-05", visitDateTo: "2026-12-03" }, emptyOptions, applied).visitDateTo);
});
