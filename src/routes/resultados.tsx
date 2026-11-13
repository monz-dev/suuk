import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { GameCard } from "@/components/site/GameCard";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { games } from "@/lib/league-data";
import { FilterChip } from "@/components/site/FilterChip";

export const Route = createFileRoute("/resultados")({
  head: () => ({
    meta: [
      { title: "Resultados · Liga Municipal de Básquetbol Camargo" },
      { name: "description", content: "Marcadores finales de cada jornada de la Liga Municipal de Básquetbol Camargo." },
      { property: "og:title", content: "Resultados · Liga Camargo" },
      { property: "og:description", content: "Consulta los marcadores de todos los partidos jugados en la temporada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const played = games.filter((g) => g.status !== "programado");
  const rounds = [...new Set(played.map((g) => g.round))].sort((a, b) => b - a);
  const [round, setRound] = useState<number | "all">("all");
  const list = round === "all" ? played : played.filter((g) => g.round === round);
  const grouped = rounds
    .filter((r) => round === "all" || r === round)
    .map((r) => ({ round: r, items: list.filter((g) => g.round === r) }));

  return (
    <PublicShell>
      <PageHero eyebrow="Temporada 2026" title="Resultados" description="Marcadores de todos los partidos disputados, jornada por jornada." />
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          <FilterChip active={round === "all"} onClick={() => setRound("all")}>
            Todas
          </FilterChip>
          {rounds.map((r) => (
            <FilterChip key={r} active={round === r} onClick={() => setRound(r)}>
              Jornada {r}
            </FilterChip>
          ))}
        </div>
        <div className="space-y-12">
          {grouped.map((group) => (
            <section key={group.round}>
              <h2 className="mb-4 flex items-center gap-3 text-2xl font-extrabold uppercase text-navy">
                <span className="h-6 w-1.5 rounded-full bg-orange" /> Jornada {group.round}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {group.items.map((g) => (
                  <GameCard key={g.id} game={g} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

