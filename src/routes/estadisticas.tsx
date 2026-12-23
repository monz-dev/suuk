import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { FilterChip } from "@/components/site/FilterChip";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero, SectionHeading } from "@/components/site/SectionHeading";
import { StandingsTable } from "@/components/site/StandingsTable";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  leaders,
  publicStatLabels,
  standingsFor,
  statsFor,
  tournamentOptions,
  type PublicStatKey,
} from "@/lib/public-data";
import {
  playersQuery,
  playerStatsQuery,
  resolvePublicLeagueSlug,
  standingsQuery,
  teamsQuery,
  tournamentsQuery,
} from "@/lib/public-queries";
import { publicSearchSchema } from "@/lib/public-search";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/estadisticas")({
  validateSearch: publicSearchSchema,
  loaderDeps: ({ search: { liga } }) => ({ liga }),
  head: () => ({
    meta: [
      { title: "Estadísticas · Liga de Básquetbol" },
      { name: "description", content: "Líderes en puntos, triples, dobles, tiros libres y faltas, además de la tabla general." },
      { property: "og:title", content: "Estadísticas · Liga de Básquetbol" },
      { property: "og:description", content: "Líderes individuales y tabla general de la temporada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context: { queryClient }, location }) => {
    const leagueSlug = await resolvePublicLeagueSlug(queryClient, location.searchStr);
    await Promise.all([
      queryClient.ensureQueryData(playerStatsQuery(leagueSlug)),
      queryClient.ensureQueryData(standingsQuery(leagueSlug)),
      queryClient.ensureQueryData(teamsQuery(leagueSlug)),
      queryClient.ensureQueryData(playersQuery(leagueSlug)),
      queryClient.ensureQueryData(tournamentsQuery(leagueSlug)),
    ]);
    return { leagueSlug };
  },
  errorComponent: ({ error }) => <PublicQueryError error={error} />,
  notFoundComponent: () => <PublicQueryError error="Página no encontrada" />,
  component: StatsPage,
});

const statKeys = Object.keys(publicStatLabels) as PublicStatKey[];

function StatsPage() {
  const { leagueSlug } = Route.useLoaderData();
  const { data: stats } = useSuspenseQuery(playerStatsQuery(leagueSlug));
  const { data: standings } = useSuspenseQuery(standingsQuery(leagueSlug));
  const { data: teams } = useSuspenseQuery(teamsQuery(leagueSlug));
  const { data: players } = useSuspenseQuery(playersQuery(leagueSlug));
  const { data: tournaments } = useSuspenseQuery(tournamentsQuery(leagueSlug));

  const options = tournamentOptions(standings, stats);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const tournamentId = picked ?? options[0]?.id;
  const [stat, setStat] = useState<PublicStatKey>("totalPoints");

  const rows = statsFor(tournamentId, stats);
  const top = leaders(rows, stat, 10, "total");
  const top3 = top.slice(0, 3);
  const tableRows = standingsFor(tournamentId, standings, teams);
  const tournament = tournaments.find((t) => t.id === tournamentId);
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const numberById = new Map(players.map((p) => [p.id, p.number]));

  return (
    <PublicShell>
      <PageHero eyebrow="Temporada" title="Estadísticas" description="Líderes individuales por juego y tabla general de la liga." />
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 md:px-6">
        {options.length > 1 && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
            {options.map((o) => (
              <FilterChip key={o.id} active={tournamentId === o.id} onClick={() => setPicked(o.id)}>
                {o.name}
              </FilterChip>
            ))}
          </div>
        )}

        <section>
          <SectionHeading eyebrow="Jugadores" title="Líderes" />
          {rows.length === 0 ? (
            <EmptyState title="Sin estadísticas todavía">
              Aparecerán cuando los árbitros registren jugadores y anotaciones en los partidos.
            </EmptyState>
          ) : (
            <>
              <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
                {statKeys.map((k) => (
                  <FilterChip key={k} active={stat === k} onClick={() => setStat(k)}>
                    {publicStatLabels[k].label}
                  </FilterChip>
                ))}
              </div>

              <div className="mb-8 grid gap-4 md:grid-cols-3">
                {top3.map((l, i) => {
                  const team = l.row.teamId ? teamById.get(l.row.teamId) : undefined;
                  const num = numberById.get(l.row.playerId);
                  return (
                    <div
                      key={`${l.row.playerId}-${l.row.teamId}`}
                      className={cn(
                        "relative overflow-hidden rounded-xl p-6 shadow-card",
                        i === 0 ? "court-lines bg-gradient-navy text-navy-foreground" : "border bg-card",
                      )}
                    >
                      <span className={cn("scoreboard absolute right-4 top-3 text-6xl", i === 0 ? "text-orange/40" : "text-muted")}>
                        {i + 1}
                      </span>
                      {team && <TeamBadge team={team} size="lg" />}
                      <p className={cn("mt-4 text-xl font-bold", i === 0 ? "" : "text-navy")}>{l.row.playerName}</p>
                      <p className={cn("text-sm", i === 0 ? "text-navy-foreground/70" : "text-muted-foreground")}>
                        {num !== undefined ? `#${num} · ` : ""}
                        {l.row.teamName}
                      </p>
                      <p className="mt-4 flex items-baseline gap-2">
                        <span className={cn("scoreboard text-5xl", i === 0 ? "text-orange" : "text-navy")}>{l.perGame.toFixed(1)}</span>
                        <span
                          className={cn(
                            "font-display text-sm font-semibold uppercase",
                            i === 0 ? "text-navy-foreground/70" : "text-muted-foreground",
                          )}
                        >
                          {publicStatLabels[stat].short}
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="overflow-hidden rounded-xl border bg-card shadow-card">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-navy hover:bg-navy">
                      <TableHead className="w-10 text-navy-foreground/70">#</TableHead>
                      <TableHead className="text-navy-foreground/70">Jugador</TableHead>
                      <TableHead className="hidden text-navy-foreground/70 sm:table-cell">Equipo</TableHead>
                      <TableHead className="text-center text-navy-foreground/70">JJ</TableHead>
                      <TableHead className="text-center text-navy-foreground/70">
                        {publicStatLabels[stat].short}
                      </TableHead>
                      <TableHead className="text-center font-bold text-orange">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {top.map((l, i) => {
                      const team = l.row.teamId ? teamById.get(l.row.teamId) : undefined;
                      const num = numberById.get(l.row.playerId);
                      return (
                        <TableRow key={`${l.row.playerId}-${l.row.teamId}`}>
                          <TableCell className="scoreboard text-muted-foreground">{i + 1}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              {team && <TeamBadge team={team} size="sm" className="sm:hidden" />}
                              <div>
                                <p className="font-semibold text-navy">{l.row.playerName}</p>
                                {num !== undefined && <p className="text-xs text-muted-foreground">#{num}</p>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <span className="flex items-center gap-2">
                              {team && <TeamBadge team={team} size="sm" />} {l.row.teamName}
                            </span>
                          </TableCell>
                          <TableCell className="text-center tabular-nums">{l.row.gamesPlayed}</TableCell>
                          <TableCell className="text-center tabular-nums">{l.perGame.toFixed(1)}</TableCell>
                          <TableCell className="scoreboard text-center text-xl text-navy">{l.total}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </section>

        <section>
          <SectionHeading eyebrow={tournament?.name ?? "Clasificación"} title="Tabla general" />
          {tableRows.length ? (
            <StandingsTable
              rows={tableRows}
              footnote={tournament ? `Victoria = ${tournament.pointsWin} pts · Derrota = ${tournament.pointsLoss} pt` : null}
            />
          ) : (
            <EmptyState title="Clasificación sin datos">Aparecerá cuando haya equipos inscritos en un torneo activo.</EmptyState>
          )}
        </section>
      </div>
    </PublicShell>
  );
}
