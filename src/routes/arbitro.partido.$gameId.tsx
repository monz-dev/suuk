import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Pause, Play, RotateCcw, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Panel } from "@/components/admin/AdminPageHeader";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { getMyMatchForCapture } from "@/lib/auth.functions";
import { useAuth } from "@/lib/auth-context";
import { toBadgeTeam } from "@/lib/admin-view";
import type { CapturePlayer, RefereeTeam } from "@/lib/referee-types";
import { notifyPending } from "@/lib/pending";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/arbitro/partido/$gameId")({
  head: () => ({
    meta: [
      { title: "Captura de partido · Liga Camargo" },
      {
        name: "description",
        content: "Captura en vivo de marcador, reloj, puntos y faltas del partido.",
      },
      { property: "og:title", content: "Captura de partido · Liga Camargo" },
      { property: "og:description", content: "Captura en vivo del partido para árbitros." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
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

const fmtClock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

function GameCapture() {
  const { accessToken } = useAuth();
  const { gameId } = Route.useParams();

  const capture = useQuery({
    queryKey: ["referee", "match", gameId],
    queryFn: () => getMyMatchForCapture({ data: { accessToken: accessToken!, matchId: gameId } }),
    enabled: Boolean(accessToken),
    retry: false,
  });

  if (capture.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Cargando partido...
      </div>
    );
  }

  if (capture.isError || !capture.data) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-display text-2xl font-bold uppercase text-navy">Partido no disponible</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {capture.error instanceof Error
            ? capture.error.message
            : "Este partido no está asignado a tu cuenta."}
        </p>
        <Button variant="orange" className="mt-4" asChild>
          <Link to="/arbitro">Volver a partidos asignados</Link>
        </Button>
      </div>
    );
  }

  return <CaptureScreen data={capture.data} />;
}

