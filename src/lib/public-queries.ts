import { queryOptions } from "@tanstack/react-query";
import {
  getPlayerStatistics,
  getPublicMatches,
  getPublicPlayers,
  getPublicTeams,
  getPublicTournaments,
  getStandingsView,
} from "./public-data.functions";

const staleTime = 30_000;

export const teamsQuery = queryOptions({ queryKey: ["public", "teams"], queryFn: () => getPublicTeams(), staleTime });
export const playersQuery = queryOptions({ queryKey: ["public", "players"], queryFn: () => getPublicPlayers(), staleTime });
export const matchesQuery = queryOptions({ queryKey: ["public", "matches"], queryFn: () => getPublicMatches(), staleTime });
export const playerStatsQuery = queryOptions({
  queryKey: ["public", "player-stats"],
  queryFn: () => getPlayerStatistics(),
  staleTime,
});
export const standingsQuery = queryOptions({ queryKey: ["public", "standings"], queryFn: () => getStandingsView(), staleTime });
export const tournamentsQuery = queryOptions({
  queryKey: ["public", "tournaments"],
  queryFn: () => getPublicTournaments(),
  staleTime,
});
