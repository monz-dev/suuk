import { createFileRoute } from "@tanstack/react-router";
import { Clock, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/site/GameCard";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { formatLongDate, games, getTeam } from "@/lib/league-data";

export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "Calendario · Liga Municipal de Básquetbol Camargo" },
      { name: "description", content: "Fechas, horarios y sedes de todos los partidos de la temporada." },
      { property: "og:title", content: "Calendario · Liga Camargo" },
      { property: "og:description", content: "Consulta cuándo y dónde juega tu equipo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const dates = [...new Set(games.map((g) => g.date))].sort();
  return (
    <PublicShell>
      <PageHero eyebrow="Temporada 2026" title="Calendario" description="Fechas, horarios y sedes de cada jornada." />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 md:px-6">
        {dates.map((date) => {
          const day = games.filter((g) => g.date === date);
          return (
            <section key={date} className="overflow-hidden rounded-xl border bg-card shadow-card">
              <header className="flex items-center justify-between bg-navy px-5 py-3 text-navy-foreground">
                <h2 className="text-xl font-bold uppercase">{formatLongDate(date)}</h2>
                <span className="font-display text-sm font-semibold uppercase tracking-wider text-orange">
                  Jornada {day[0]?.round}
                </span>
              </header>
              <ul className="divide-y">
                {day.map((g) => {
                  const home = getTeam(g.homeId)!;
                  const away = getTeam(g.awayId)!;
                  const played = g.homeScore !== undefined;
                  return (
                    <li key={g.id} className="grid gap-3 px-5 py-4 md:grid-cols-[110px_1fr_auto] md:items-center">
                      <span className="flex items-center gap-2 font-display text-lg font-bold text-navy">
                        <Clock className="size-4 text-orange" /> {g.time} h
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right font-semibold text-navy">
                          <span className="truncate">{home.name}</span> <TeamBadge team={home} size="sm" />
                        </span>
                        <span className="scoreboard w-20 text-center text-xl text-navy">
                          {played ? `${g.homeScore}-${g.awayScore}` : <span className="text-sm text-muted-foreground">VS</span>}
                        </span>
                        <span className="flex min-w-0 flex-1 items-center gap-2 font-semibold text-navy">
                          <TeamBadge team={away} size="sm" /> <span className="truncate">{away.name}</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 md:justify-end">
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="size-3.5 text-orange" /> {g.venue}
                        </span>
                        <StatusBadge status={g.status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </PublicShell>
  );
}
