import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Clock, MapPin } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterChip } from "@/components/site/FilterChip";
import { StatusBadge } from "@/components/site/GameCard";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { formatDate, games, getTeam, referees } from "@/lib/league-data";

export const Route = createFileRoute("/arbitro/")({
  head: () => ({
    meta: [
      { title: "Partidos asignados · Árbitros Liga Camargo" },
      { name: "description", content: "Lista de partidos asignados a cada árbitro de la Liga Municipal de Básquetbol Camargo." },
      { property: "og:title", content: "Partidos asignados · Árbitros Liga Camargo" },
      { property: "og:description", content: "Elige un partido para iniciar la captura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RefereeGames,
});

function RefereeGames() {
  const [referee, setReferee] = useState<string>("all");
  const pending = games
    .filter((g) => g.status !== "final")
    .filter((g) => referee === "all" || g.referee === referee)
    .sort((a, b) => (a.status === "en_vivo" ? -1 : b.status === "en_vivo" ? 1 : a.date.localeCompare(b.date)));

  return (
    <>
      <AdminPageHeader title="Partidos asignados" description="Selecciona un partido para capturar marcador, puntos y faltas." />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        <FilterChip active={referee === "all"} onClick={() => setReferee("all")}>
          Todos
        </FilterChip>
        {referees.map((r) => (
          <FilterChip key={r.id} active={referee === r.name} onClick={() => setReferee(r.name)}>
            {r.name}
          </FilterChip>
        ))}
      </div>
      {pending.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">No hay partidos pendientes para este árbitro.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((g) => {
            const home = getTeam(g.homeId)!;
            const away = getTeam(g.awayId)!;
            return (
              <article key={g.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-display font-semibold uppercase tracking-wider">
                    Jornada {g.round} · {formatDate(g.date)}
                  </span>
                  <StatusBadge status={g.status} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                    <TeamBadge team={home} size="lg" />
                    <span className="truncate font-semibold text-navy">{home.name}</span>
                  </div>
                  <span className="scoreboard text-3xl text-navy">
                    {g.homeScore !== undefined ? `${g.homeScore}-${g.awayScore}` : "vs"}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                    <TeamBadge team={away} size="lg" />
                    <span className="truncate font-semibold text-navy">{away.name}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-3.5 text-orange" /> {g.time} h
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-orange" /> {g.venue}
                  </span>
                  <span>Árbitro: {g.referee}</span>
                </div>
                <Button variant="orange" size="lg" asChild>
                  <Link to="/arbitro/partido/$gameId" params={{ gameId: g.id }}>
                    <ClipboardList /> {g.status === "en_vivo" ? "Continuar captura" : "Iniciar captura"}
                  </Link>
                </Button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
