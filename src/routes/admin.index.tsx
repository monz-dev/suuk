import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Loader2, Shield, Trophy, Users } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { MatchStatusBadge } from "@/components/admin/MatchStatusBadge";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { adminGetDashboard } from "@/lib/admin.functions";
import { toBadgeTeam } from "@/lib/admin-view";
import { useAuth } from "@/lib/auth-context";
import { formatDate } from "@/lib/public-data";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Resumen · Administración Liga Camargo" },
      {
        name: "description",
        content: "Resumen general de la temporada para el comité de la liga.",
      },
      { property: "og:title", content: "Resumen · Administración Liga Camargo" },
      { property: "og:description", content: "Indicadores de la temporada." },
    ],
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { accessToken } = useAuth();

  const dashboard = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => adminGetDashboard({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const data = dashboard.data;
  const kpis = [
    { label: "Equipos", value: data?.teams ?? 0, icon: Shield },
    { label: "Jugadores", value: data?.players ?? 0, icon: Users },
    { label: "Partidos", value: data?.matches ?? 0, icon: Trophy },
    { label: "Próximos", value: data?.upcoming.length ?? 0, icon: CalendarDays },
  ];

  return (
    <>
      <AdminPageHeader
        title="Resumen"
        description="Estado general de la temporada."
        actions={
          <Button variant="orange" asChild>
            <Link to="/admin/partidos">
              <CalendarDays /> Programar partido
            </Link>
          </Button>
        }
      />

      {dashboard.isError && (
        <p className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {dashboard.error instanceof Error
            ? dashboard.error.message
            : "No se pudo cargar el resumen."}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon }, index) => (
          <div
            key={label}
            className={
              index === 0
                ? "court-lines rounded-xl bg-gradient-navy p-5 text-navy-foreground shadow-card"
                : "rounded-xl border bg-card p-5 shadow-card"
            }
          >
            <div className="flex items-center justify-between">
              <span
                className={
                  index === 0 ? "text-sm text-navy-foreground/70" : "text-sm text-muted-foreground"
                }
              >
                {label}
              </span>
              <Icon className="size-5 text-orange" />
            </div>
            <p
              className={
                index === 0 ? "scoreboard mt-3 text-5xl" : "scoreboard mt-3 text-5xl text-navy"
              }
            >
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel
          title="Próximos partidos"
          action={
            <Link
              to="/admin/partidos"
              className="text-sm font-semibold text-orange hover:underline"
            >
              Ver todos
            </Link>
          }
        >
          {dashboard.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Cargando...
            </div>
          ) : data && data.upcoming.length > 0 ? (
            <ul className="divide-y">
              {data.upcoming.map((match) => (
                <li key={match.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className="w-24 text-xs text-muted-foreground">
                    {formatDate(match.date)}
                    <br />
                    <span className="font-semibold text-navy">{match.time} h</span>
                  </span>
                  <span className="flex flex-1 items-center gap-2 text-sm font-semibold text-navy">
                    <TeamBadge team={toBadgeTeam(match.home)} size="sm" />{" "}
                    {match.home?.name ?? "Local"}
                    <span className="px-1 text-muted-foreground">vs</span>
                    <TeamBadge team={toBadgeTeam(match.away)} size="sm" />{" "}
                    {match.away?.name ?? "Visitante"}
                  </span>
                  <span className="hidden text-xs text-muted-foreground md:inline">
                    {match.refereeName ?? "Sin árbitro"}
                  </span>
                  <MatchStatusBadge status={match.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">
              No hay partidos programados.
            </p>
          )}
        </Panel>

        <Panel title="Resultados recientes">
          {data && data.recent.length > 0 ? (
            <ul className="divide-y">
              {data.recent.map((match) => (
                <li key={match.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className="w-24 text-xs text-muted-foreground">
                    {formatDate(match.date)}
                    <br />
                    <span className="font-semibold text-navy">{match.time} h</span>
                  </span>
                  <span className="flex flex-1 items-center gap-2 text-sm font-semibold text-navy">
                    <TeamBadge team={toBadgeTeam(match.home)} size="sm" />{" "}
                    {match.home?.name ?? "Local"}
                    <span className="scoreboard px-1 text-orange">
                      {match.homeScore}-{match.awayScore}
                    </span>
                    <TeamBadge team={toBadgeTeam(match.away)} size="sm" />{" "}
                    {match.away?.name ?? "Visitante"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">
              Aún no hay partidos finalizados.
            </p>
          )}
        </Panel>
      </div>

      <Panel className="mt-6" title="Accesos rápidos">
        <div className="grid gap-3 p-5 sm:grid-cols-3">
          <Button variant="outline" asChild>
            <Link to="/admin/arbitros">
              <Users /> Árbitros
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/admin/equipos">
              <Shield /> Equipos
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/admin/jugadores">
              <Users /> Jugadores
            </Link>
          </Button>
        </div>
      </Panel>
    </>
  );
}
