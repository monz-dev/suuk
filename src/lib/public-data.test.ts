import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { leaders, mapStatus, teamRecord, type PlayerStatRow, type PublicLeague, type PublicMatch } from "./public-data";
import {
  leaguesQuery,
  matchesQuery,
  playersQuery,
  playerStatsQuery,
  resolvePublicLeagueSlug,
  standingsQuery,
  teamsQuery,
  tournamentsQuery,
} from "./public-queries";

const team = (id: string) => ({ id, name: id, coach: null, logoUrl: null, uniformColor: null, short: id, hue: 0 });
const match = (over: Partial<PublicMatch>): PublicMatch => ({
  id: "m",
  tournamentId: null,
  round: null,
  date: "2026-11-01",
  time: "19:00",
  venue: "Cancha",
  status: "final",
  home: team("a"),
  away: team("b"),
  homeScore: 0,
  awayScore: 0,
  ...over,
});

describe("public data rules", () => {
  it("maps database statuses to public labels", () => {
    expect(mapStatus("scheduled")).toBe("programado");
    expect(mapStatus("live")).toBe("en_vivo");
    expect(mapStatus("finished")).toBe("final");
  });

  it("counts only finished games in a team's record", () => {
    const rec = teamRecord("a", [
      match({ id: "1", homeScore: 70, awayScore: 60 }),
      match({ id: "2", home: team("b"), away: team("a"), homeScore: 80, awayScore: 75 }),
      match({ id: "3", status: "en_vivo", homeScore: 10, awayScore: 0 }),
    ]);
    expect(rec).toEqual({ played: 2, wins: 1, losses: 1, pointsFor: 145, pointsAgainst: 140, diff: 5 });
  });

  it("ranks leaders by per-game average", () => {
    const row = (playerId: string, gamesPlayed: number, totalPoints: number): PlayerStatRow => ({
      playerId, playerName: playerId, teamId: "a", teamName: "a", tournamentId: null, gamesPlayed, gamesWon: 0,
      gamesLost: 0, totalPoints, threePointers: 0, twoPointers: 0, freeThrows: 0, personalFouls: 0, technicalFouls: 0,
    });
    const top = leaders([row("x", 4, 40), row("y", 1, 15)], "totalPoints");
    expect(top.map((l) => l.row.playerId)).toEqual(["y", "x"]);
  });
});

const leagues: PublicLeague[] = [
  { id: "l1", slug: "camargo", name: "Liga Camargo", shortName: "Liga Camargo", city: "Camargo" },
  { id: "l2", slug: "delicias", name: "Liga Delicias", shortName: null, city: null },
];

function clientWithLeagues(data: PublicLeague[] = leagues) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(leaguesQuery().queryKey, data);
  return queryClient;
}

describe("public league scoping", () => {
  it("includes the league slug in every scoped query key", () => {
    expect(teamsQuery("camargo").queryKey).toEqual(["public", "teams", "camargo"]);
    expect(playersQuery("camargo").queryKey).toEqual(["public", "players", "camargo"]);
    expect(matchesQuery("camargo").queryKey).toEqual(["public", "matches", "camargo"]);
    expect(playerStatsQuery("camargo").queryKey).toEqual(["public", "player-stats", "camargo"]);
    expect(standingsQuery("camargo").queryKey).toEqual(["public", "standings", "camargo"]);
    expect(tournamentsQuery("camargo").queryKey).toEqual(["public", "tournaments", "camargo"]);
    expect(teamsQuery().queryKey).toEqual(["public", "teams", ""]);
    expect(teamsQuery.queryKey).toEqual(["public", "teams", ""]);
    expect(leaguesQuery().queryKey).toEqual(["public", "leagues"]);
  });

  it("prefers a valid liga search param over the first league", async () => {
    const queryClient = clientWithLeagues();
    await expect(resolvePublicLeagueSlug(queryClient, "?liga=delicias")).resolves.toBe("delicias");
    await expect(resolvePublicLeagueSlug(queryClient, "liga=camargo&foo=1")).resolves.toBe("camargo");
  });

  it("falls back to the first league for missing or unknown slugs", async () => {
    const queryClient = clientWithLeagues();
    await expect(resolvePublicLeagueSlug(queryClient, "")).resolves.toBe("camargo");
    await expect(resolvePublicLeagueSlug(queryClient, "?liga=desconocida")).resolves.toBe("camargo");
  });

  it("returns undefined when no leagues exist", async () => {
    const queryClient = clientWithLeagues([]);
    await expect(resolvePublicLeagueSlug(queryClient, "?liga=camargo")).resolves.toBeUndefined();
  });
});
