import { queryOptions, type QueryClient } from "@tanstack/react-query";
import {
  getPlayerStatistics,
  getPublicLeagues,
  getPublicMatches,
  getPublicMatchStats,
  getPublicPlayers,
  getPublicTeams,
  getPublicTournaments,
  getStandingsView,
} from "./public-data.functions";

const staleTime = 30_000;

/**
 * Builds a league-scoped query options factory. The returned function accepts an
 * optional league slug and also carries the default options object so existing
 * `useSuspenseQuery(teamsQuery)` / `ensureQueryData(teamsQuery)` call sites keep
 * working until routes pass the slug explicitly.
 */
function leagueQueryFactory<TData>(key: string, fetch: (league?: string) => Promise<TData>) {
  const build = (league?: string) =>
    queryOptions({
      queryKey: ["public", key, league ?? ""] as const,
      queryFn: () => fetch(league),
      staleTime,
    });
  return Object.assign((league?: string) => build(league), build(undefined));
}

export const leaguesQuery = Object.assign(
  () =>
    queryOptions({
      queryKey: ["public", "leagues"] as const,
      queryFn: () => getPublicLeagues(),
      staleTime,
    }),
  queryOptions({
    queryKey: ["public", "leagues"] as const,
    queryFn: () => getPublicLeagues(),
    staleTime,
  }),
);

export const teamsQuery = leagueQueryFactory("teams", (league) =>
  getPublicTeams({ data: { league } }),
);
export const playersQuery = leagueQueryFactory("players", (league) =>
  getPublicPlayers({ data: { league } }),
);
export const matchesQuery = leagueQueryFactory("matches", (league) =>
  getPublicMatches({ data: { league } }),
);
export const playerStatsQuery = leagueQueryFactory("player-stats", (league) =>
  getPlayerStatistics({ data: { league } }),
);
export const standingsQuery = leagueQueryFactory("standings", (league) =>
  getStandingsView({ data: { league } }),
);
export const tournamentsQuery = leagueQueryFactory("tournaments", (league) =>
  getPublicTournaments({ data: { league } }),
);

export const matchStatsQuery = (league: string | undefined, matchId: string) =>
  queryOptions({
    queryKey: ["public", "match-stats", league ?? "", matchId] as const,
    queryFn: () => getPublicMatchStats({ data: { league, matchId } }),
    staleTime,
  });

/**
 * Reads the `liga` query param from a location.search string, validates it
 * against the public league list and falls back to the first league slug.
 */
export async function resolvePublicLeagueSlug(
  queryClient: QueryClient,
  searchStr: string,
): Promise<string | undefined> {
  const normalized = searchStr.startsWith("?") ? searchStr.slice(1) : searchStr;
  const requested =
    new URLSearchParams(normalized).get("liga")?.trim().toLowerCase() || undefined;
  const leagues = await queryClient.ensureQueryData(leaguesQuery());
  if (leagues.length === 0) return undefined;
  if (requested && leagues.some((league) => league.slug === requested)) return requested;
  return leagues[0]?.slug;
}
