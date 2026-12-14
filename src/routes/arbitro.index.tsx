import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Clock, Loader2, MapPin } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MatchStatusBadge } from "@/components/admin/MatchStatusBadge";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { getMyAssignedMatches } from "@/lib/auth.functions";
import { useAuth } from "@/lib/auth-context";
import { toBadgeTeam } from "@/lib/admin-view";
import { formatDate } from "@/lib/public-data";

export const Route = createFileRoute("/arbitro/")({
  head: () => ({
    meta: [
      { title: "Partidos asignados · Árbitros Liga Camargo" },
      {
        name: "description",
        content:
          "Lista de partidos asignados a cada árbitro de la Liga Municipal de Básquetbol Camargo.",
      },
      { property: "og:title", content: "Partidos asignados · Árbitros Liga Camargo" },
      { property: "og:description", content: "Elige un partido para iniciar la captura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RefereeGames,
});

function RefereeGames() {
  const { accessToken } = useAuth();

  const matches = useQuery({
    queryKey: ["referee", "matches"],
    queryFn: () => getMyAssignedMatches({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const list = matches.data ?? [];

  return (
    <>
      <AdminPageHeader
        title="Partidos asignados"
        description="Selecciona un partido para capturar marcador, puntos y faltas."
      />

      {matches.isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Cargando tus partidos...
        </div>
      )}

      {matches.isError && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {matches.error instanceof Error
            ? matches.error.message
            : "No se pudieron cargar tus partidos."}
        </p>
      )}

      {!matches.isLoading && !matches.isError && list.length === 0 && (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          No tienes partidos pendientes asignados. El administrador te avisará cuando te toque
          dirigir.
        </p>
      )}

      {list.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((match) => (
            <article
              key={match.id}
              className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-display font-semibold uppercase tracking-wider">
                  {match.round ? `Jornada ${match.round} · ` : ""}
                  {formatDate(match.date)}
                </span>
                <MatchStatusBadge status={match.status} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  <TeamBadge team={toBadgeTeam(match.home)} size="lg" />
                  <span className="truncate font-semibold text-navy">
                    {match.home?.name ?? "Local"}
                  </span>
                </div>
                <span className="scoreboard text-3xl text-navy">
                  {match.status === "finished" ? `${match.homeScore}-${match.awayScore}` : "vs"}
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
                  <TeamBadge team={toBadgeTeam(match.away)} size="lg" />
                  <span className="truncate font-semibold text-navy">
                    {match.away?.name ?? "Visitante"}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5 text-orange" /> {match.time} h
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-orange" /> {match.court}
                </span>
              </div>
              <Button variant="orange" size="lg" asChild>
                <Link to="/arbitro/partido/$gameId" params={{ gameId: match.id }}>
                  <ClipboardList />{" "}
                  {match.status === "live" ? "Continuar captura" : "Iniciar captura"}
                </Link>
              </Button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
