import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ClipboardList, Shield, Trophy, Users } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/site/GameCard";
import { StandingsTable } from "@/components/site/StandingsTable";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { formatDate, games, getTeam, players, teams } from "@/lib/league-data";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Resumen · Administración Liga Camargo" },
      { name: "description", content: "Resumen general de la temporada para el comité de la liga." },
      { property: "og:title", content: "Resumen · Administración Liga Camargo" },
      { property: "og:description", content: "Indicadores de la temporada." },
    ],
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const finals = games.filter((g) => g.status === "final");
  const pending = games.filter((g) => g.status !== "final");
  const rounds = [...new Set(finals.map((g) => g.round))];
  const avgByRound = rounds.map((r) => {
    const rg = finals.filter((g) => g.round === r);
    const avg = rg.reduce((s, g) => s + g.homeScore! + g.awayScore!, 0) / rg.length;
    return { round: r, avg };
  });
  const maxAvg = Math.max(...avgByRound.map((r) => r.avg));

  const kpis = [
    { label: "Equipos", value: teams.length, icon: Shield },
    { label: "Jugadores", value: players.length, icon: Users },
    { label: "Partidos jugados", value: finals.length, icon: Trophy },
    { label: "Por jugar", value: pending.length, icon: CalendarDays },
  ];

  return (
    <>
      <AdminPageHeader
        title="Resumen"
        description="Estado general de la temporada."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/arbitro">
                <ClipboardList /> Captura de partidos
              </Link>
            </Button>
            <Button variant="orange" asChild>
              <Link to="/admin/partidos">
                <CalendarDays /> Programar partido
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon }, i) => (
          <div
            key={label}
            className={i === 0 ? "court-lines rounded-xl bg-gradient-navy p-5 text-navy-foreground shadow-card" : "rounded-xl border bg-card p-5 shadow-card"}
          >
            <div className="flex items-center justify-between">
              <span className={i === 0 ? "text-sm text-navy-foreground/70" : "text-sm text-muted-foreground"}>{label}</span>
              <Icon className="size-5 text-orange" />
            </div>
            <p className={i === 0 ? "scoreboard mt-3 text-5xl" : "scoreboard mt-3 text-5xl text-navy"}>{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Próximos partidos" className="xl:col-span-2" action={<Link to="/admin/partidos" className="text-sm font-semibold text-orange hover:underline">Ver todos</Link>}>
          <ul className="divide-y">
            {pending.slice(0, 6).map((g) => {
              const home = getTeam(g.homeId)!;
              const away = getTeam(g.awayId)!;
              return (
                <li key={g.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className="w-24 text-xs text-muted-foreground">
                    {formatDate(g.date)}
                    <br />
                    <span className="font-semibold text-navy">{g.time} h</span>
                  </span>
                  <span className="flex flex-1 items-center gap-2 text-sm font-semibold text-navy">
                    <TeamBadge team={home} size="sm" /> {home.name}
                    <span className="px-1 text-muted-foreground">vs</span>
                    <TeamBadge team={away} size="sm" /> {away.name}
                  </span>
                  <span className="hidden text-xs text-muted-foreground md:inline">{g.referee}</span>
                  <StatusBadge status={g.status} />
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Puntos promedio por jornada">
          <div className="flex h-56 items-end gap-3 px-5 pb-4 pt-6">
            {avgByRound.map((r) => (
              <div key={r.round} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs font-semibold text-navy">{Math.round(r.avg)}</span>
                <div className="w-full rounded-t-md bg-gradient-orange" style={{ height: `${(r.avg / maxAvg) * 140}px` }} />
                <span className="font-display text-xs font-semibold uppercase text-muted-foreground">J{r.round}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-xl font-bold uppercase text-navy">Tabla de posiciones</h2>
        <StandingsTable />
      </div>
    </>
  );
}
