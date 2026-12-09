import test from "node:test";
import assert from "node:assert/strict";
import { parseTlcOverview } from "../src/utils/tlcOverview.js";
import { TLC_HEADERS } from "../src/utils/tlcSync.js";

const sample = () => Object.fromEntries(["pet_owners", "pet_dealers", "adult_dogs", "adult_cats", "recruited", "wip"].map(key =>
  [key, { value: null, availability: "unverified", description: "Source required." }]));

test("a verified zero stays zero and an unverified metric stays null", () => {
  const metrics = sample(); metrics.pet_dealers = { value: 0, availability: "available", description: "Dealer IDs." };
  assert.equal(parseTlcOverview(metrics).pet_dealers.value, 0);
  assert.equal(parseTlcOverview(metrics).adult_dogs.value, null);
});

test("invalid metric payloads cannot display false counts", () => {
  for (const value of [undefined, {}, { ...sample(), adult_dogs: { value: 3, availability: "unverified", description: "Combined source." } },
    { ...sample(), recruited: { value: -1, availability: "available", description: "Invalid." } }]) {
    assert.throws(() => parseTlcOverview(value));
  }
});

test("the data headers plus Actions are in the agreed fourteen-column order", () => {
  assert.deepEqual([...TLC_HEADERS.map(([, label]) => label), "Actions"], ["Pet Owner Name", "Dealer Name", "Province", "City or Municipality", "Barangay", "Street", "Contact No.", "Adult Dogs", "Puppy Dogs", "Dog Food", "Adult Cats", "Kitten Cats", "Cat Food", "Actions"]);
});