function CaptureScreen({ data }: { data: import("@/lib/referee-types").CaptureData }) {
  const { match, home, away, players } = data;

  const [period, setPeriod] = useState(1);
  const [clock, setClock] = useState(PERIOD_SECONDS);
  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState<CaptureEvent[]>([]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setClock((current) => {
        if (current <= 1) {
          setRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const add = (side: Side, playerId: string, kind: CaptureEvent["kind"], value: number) =>
    setEvents((current) => [
      ...current,
      { id: Date.now() + Math.random(), side, playerId, kind, value, period, clock },
    ]);

  const score = (side: Side) =>
    events
      .filter((event) => event.side === side && event.kind === "pts")
      .reduce((sum, event) => sum + event.value, 0);
  const teamFouls = (side: Side) =>
    events.filter(
      (event) => event.side === side && event.kind === "foul" && event.period === period,
    ).length;

  const nextPeriod = () => {
    setRunning(false);
    setPeriod((current) => Math.min(current + 1, 5));
    setClock(PERIOD_SECONDS);
  };

  const playerById = (id: string) => players.find((player) => player.id === id);
  const rosterFor = (teamId: string) => players.filter((player) => player.teamId === teamId);

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/arbitro">
          <ArrowLeft /> Partidos asignados
        </Link>
      </Button>

      <section className="court-lines overflow-hidden rounded-2xl bg-gradient-navy p-4 text-navy-foreground shadow-card md:p-6">
        <p className="mb-4 text-center font-display text-xs font-semibold uppercase tracking-[0.2em] text-orange">
          {match.round ? `Jornada ${match.round} · ` : ""}
          {match.court}
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-6">
          <ScoreSide team={home} score={score("home")} fouls={teamFouls("home")} />
          <div className="flex flex-col items-center gap-2">
            <span className="scoreboard rounded-md bg-navy-deep px-3 py-1 text-3xl text-orange md:text-5xl">
              {fmtClock(clock)}
            </span>
            <span className="font-display text-sm font-semibold uppercase tracking-widest">
              {period <= 4 ? `Periodo ${period}` : "Tiempo extra"}
            </span>
            <div className="flex gap-2">
              <Button
                variant="orange"
                size="icon"
                aria-label={running ? "Pausar reloj" : "Iniciar reloj"}
                onClick={() => setRunning((value) => !value)}
              >
                {running ? <Pause /> : <Play />}
              </Button>
              <Button
                variant="onNavy"
                size="icon"
                aria-label="Reiniciar reloj"
                onClick={() => {
                  setRunning(false);
                  setClock(PERIOD_SECONDS);
                }}
              >
                <RotateCcw />
              </Button>
            </div>
          </div>
          <ScoreSide team={away} score={score("away")} fouls={teamFouls("away")} />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <RosterPanel
          team={home}
          roster={rosterFor(home.id)}
          side="home"
          events={events}
          onAdd={add}
        />
        <RosterPanel
          team={away}
          roster={rosterFor(away.id)}
          side="away"
          events={events}
          onAdd={add}
        />
      </div>

      <Panel
        title="Jugadas registradas"
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={!events.length}
            onClick={() => setEvents((current) => current.slice(0, -1))}
          >
            <Undo2 /> Deshacer
          </Button>
        }
      >
        {events.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            Aún no hay jugadas. Usa los botones de cada jugador para registrar puntos y faltas.
          </p>
        ) : (
          <ol className="max-h-64 divide-y overflow-y-auto">
            {[...events].reverse().map((event) => {
              const player = playerById(event.playerId);
              return (
                <li
                  key={event.id}
                  className="flex items-center justify-between gap-3 px-5 py-2 text-sm"
                >
                  <span className="scoreboard text-muted-foreground">
                    P{event.period} · {fmtClock(event.clock)}
                  </span>
                  <span className="flex-1 truncate">
                    #{player?.number} {player?.name} (
                    {event.side === "home" ? toBadgeTeam(home).short : toBadgeTeam(away).short})
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      event.kind === "pts" ? "text-orange" : "text-destructive",
                    )}
                  >
                    {event.kind === "pts" ? `+${event.value} pts` : "Falta"}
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
        <Button
          variant="orange"
          size="lg"
          onClick={() => notifyPending("Finalizar y guardar el partido")}
        >
          Finalizar partido
        </Button>
      </div>
    </div>
  );
}

function ScoreSide({ team, score, fouls }: { team: RefereeTeam; score: number; fouls: number }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamBadge team={toBadgeTeam(team)} size="lg" />
      <span className="truncate font-display text-sm font-bold uppercase md:text-lg">
        {team.name}
      </span>
      <span className="scoreboard text-5xl md:text-7xl">{score}</span>
      <span
        className={cn(
          "text-xs uppercase tracking-wider",
          fouls >= 5 ? "font-bold text-orange" : "text-navy-foreground/70",
        )}
      >
        Faltas: {fouls}
        {fouls >= 5 && " · Bonus"}
      </span>
    </div>
  );
}

function RosterPanel({
  team,
  roster,
  side,
  events,
  onAdd,
}: {
  team: RefereeTeam;
  roster: CapturePlayer[];
  side: Side;
  events: CaptureEvent[];
  onAdd: (side: Side, playerId: string, kind: CaptureEvent["kind"], value: number) => void;
}) {
  const stat = (player: CapturePlayer, kind: CaptureEvent["kind"]) =>
    events
      .filter((event) => event.playerId === player.id && event.kind === kind)
      .reduce((sum, event) => sum + (kind === "pts" ? event.value : 1), 0);

  return (
    <Panel title={team.name}>
      {roster.length === 0 ? (
        <p className="p-5 text-sm text-muted-foreground">
          Este equipo no tiene jugadores activos registrados.
        </p>
      ) : (
        <ul className="divide-y">
          {roster.map((player) => {
            const fouls = stat(player, "foul");
            const out = fouls >= 5;
            return (
              <li
                key={player.id}
                className={cn("flex flex-wrap items-center gap-3 px-4 py-2.5", out && "opacity-50")}
              >
                <span className="scoreboard w-8 text-xl text-navy">{player.number}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy">{player.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {stat(player, "pts")} pts · {fouls} faltas{out && " · Expulsado"}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3].map((value) => (
                    <Button
                      key={value}
                      size="sm"
                      variant="outline"
                      className="w-10 font-bold"
                      disabled={out}
                      onClick={() => onAdd(side, player.id, "pts", value)}
                      aria-label={`${value} puntos para ${player.name}`}
                    >
                      +{value}
                    </Button>
                  ))}
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={out}
                    onClick={() => onAdd(side, player.id, "foul", 1)}
                    aria-label={`Falta de ${player.name}`}
                  >
                    F
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
