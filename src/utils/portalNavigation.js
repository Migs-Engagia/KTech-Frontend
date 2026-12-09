export const LK_PRODUCTS = ["Hogs/AH", "SGF/PET"];
export const LK_ROUTES = { "Hogs/AH": "/hogs", "SGF/PET": "/gamefowl" };
export function parsePortalNavigation(response) {
  const data = response?.data;
  if (response?.success !== true || !data || !Array.isArray(data.allowed_lk_products) ||
      data.allowed_lk_products.some(line => !LK_PRODUCTS.includes(line)) || new Set(data.allowed_lk_products).size !== data.allowed_lk_products.length ||
      typeof data.tlc_allowed !== "boolean" || !/^[a-f0-9]{64}$/.test(data.access_revision)) throw new Error("Could not verify Portal access.");
  return data;
}
export function defaultPortalRoute(access) {
  const products = access.allowed_lk_products;
  const line = products.includes(access.profile_product) ? access.profile_product : LK_PRODUCTS.find(product => products.includes(product));
  return line ? LK_ROUTES[line] : access.tlc_allowed ? "/tlc" : "/forms";
}
