import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { FilterChip } from "@/components/site/FilterChip";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { playersQuery, resolvePublicLeagueSlug } from "@/lib/public-queries";
import { publicSearchSchema, withLeagueSearch } from "@/lib/public-search";

export const Route = createFileRoute("/jugadores")({
  validateSearch: publicSearchSchema,
  loaderDeps: ({ search: { liga } }) => ({ liga }),
  head: () => ({
    meta: [
      { title: "Jugadores · Liga de Básquetbol" },
      { name: "description", content: "Jugadores activos de la liga y el equipo en el que juegan." },
      { property: "og:title", content: "Jugadores · Liga de Básquetbol" },
      { property: "og:description", content: "Consulta los jugadores activos de cada equipo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context: { queryClient }, location }) => {
    const leagueSlug = await resolvePublicLeagueSlug(queryClient, location.searchStr);
    await queryClient.ensureQueryData(playersQuery(leagueSlug));
    return { leagueSlug };
  },
  errorComponent: ({ error }) => <PublicQueryError error={error} />,
  notFoundComponent: () => <PublicQueryError error="Página no encontrada" />,
  component: PlayersPage,
});

function PlayersPage() {
  const { leagueSlug } = Route.useLoaderData();
  const leagueSearch = withLeagueSearch(leagueSlug);
  const { data: players } = useSuspenseQuery(playersQuery(leagueSlug));
  const teams = [...new Map(players.filter((p) => p.team).map((p) => [p.team!.id, p.team!])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  );
  const [teamId, setTeamId] = useState<string | "all">("all");
  const list = (teamId === "all" ? players : players.filter((p) => p.team?.id === teamId))
    .slice()
    .sort((a, b) => (a.team?.name ?? "").localeCompare(b.team?.name ?? "", "es") || a.number - b.number);

  return (
    <PublicShell>
      <PageHero eyebrow="Temporada" title="Jugadores" description="Jugadores activos y el equipo al que pertenecen." />
      <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
        {players.length === 0 ? (
          <EmptyState title="No hay jugadores activos" />
        ) : (
          <>
            <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
              <FilterChip active={teamId === "all"} onClick={() => setTeamId("all")}>
                Todos
              </FilterChip>
              {teams.map((t) => (
                <FilterChip key={t.id} active={teamId === t.id} onClick={() => setTeamId(t.id)}>
                  {t.name}
                </FilterChip>
              ))}
            </div>
            <div className="overflow-hidden rounded-xl border bg-card shadow-card">
              <Table>
                <TableHeader>
                  <TableRow className="bg-navy hover:bg-navy">
                    <TableHead className="w-14 text-navy-foreground/70">No.</TableHead>
                    <TableHead className="text-navy-foreground/70">Jugador</TableHead>
                    <TableHead className="text-navy-foreground/70">Equipo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="scoreboard text-xl text-orange">{p.number}</TableCell>
                      <TableCell className="font-semibold text-navy">{p.name}</TableCell>
                      <TableCell>
                        {p.team ? (
                          <Link
                            to="/equipos/$teamId"
                            params={{ teamId: p.team.id }}
                            search={leagueSearch}
                            className="flex items-center gap-2 hover:text-orange"
                          >
                            <TeamBadge team={p.team} size="sm" /> {p.team.name}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">Sin equipo</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>
    </PublicShell>
  );
}
