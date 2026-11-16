import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ChartColumn, ChevronRight, Trophy, Users } from "lucide-react";
import heroImg from "@/assets/hero-basket.jpg";
import { GameCard, StatusBadge } from "@/components/site/GameCard";
import { PublicShell } from "@/components/site/PublicShell";
import { SectionHeading } from "@/components/site/SectionHeading";
import { StandingsTable } from "@/components/site/StandingsTable";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { EmptyState, PublicQueryError } from "@/components/site/EmptyState";
import { LEAGUE } from "@/lib/league-data";
import { leaders, standingsFor, statsFor, tournamentOptions, type PublicMatch } from "@/lib/public-data";
import { matchesQuery, playersQuery, playerStatsQuery, standingsQuery, teamsQuery, tournamentsQuery } from "@/lib/public-queries";
import { teamOrUnknown } from "@/components/site/GameCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Liga Municipal de Básquetbol Camargo · Inicio" },
      {
        name: "description",
        content: "Sigue en vivo los partidos, resultados, tabla de posiciones y líderes de la Liga Municipal de Básquetbol Camargo.",
      },
      { property: "og:title", content: "Liga Municipal de Básquetbol Camargo" },
      {
        property: "og:description",
        content: "Partidos, resultados, tabla de posiciones y líderes de la liga de Camargo, Chihuahua.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all(
      [teamsQuery, playersQuery, matchesQuery, standingsQuery, playerStatsQuery, tournamentsQuery].map((q) =>
        queryClient.ensureQueryData(q as typeof teamsQuery),
      ),
    ).then(() => undefined),
  errorComponent: ({ error }) => <PublicQueryError error={error} />,
  notFoundComponent: () => <PublicQueryError error="Página no encontrada" />,
  component: Index,
});

