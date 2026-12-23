import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Shirt, UserRound } from "lucide-react";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { GameCard } from "@/components/site/GameCard";
import { MatchStatsDialog } from "@/components/site/MatchStatsDialog";
import { PublicShell } from "@/components/site/PublicShell";
import { SectionHeading } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { teamRecord, type PublicMatch } from "@/lib/public-data";
import {
  matchesQuery,
  playersQuery,
  playerStatsQuery,
  resolvePublicLeagueSlug,
  teamsQuery,
} from "@/lib/public-queries";
import { publicSearchSchema, withLeagueSearch } from "@/lib/public-search";

export const Route = createFileRoute("/equipos/$teamId")({
  validateSearch: publicSearchSchema,
  loaderDeps: ({ search: { liga } }) => ({ liga }),
  loader: async ({ params, location, context: { queryClient } }) => {
    const leagueSlug = await resolvePublicLeagueSlug(queryClient, location.searchStr);
    const [teams] = await Promise.all([
      queryClient.ensureQueryData(teamsQuery(leagueSlug)),
      queryClient.ensureQueryData(playersQuery(leagueSlug)),
      queryClient.ensureQueryData(matchesQuery(leagueSlug)),
      queryClient.ensureQueryData(playerStatsQuery(leagueSlug)),
    ]);
    const team = teams.find((t) => t.id === params.teamId);
    if (!team) throw notFound();
    return { teamName: team.name, leagueSlug };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.teamName} · Liga de Básquetbol` },
          { name: "description", content: `Plantilla, récord y partidos de ${loaderData.teamName} en la liga.` },
          { property: "og:title", content: `${loaderData.teamName} · Liga de Básquetbol` },
          { property: "og:description", content: `Plantilla, récord y partidos de ${loaderData.teamName}.` },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Equipo no disponible · Liga de Básquetbol" }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: ({ error }) => <PublicQueryError error={error} />,
  notFoundComponent: TeamNotFound,
  component: TeamPage,
});

function TeamNotFound() {
  const { liga } = Route.useSearch();
  return (
    <PublicShell>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl font-extrabold uppercase text-navy">Equipo no encontrado</h1>
        <Link
          to="/equipos"
          search={withLeagueSearch(liga)}
          className="mt-6 inline-block font-semibold text-orange hover:underline"
        >
          Ver todos los equipos
        </Link>
      </div>
    </PublicShell>
  );
}

function TeamPage() {
  const { teamId } = Route.useParams();
  const { leagueSlug } = Route.useLoaderData();
  const leagueSearch = withLeagueSearch(leagueSlug);
  const { data: teams } = useSuspenseQuery(teamsQuery(leagueSlug));
  const { data: players } = useSuspenseQuery(playersQuery(leagueSlug));
  const { data: matches } = useSuspenseQuery(matchesQuery(leagueSlug));
  const { data: stats } = useSuspenseQuery(playerStatsQuery(leagueSlug));
  const team = teams.find((t) => t.id === teamId)!;
  const roster = players.filter((p) => p.team?.id === team.id).sort((a, b) => a.number - b.number);
  const rec = teamRecord(team.id, matches);
  const teamGames = matches.filter((g) => g.home?.id === team.id || g.away?.id === team.id);
  const [selectedGame, setSelectedGame] = useState<PublicMatch | null>(null);

  // Suma las filas del jugador con este equipo (puede haber varias, una por torneo).
  const statFor = (playerId: string) => {
    const rows = stats.filter((s) => s.playerId === playerId && s.teamId === team.id);
    const games = rows.reduce((n, r) => n + r.gamesPlayed, 0);
    const points = rows.reduce((n, r) => n + r.totalPoints, 0);
    const threes = rows.reduce((n, r) => n + r.threePointers, 0);
    const fouls = rows.reduce((n, r) => n + r.personalFouls, 0);
    return { games, points, threes, fouls };
  };

  return (
    <PublicShell>
      <section className="court-lines bg-gradient-navy text-navy-foreground">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14">
          <Link
            to="/equipos"
            search={leagueSearch}
            className="inline-flex items-center gap-1.5 text-sm text-navy-foreground/70 hover:text-orange"
          >
            <ArrowLeft className="size-4" /> Equipos
          </Link>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-center">
            <TeamBadge team={team} size="xl" />
            <div className="flex-1">
              {team.uniformColor && (
                <p className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-[0.25em] text-orange">
                  <Shirt className="size-4" /> Uniforme {team.uniformColor}
                </p>
              )}
              <h1 className="text-5xl font-extrabold uppercase leading-none md:text-6xl">{team.name}</h1>
              {team.coach && (
                <p className="mt-2 flex items-center gap-1.5 text-navy-foreground/75">
                  <UserRound className="size-4 text-orange" /> Entrenador: {team.coach}
                </p>
              )}
            </div>
            <dl className="grid grid-cols-3 gap-6">
              {[
                { label: "JJ", value: rec.played },
                { label: "Récord", value: `${rec.wins}-${rec.losses}` },
                { label: "Dif", value: rec.diff > 0 ? `+${rec.diff}` : rec.diff },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="font-display text-xs font-semibold uppercase tracking-widest text-navy-foreground/60">{s.label}</dt>
                  <dd className="scoreboard text-4xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 md:px-6">
        <section>
          <SectionHeading eyebrow="Plantilla" title="Jugadores" />
          {roster.length === 0 ? (
            <EmptyState title="Sin jugadores activos" />
          ) : (
            <div className="overflow-hidden rounded-xl border bg-card shadow-card">
              <Table>
                <TableHeader>
                  <TableRow className="bg-navy hover:bg-navy">
                    <TableHead className="w-14 text-navy-foreground/70">No.</TableHead>
                    <TableHead className="text-navy-foreground/70">Jugador</TableHead>
                    <TableHead className="text-center text-navy-foreground/70">JJ</TableHead>
                    <TableHead className="text-center text-navy-foreground/70">Pts</TableHead>
                    <TableHead className="text-center text-navy-foreground/70">PPJ</TableHead>
                    <TableHead className="hidden text-center text-navy-foreground/70 sm:table-cell">Triples</TableHead>
                    <TableHead className="hidden text-center text-navy-foreground/70 sm:table-cell">Faltas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roster.map((p) => {
                    const s = statFor(p.id);
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="scoreboard text-xl text-orange">{p.number}</TableCell>
                        <TableCell className="font-semibold text-navy">{p.name}</TableCell>
                        <TableCell className="text-center tabular-nums">{s.games}</TableCell>
                        <TableCell className="text-center tabular-nums">{s.points}</TableCell>
                        <TableCell className="text-center tabular-nums">{s.games ? (s.points / s.games).toFixed(1) : "–"}</TableCell>
                        <TableCell className="hidden text-center tabular-nums sm:table-cell">{s.threes}</TableCell>
                        <TableCell className="hidden text-center tabular-nums sm:table-cell">{s.fouls}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        <section>
          <SectionHeading eyebrow="Temporada" title="Partidos" />
          {teamGames.length === 0 ? (
            <EmptyState title="Sin partidos registrados" />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {teamGames.map((g) => (
                <GameCard
                  key={g.id}
                  game={g}
                  onSelect={g.status === "final" ? () => setSelectedGame(g) : undefined}
                />
              ))}
            </div>
          )}
        </section>
      </div>
      <MatchStatsDialog
        game={selectedGame}
        leagueSlug={leagueSlug}
        onClose={() => setSelectedGame(null)}
      />
    </PublicShell>
  );
}
