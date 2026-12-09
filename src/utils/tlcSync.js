export const TLC_HEADERS = [
  ["pet_owner_name", "Pet Owner Name"], ["dealer_name", "Dealer Name"],
  ["province", "Province"], ["city", "City or Municipality"], ["barangay", "Barangay"],
  ["street", "Street"], ["contact_no", "Contact No."],
  ["adult_dogs", "Adult Dogs"], ["puppy_dogs", "Puppy Dogs"], ["dog_food_used", "Dog Food"],
  ["adult_cats", "Adult Cats"], ["kitten_cats", "Kitten Cats"], ["cat_food_used", "Cat Food"],
];
export const EMPTY_TLC_COUNTS = { created: 0, updated: 0, unchanged: 0, failed: 0, coalesced: 0 };

export function parseTlcBatch(response, previous = 0) {
  const data = response?.data;
  const integer = value => Number.isSafeInteger(value) && value >= 0;
  if (response?.success !== true || !data || !Object.keys(EMPTY_TLC_COUNTS).every(key => integer(data[key])) ||
      !integer(data.last_id) || !integer(data.through_id) || data.last_id < previous || data.last_id > data.through_id ||
      typeof data.done !== "boolean" || (!data.done && data.last_id <= previous) ||
      !/^[a-f0-9]{64}$/.test(data.mapping_revision) || !/^[a-f0-9]{64}$/.test(data.scope_revision) ||
      !/^[a-f0-9]{24}$/.test(data.run_reference) || !Array.isArray(data.failures) || data.failures.length !== data.failed) {
    throw new Error("Could not confirm TLC sync progress. Start a new sync to retry safely.");
  }
  return data;
}

export function tlcOutcome(counts) {
  return counts.failed ? (counts.created + counts.updated + counts.unchanged ? "partial" : "failed") : "complete";
}
