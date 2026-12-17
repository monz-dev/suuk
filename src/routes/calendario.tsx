import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, MapPin } from "lucide-react";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { StatusBadge, teamOrUnknown } from "@/components/site/GameCard";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero } from "@/components/site/SectionHeading";
import { TeamBadge } from "@/components/site/TeamBadge";
import { formatLongDate } from "@/lib/public-data";
import { matchesQuery, resolvePublicLeagueSlug } from "@/lib/public-queries";
import { publicSearchSchema } from "@/lib/public-search";

export const Route = createFileRoute("/calendario")({
  validateSearch: publicSearchSchema,
  loaderDeps: ({ search: { liga } }) => ({ liga }),
  head: () => ({
    meta: [
      { title: "Calendario · Liga de Básquetbol" },
      { name: "description", content: "Fechas, horarios y sedes de todos los partidos de la temporada." },
      { property: "og:title", content: "Calendario · Liga de Básquetbol" },
      { property: "og:description", content: "Consulta cuándo y dónde juega tu equipo." },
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
  component: CalendarPage,
});

function CalendarPage() {
  const { leagueSlug } = Route.useLoaderData();
  const { data: matches } = useSuspenseQuery(matchesQuery(leagueSlug));
  const scheduled = matches.filter((g) => g.status === "programado");
  const dates = [...new Set(scheduled.map((g) => g.date))].sort();
  return (
    <PublicShell>
      <PageHero eyebrow="Temporada" title="Calendario" description="Fechas, horarios y sedes de los próximos partidos." />
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 md:px-6">
        {dates.length === 0 && <EmptyState title="No hay partidos programados" />}
        {dates.map((date) => {
          const day = scheduled.filter((g) => g.date === date);
          const round = day.find((g) => g.round !== null)?.round;
          return (
            <section key={date} className="overflow-hidden rounded-xl border bg-card shadow-card">
              <header className="flex items-center justify-between bg-navy px-5 py-3 text-navy-foreground">
                <h2 className="text-xl font-bold uppercase">{formatLongDate(date)}</h2>
                {round != null && (
                  <span className="font-display text-sm font-semibold uppercase tracking-wider text-orange">Jornada {round}</span>
                )}
              </header>
              <ul className="divide-y">
                {day.map((g) => {
                  const home = teamOrUnknown(g.home);
                  const away = teamOrUnknown(g.away);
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
                          <span className="text-sm text-muted-foreground">VS</span>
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