function Index() {
  const { data: teams } = useSuspenseQuery(teamsQuery);
  const { data: players } = useSuspenseQuery(playersQuery);
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const { data: standings } = useSuspenseQuery(standingsQuery);
  const { data: stats } = useSuspenseQuery(playerStatsQuery);
  const { data: tournaments } = useSuspenseQuery(tournamentsQuery);

  const live = matches.find((g) => g.status === "en_vivo");
  const latest = matches.filter((g) => g.status === "final").slice(-4).reverse();
  const upcoming = matches.filter((g) => g.status === "programado").slice(0, 4);
  const tournamentId = tournamentOptions(standings, stats)[0]?.id;
  const tableRows = standingsFor(tournamentId, standings, teams);
  const scorers = leaders(statsFor(tournamentId, stats), "totalPoints", 5);
  const tournament = tournaments.find((t) => t.id === tournamentId);
  const numberById = new Map(players.map((p) => [p.id, p.number]));

  return (
    <PublicShell>
      {/* Portada */}
      <section className="relative overflow-hidden bg-navy-deep text-navy-foreground">
        <img
          src={heroImg}
          alt="Balón de básquetbol entrando al aro en un gimnasio iluminado"
          width={1920}
          height={1088}
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-hero-fade" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-32">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-orange">
            {LEAGUE.season} · {LEAGUE.city}
          </p>
          <h1 className="mt-3 max-w-2xl text-5xl font-extrabold uppercase leading-[0.9] sm:text-6xl md:text-7xl lg:text-8xl">
            Liga Municipal de <span className="text-orange">Básquetbol</span> Camargo
          </h1>
          <p className="mt-6 max-w-lg text-lg text-navy-foreground/80">
            Resultados, calendario y estadísticas de todos los equipos, actualizados jornada a jornada.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="orange" size="xl" asChild>
              <Link to="/resultados">Ver resultados</Link>
            </Button>
            <Button variant="onNavy" size="xl" asChild>
              <Link to="/calendario">Calendario</Link>
            </Button>
          </div>

          <dl className="mt-14 grid max-w-xl grid-cols-3 gap-4 border-t border-navy-foreground/15 pt-6">
            {[
              { label: "Equipos", value: teams.length },
              { label: "Jugadores", value: players.length },
              { label: "Partidos", value: matches.length },
            ].map((s) => (
              <div key={s.label}>
                <dt className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-navy-foreground/60">{s.label}</dt>
                <dd className="scoreboard mt-1 text-4xl text-navy-foreground md:text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Partido en vivo */}
      {live && <LiveStrip game={live} />}

      <div className="mx-auto max-w-7xl space-y-20 px-4 py-16 md:px-6">
        {/* Accesos rápidos */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { to: "/resultados", label: "Resultados", icon: Trophy },
            { to: "/calendario", label: "Calendario", icon: CalendarDays },
            { to: "/estadisticas", label: "Estadísticas", icon: ChartColumn },
            { to: "/equipos", label: "Equipos", icon: Users },
          ].map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center justify-between rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-orange"
            >
              <span className="flex items-center gap-3">
                <span className="rounded-lg bg-accent p-2.5 text-orange">
                  <Icon className="size-5" />
                </span>
                <span className="font-display text-lg font-bold uppercase text-navy">{label}</span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-orange" />
            </Link>
          ))}
        </section>

        {/* Resultados recientes */}
        <section>
          <SectionHeading
            eyebrow="Última jornada"
            title="Resultados recientes"
            action={<MoreLink to="/resultados" label="Todos" />}
          />
          {latest.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {latest.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          ) : (
            <EmptyState title="Aún no hay partidos terminados" />
          )}
        </section>

        {/* Tabla + líderes */}
        <section className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <SectionHeading eyebrow={tournament?.name ?? "Temporada regular"} title="Tabla de posiciones" />
            {tableRows.length ? (
              <StandingsTable
                rows={tableRows}
                footnote={tournament ? `Victoria = ${tournament.pointsWin} pts · Derrota = ${tournament.pointsLoss} pt` : null}
              />
            ) : (
              <EmptyState title="Clasificación sin datos">Aparecerá cuando haya equipos inscritos en un torneo activo.</EmptyState>
            )}
          </div>
          <div className="lg:col-span-2">
            <SectionHeading
              eyebrow="Puntos por juego"
              title="Líderes"
              action={<MoreLink to="/estadisticas" label="Estadísticas" />}
            />
            {scorers.length === 0 && <EmptyState title="Sin estadísticas todavía" />}
            <ol className={scorers.length ? "overflow-hidden rounded-xl border bg-card shadow-card" : "hidden"}>
              {scorers.map((s, i) => (
                <li
                  key={`${s.row.playerId}-${s.row.teamId}`}
                  className={i === 0 ? "flex items-center gap-4 bg-gradient-navy p-5 text-navy-foreground" : "flex items-center gap-4 border-t p-4"}
                >
                  <span className={i === 0 ? "scoreboard text-3xl text-orange" : "scoreboard w-6 text-xl text-muted-foreground"}>
                    {i + 1}
                  </span>
                  {(() => {
                    const team = teams.find((t) => t.id === s.row.teamId);
                    return team ? <TeamBadge team={team} size={i === 0 ? "md" : "sm"} /> : null;
                  })()}
                  <div className="min-w-0 flex-1">
                    <p className={i === 0 ? "truncate text-lg font-bold" : "truncate font-semibold text-navy"}>{s.row.playerName}</p>
                    <p className={i === 0 ? "text-sm text-navy-foreground/70" : "text-xs text-muted-foreground"}>
                      {numberById.has(s.row.playerId) ? `#${numberById.get(s.row.playerId)} · ` : ""}
                      {s.row.teamName}
                    </p>
                  </div>
                  <span className={i === 0 ? "scoreboard text-4xl" : "scoreboard text-2xl text-navy"}>
                    {s.perGame.toFixed(1)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Próximos partidos */}
        <section>
          <SectionHeading
            eyebrow="No te los pierdas"
            title="Próximos partidos"
            action={<MoreLink to="/calendario" label="Calendario" />}
          />
          {upcoming.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {upcoming.map((g) => (
                <GameCard key={g.id} game={g} />
              ))}
            </div>
          ) : (
            <EmptyState title="No hay partidos programados" />
          )}
        </section>
      </div>
    </PublicShell>
  );
}

function MoreLink({ to, label }: { to: "/resultados" | "/estadisticas" | "/calendario"; label: string }) {
  return (
    <Link to={to} className="flex shrink-0 items-center gap-1 font-display text-sm font-semibold uppercase tracking-wider text-orange hover:underline">
      {label} <ChevronRight className="size-4" />
    </Link>
  );
}

function LiveStrip({ game: g }: { game: PublicMatch }) {
  const home = teamOrUnknown(g.home);
  const away = teamOrUnknown(g.away);
  return (
    <section className="border-b bg-card">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-5 sm:flex-row sm:justify-between md:px-6">
        <div className="flex items-center gap-3">
          <StatusBadge status="en_vivo" />
          <span className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {g.venue} · {g.time} h
          </span>
        </div>
        <div className="flex items-center gap-4 md:gap-6">
          <span className="flex items-center gap-2 font-semibold text-navy">
            <TeamBadge team={home} size="sm" /> <span className="hidden sm:inline">{home.name}</span>
          </span>
          <span className="scoreboard text-4xl text-navy">
            {g.homeScore} <span className="text-orange">-</span> {g.awayScore}
          </span>
          <span className="flex items-center gap-2 font-semibold text-navy">
            <span className="hidden sm:inline">{away.name}</span> <TeamBadge team={away} size="sm" />
          </span>
        </div>
      </div>
    </section>
  );
}
