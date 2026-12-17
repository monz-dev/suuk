/** Search params shared by every public route. */
export interface PublicSearch {
  liga?: string;
}

/**
 * TanStack Router `validateSearch` for public pages. Normalizes `?liga=` to a
 * trimmed, lowercase slug and drops empty or non-string values.
 */
export function publicSearchSchema(search: Record<string, unknown>): PublicSearch {
  const raw = search["liga"];
  if (typeof raw !== "string") return {};
  const normalized = raw.trim().toLowerCase();
  return normalized ? { liga: normalized } : {};
}

/**
 * Search updater that keeps the current query params and writes the active
 * league slug. Used by header, footer and in-page links so the selected league
 * survives every public navigation.
 */
export function withLeagueSearch(slug: string | undefined) {
  return (prev: PublicSearch): PublicSearch => (slug ? { ...prev, liga: slug } : prev);
}
