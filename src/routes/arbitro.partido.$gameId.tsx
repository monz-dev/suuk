import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Pause, Play, RotateCcw, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Panel } from "@/components/admin/AdminPageHeader";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { getGame, getPlayersByTeam, getTeam, type Player, type Team } from "@/lib/league-data";
import { notifyPending } from "@/lib/pending";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/arbitro/partido/$gameId")({
  loader: ({ params }) => {
    const game = getGame(params.gameId);
    if (!game) throw notFound();
    return { game };
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `Captura J${loaderData.game.round}: ${getTeam(loaderData.game.homeId)?.short} vs ${getTeam(loaderData.game.awayId)?.short} · Liga Camargo`
      : "Captura de partido · Liga Camargo";
    return {
      meta: [
        { title },
        { name: "description", content: "Captura en vivo de marcador, reloj, puntos y faltas del partido." },
        { property: "og:title", content: title },
        { property: "og:description", content: "Captura en vivo del partido para árbitros." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="rounded-xl border bg-card p-8 text-center">
      <p className="font-display text-2xl font-bold uppercase text-navy">Partido no encontrado</p>
      <Button variant="orange" className="mt-4" asChild>
        <Link to="/arbitro">Volver a partidos asignados</Link>
      </Button>
    </div>
  ),
  component: GameCapture,
});

const PERIOD_SECONDS = 10 * 60;

type Side = "home" | "away";
interface CaptureEvent {
  id: number;
  side: Side;
  playerId: string;
  kind: "pts" | "foul";
  value: number;
  period: number;
  clock: number;
}

const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function GameCapture() {
  const { game } = Route.useLoaderData();
  const home = getTeam(game.homeId)!;
  const away = getTeam(game.awayId)!;

  const [period, setPeriod] = useState(1);
  const [clock, setClock] = useState(PERIOD_SECONDS);
  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState<CaptureEvent[]>([]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setClock((c) => {
        if (c <= 1) {
          setRunning(false);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const add = (side: Side, playerId: string, kind: CaptureEvent["kind"], value: number) =>
    setEvents((e) => [...e, { id: Date.now() + Math.random(), side, playerId, kind, value, period, clock }]);

  const score = (side: Side) => events.filter((e) => e.side === side && e.kind === "pts").reduce((s, e) => s + e.value, 0);
  const teamFouls = (side: Side) => events.filter((e) => e.side === side && e.kind === "foul" && e.period === period).length;

  const nextPeriod = () => {
    setRunning(false);
    setPeriod((p) => Math.min(p + 1, 5));
    setClock(PERIOD_SECONDS);
  };

  const allPlayers = [...getPlayersByTeam(home.id), ...getPlayersByTeam(away.id)];
  const playerName = (id: string) => allPlayers.find((p) => p.id === id);

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/arbitro">
          <ArrowLeft /> Partidos asignados
        </Link>
      </Button>

      <section className="court-lines overflow-hidden rounded-2xl bg-gradient-navy p-4 text-navy-foreground shadow-card md:p-6">
        <p className="mb-4 text-center font-display text-xs font-semibold uppercase tracking-[0.2em] text-orange">
          Jornada {game.round} · {game.venue}
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-6">
          <ScoreSide team={home} score={score("home")} fouls={teamFouls("home")} />
          <div className="flex flex-col items-center gap-2">
            <span className="scoreboard rounded-md bg-navy-deep px-3 py-1 text-3xl text-orange md:text-5xl">{fmtClock(clock)}</span>
            <span className="font-display text-sm font-semibold uppercase tracking-widest">
              {period <= 4 ? `Periodo ${period}` : "Tiempo extra"}
            </span>
            <div className="flex gap-2">
              <Button variant="orange" size="icon" aria-label={running ? "Pausar reloj" : "Iniciar reloj"} onClick={() => setRunning((r) => !r)}>
                {running ? <Pause /> : <Play />}
              </Button>
              <Button variant="onNavy" size="icon" aria-label="Reiniciar reloj" onClick={() => { setRunning(false); setClock(PERIOD_SECONDS); }}>
                <RotateCcw />
              </Button>
            </div>
          </div>
          <ScoreSide team={away} score={score("away")} fouls={teamFouls("away")} />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <RosterPanel team={home} side="home" events={events} onAdd={add} />
        <RosterPanel team={away} side="away" events={events} onAdd={add} />
      </div>

      <Panel
        title="Jugadas registradas"
        action={
          <Button variant="outline" size="sm" disabled={!events.length} onClick={() => setEvents((e) => e.slice(0, -1))}>
            <Undo2 /> Deshacer
          </Button>
        }
      >
        {events.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">Aún no hay jugadas. Usa los botones de cada jugador para registrar puntos y faltas.</p>
        ) : (
          <ol className="max-h-64 divide-y overflow-y-auto">
            {[...events].reverse().map((e) => {
              const p = playerName(e.playerId);
              return (
                <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-2 text-sm">
                  <span className="scoreboard text-muted-foreground">
                    P{e.period} · {fmtClock(e.clock)}
                  </span>
                  <span className="flex-1 truncate">
                    #{p?.number} {p?.name} ({e.side === "home" ? home.short : away.short})
                  </span>
                  <span className={cn("font-semibold", e.kind === "pts" ? "text-orange" : "text-destructive")}>
                    {e.kind === "pts" ? `+${e.value} pts` : "Falta"}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" size="lg" onClick={nextPeriod} disabled={period >= 5}>
          Siguiente periodo
        </Button>
        <Button variant="orange" size="lg" onClick={() => notifyPending("Finalizar y guardar el partido")}>
          Finalizar partido
        </Button>
      </div>
    </div>
  );
}

function ScoreSide({ team, score, fouls }: { team: Team; score: number; fouls: number }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamBadge team={team} size="lg" />
      <span className="truncate font-display text-sm font-bold uppercase md:text-lg">{team.name}</span>
      <span className="scoreboard text-5xl md:text-7xl">{score}</span>
      <span className={cn("text-xs uppercase tracking-wider", fouls >= 5 ? "font-bold text-orange" : "text-navy-foreground/70")}>
        Faltas: {fouls}
        {fouls >= 5 && " · Bonus"}
      </span>
    </div>
  );
}

function RosterPanel({
  team,
  side,
  events,
  onAdd,
}: {
  team: Team;
  side: Side;
  events: CaptureEvent[];
  onAdd: (side: Side, playerId: string, kind: CaptureEvent["kind"], value: number) => void;
}) {
  const roster = getPlayersByTeam(team.id);
  const stat = (p: Player, kind: CaptureEvent["kind"]) =>
    events.filter((e) => e.playerId === p.id && e.kind === kind).reduce((s, e) => s + (kind === "pts" ? e.value : 1), 0);

  return (
    <Panel title={team.name}>
      <ul className="divide-y">
        {roster.map((p) => {
          const fouls = stat(p, "foul");
          const out = fouls >= 5;
          return (
            <li key={p.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-2.5", out && "opacity-50")}>
              <span className="scoreboard w-8 text-xl text-navy">{p.number}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy">{p.name}</p>
                <p className="text-xs text-muted-foreground">
                  {stat(p, "pts")} pts · {fouls} faltas{out && " · Expulsado"}
                </p>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3].map((v) => (
                  <Button key={v} size="sm" variant="outline" className="w-10 font-bold" disabled={out} onClick={() => onAdd(side, p.id, "pts", v)} aria-label={`${v} puntos para ${p.name}`}>
                    +{v}
                  </Button>
                ))}
                <Button size="sm" variant="destructive" disabled={out} onClick={() => onAdd(side, p.id, "foul", 1)} aria-label={`Falta de ${p.name}`}>
                  F
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
