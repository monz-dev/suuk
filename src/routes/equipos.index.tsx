import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, UserRound } from "lucide-react";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { getStandings } from "@/lib/league-data";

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
  component: TeamsPage,
});

function TeamsPage() {
  const standings = getStandings();
  return (
    <PublicShell>
      <PageHero eyebrow="Temporada 2026" title="Equipos" description="Los clubes que compiten por el campeonato municipal." />
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-10 sm:grid-cols-2 md:px-6 lg:grid-cols-4">
        {standings.map((row, i) => (
          <Link
            key={row.team.id}
            to="/equipos/$teamId"
            params={{ teamId: row.team.id }}
            className="group overflow-hidden rounded-xl border bg-card shadow-card transition-all hover:-translate-y-1 hover:border-orange"
          >
            <div className="court-lines flex items-center justify-between bg-gradient-navy p-5">
              <TeamBadge team={row.team} size="lg" />
              <span className="scoreboard text-5xl text-navy-foreground/20">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="p-5">
              <h2 className="text-2xl font-extrabold uppercase text-navy">{row.team.name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <UserRound className="size-3.5 text-orange" /> {row.team.coach}
              </p>
              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <span className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Récord <span className="ml-1 text-lg text-navy">{row.wins}-{row.losses}</span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-orange" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </PublicShell>
  );
}
