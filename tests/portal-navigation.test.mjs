import test from "node:test";
import assert from "node:assert/strict";
import { parsePortalNavigation, defaultPortalRoute } from "../src/utils/portalNavigation.js";
const nav = overrides => ({ allowed_lk_products: ["Hogs/AH", "SGF/PET"], tlc_allowed: true, profile_product: "Hogs/AH", access_revision: "a".repeat(64), ...overrides });
test("saved allowed products determine routes without fabricating profile access", () => {
  assert.equal(defaultPortalRoute(nav({ profile_product: "SGF/PET" })), "/gamefowl");
  assert.equal(defaultPortalRoute(nav({ allowed_lk_products: ["SGF/PET"] })), "/gamefowl");
  assert.equal(defaultPortalRoute(nav({ allowed_lk_products: [] })), "/tlc");
  assert.equal(defaultPortalRoute(nav({ allowed_lk_products: [], tlc_allowed: false })), "/forms");
});
test("unverified or malformed navigation cannot expose products", () => {
  for (const data of [nav({ allowed_lk_products: ["ALL"] }), nav({ allowed_lk_products: ["Hogs/AH", "Hogs/AH"] }), nav({ access_revision: "old" }), nav({ tlc_allowed: 1 })]) assert.throws(() => parsePortalNavigation({ success: true, data }));
  assert.throws(() => parsePortalNavigation({ success: false, data: nav() }));
  assert.deepEqual(parsePortalNavigation({ success: true, data: nav() }), nav());
});
