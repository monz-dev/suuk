import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { FilterChip } from "@/components/site/FilterChip";
import { GameCard } from "@/components/site/GameCard";
import { MatchStatsDialog } from "@/components/site/MatchStatsDialog";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { formatLongDate, type PublicMatch } from "@/lib/public-data";
import { matchesQuery, resolvePublicLeagueSlug } from "@/lib/public-queries";
import { publicSearchSchema } from "@/lib/public-search";

export const Route = createFileRoute("/resultados")({
  validateSearch: publicSearchSchema,
  loaderDeps: ({ search: { liga } }) => ({ liga }),
  head: () => ({
    meta: [
      { title: "Resultados · Liga de Básquetbol" },
      { name: "description", content: "Marcadores finales de cada jornada de la liga." },
      { property: "og:title", content: "Resultados · Liga de Básquetbol" },
      { property: "og:description", content: "Consulta los marcadores de todos los partidos jugados en la temporada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context: { queryClient }, location }) => {
    const leagueSlug = await resolvePublicLeagueSlug(queryClient, location.searchStr);
    await queryClient.ensureQueryData(matchesQuery(leagueSlug));
    return { leagueSlug };
  },
  errorComponent: ({ error }) => <PublicQueryError error={error} />,
  notFoundComponent: () => <PublicQueryError error="Página no encontrada" />,
  component: ResultsPage,
});

function ResultsPage() {
  const { leagueSlug } = Route.useLoaderData();
  const { data: matches } = useSuspenseQuery(matchesQuery(leagueSlug));
  const finished = matches.filter((g) => g.status === "final");
  // Agrupa por jornada cuando existe; si el partido no tiene jornada, por fecha.
  const keyOf = (g: (typeof finished)[number]) => (g.round !== null ? `j${g.round}` : `d${g.date}`);
  const groups = [...new Map(finished.map((g) => [keyOf(g), g])).entries()]
    .map(([key, g]) => ({
      key,
      label: g.round !== null ? `Jornada ${g.round}` : formatLongDate(g.date),
      date: g.date,
      round: g.round,
    }))
    .sort((a, b) => {
      if (a.round !== null && b.round !== null) return b.round - a.round;
      if (a.round !== null) return -1;
      if (b.round !== null) return 1;
      return b.date.localeCompare(a.date);
    });
  const [selected, setSelected] = useState<string>("all");
  const [selectedGame, setSelectedGame] = useState<PublicMatch | null>(null);

  return (
    <PublicShell>
      <PageHero eyebrow="Temporada" title="Resultados" description="Marcadores de todos los partidos terminados." />
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        {finished.length === 0 ? (
          <EmptyState title="Aún no hay partidos terminados">Los marcadores aparecerán aquí cuando el árbitro cierre cada partido.</EmptyState>
        ) : (
          <>
            <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
              <FilterChip active={selected === "all"} onClick={() => setSelected("all")}>
                Todas
              </FilterChip>
              {groups.map((g) => (
                <FilterChip key={g.key} active={selected === g.key} onClick={() => setSelected(g.key)}>
                  {g.label}
                </FilterChip>
              ))}
            </div>
            <div className="space-y-12">
              {groups
                .filter((g) => selected === "all" || g.key === selected)
                .map((group) => (
                  <section key={group.key}>
                    <h2 className="mb-4 flex items-center gap-3 text-2xl font-extrabold uppercase text-navy">
                      <span className="h-6 w-1.5 rounded-full bg-orange" /> {group.label}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {finished
                        .filter((g) => keyOf(g) === group.key)
                        .map((g) => (
                          <GameCard
                            key={g.id}
                            game={g}
                            onSelect={g.status === "final" ? () => setSelectedGame(g) : undefined}
                          />
                        ))}
                    </div>
                  </section>
                ))}
            </div>
          </>
        )}
      </div>
      <MatchStatsDialog
        game={selectedGame}
        leagueSlug={leagueSlug}
        onClose={() => setSelectedGame(null)}
      />
    </PublicShell>
  );
}
