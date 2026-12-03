export function readListingSearch(query) {
  const { sort = "newest", category = "", location = "", intent = "", q = "", section = "" } = query;
  if ([sort, category, location, intent, q, section].some((value) =>
    typeof value !== "string" || value.length > 200
  )) {
    return null;
  }

  return {
    sortParam: sort.trim(),
    category: category.trim(),
    location: location.trim(),
    intent: intent.trim(),
    section: section.trim(),
    searchText: q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  };
}
