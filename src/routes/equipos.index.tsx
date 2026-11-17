import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Shirt, UserRound } from "lucide-react";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { teamRecord } from "@/lib/public-data";
import { matchesQuery, playersQuery, teamsQuery } from "@/lib/public-queries";

export const Route = createFileRoute("/equipos/")({
  head: () => ({
    meta: [
      { title: "Equipos · Liga Municipal de Básquetbol Camargo" },
      { name: "description", content: "Conoce a los equipos, entrenadores y plantillas de la Liga Municipal de Básquetbol Camargo." },
      { property: "og:title", content: "Equipos · Liga Camargo" },
      { property: "og:description", content: "Equipos, entrenadores y plantillas de la temporada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.ensureQueryData(teamsQuery),
      queryClient.ensureQueryData(playersQuery),
      queryClient.ensureQueryData(matchesQuery),
    ]);
  },
  errorComponent: ({ error }) => <PublicQueryError error={error} />,
  notFoundComponent: () => <PublicQueryError error="Página no encontrada" />,
  component: TeamsPage,
});

function TeamsPage() {
  const { data: teams } = useSuspenseQuery(teamsQuery);
  const { data: players } = useSuspenseQuery(playersQuery);
  const { data: matches } = useSuspenseQuery(matchesQuery);

  return (
    <PublicShell>
      <PageHero eyebrow="Temporada 2026" title="Equipos" description="Los clubes que compiten por el campeonato municipal." />
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        {teams.length === 0 ? (
          <EmptyState title="No hay equipos activos" />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {teams.map((team) => {
              const rec = teamRecord(team.id, matches);
              const rosterSize = players.filter((p) => p.team?.id === team.id).length;
              return (
                <Link
                  key={team.id}
                  to="/equipos/$teamId"
                  params={{ teamId: team.id }}
                  className="group overflow-hidden rounded-xl border bg-card shadow-card transition-all hover:-translate-y-1 hover:border-orange"
                >
                  <div className="court-lines flex items-center justify-between bg-gradient-navy p-5">
                    <TeamBadge team={team} size="lg" />
                    <span className="text-right font-display text-xs font-semibold uppercase tracking-widest text-navy-foreground/60">
                      <span className="scoreboard block text-4xl text-navy-foreground/80">{rosterSize}</span>
                      Jugadores
                    </span>
                  </div>
                  <div className="p-5">
                    <h2 className="text-2xl font-extrabold uppercase text-navy">{team.name}</h2>
                    {team.coach && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <UserRound className="size-3.5 text-orange" /> {team.coach}
                      </p>
                    )}
                    {team.uniformColor && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Shirt className="size-3.5 text-orange" /> Uniforme {team.uniformColor}
                      </p>
                    )}
                    <div className="mt-4 flex items-center justify-between border-t pt-4">
                      <span className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Récord <span className="ml-1 text-lg text-navy">{rec.wins}-{rec.losses}</span>
                      </span>
                      <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-orange" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
