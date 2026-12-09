export const TLC_METRIC_KEYS = ["pet_owners", "pet_dealers", "adult_dogs", "adult_cats", "recruited", "wip"];

export function parseTlcOverview(overview) {
  if (!overview || !TLC_METRIC_KEYS.every(key => {
    const metric = overview[key];
    return metric && typeof metric.description === "string" &&
      (metric.availability === "available" && Number.isSafeInteger(metric.value) && metric.value >= 0 ||
        metric.availability === "unverified" && metric.value === null);
  })) throw new Error("Could not confirm TLC overview metrics.");
  return overview;
}
