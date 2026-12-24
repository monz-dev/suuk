import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronDown,
  CloudUpload,
  Loader2,
  RefreshCw,
  Undo2,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Panel } from "@/components/admin/AdminPageHeader";
import { TeamBadge } from "@/components/site/TeamBadge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { finishMatchCapture, getMyMatchForCapture } from "@/lib/auth.functions";
import { useAuth } from "@/lib/auth-context";
import { toBadgeTeam } from "@/lib/admin-view";
import { useOfflineCapture } from "@/lib/use-offline-capture";
import type {
  CaptureData,
  CaptureEventView,
  CaptureKind,
  CapturePlayer,
  CaptureSide,
  RefereeTeam,
} from "@/lib/referee-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/arbitro/partido/$gameId")({
  head: () => ({
    meta: [
      { title: "Captura de partido · Liga Camargo" },
      {
        name: "description",
        content: "Captura en vivo de marcador, periodo, puntos y faltas del partido.",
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

function CaptureScreen({ data }: { data: CaptureData }) {
  const { match, home, away, players } = data;
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [period, setPeriod] = useState(() =>
    Math.min(4, Math.max(1, ...data.events.map((event) => event.period))),
  );
  const [periodOpen, setPeriodOpen] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [finished, setFinished] = useState(match.status === "finished");

  const {
    events,
    pendingCount,
    syncing,
    online,
    syncError,
    add: addEvent,
    undo: undoEvent,
    flush,
    clear,
  } = useOfflineCapture({
    matchId: match.id,
    accessToken,
    serverEvents: data.events,
    finished,
  });

  const add = (side: CaptureSide, playerId: string, kind: CaptureKind, value: number) =>
    addEvent(side, playerId, kind, value, period);

  const undo = () => undoEvent();

  const finalize = async () => {
    if (!accessToken) return;
    setFinalizing(true);
    try {
      const synced = await flush();
      if (!synced) {
        toast.error(
          "Hay jugadas pendientes de sincronizar. Revisa tu conexión y vuelve a intentar.",
        );
        return;
      }
      await finishMatchCapture({ data: { accessToken, matchId: match.id } });
      clear();
      setFinished(true);
      await queryClient.invalidateQueries({ queryKey: ["referee", "matches"] });
      await queryClient.invalidateQueries({ queryKey: ["referee", "match", match.id] });
      toast.success("Partido finalizado. Marcador y estadísticas guardados.");
      navigate({ to: "/arbitro" });
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo finalizar el partido.");
    } finally {
      setFinalizing(false);
    }
  };

  const score = (side: CaptureSide) =>
    events
      .filter((event) => event.side === side && event.kind === "pts")
      .reduce((sum, event) => sum + event.value, 0);
  const teamFouls = (side: CaptureSide) =>
    events.filter((event) => event.side === side && event.kind === "foul").length;

  const nextPeriod = () => {
    setPeriod((current) => Math.min(current + 1, 4));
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

      {finished && (
        <div className="rounded-xl border border-orange/40 bg-orange/10 px-4 py-3 text-sm text-navy">
          <strong className="font-semibold">Partido finalizado.</strong> El marcador y las
          estadísticas ya están guardados.
        </div>
      )}

      {!finished && (!online || pendingCount > 0) && (
        <div
          className={cn(
            "flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
            online
              ? "border-orange/40 bg-orange/10 text-navy"
              : "border-destructive/40 bg-destructive/10 text-destructive",
          )}
        >
          <div className="flex items-start gap-2">
            {online ? (
              <CloudUpload className="mt-0.5 size-4 shrink-0" />
            ) : (
              <WifiOff className="mt-0.5 size-4 shrink-0" />
            )}
            <div>
              <p className="font-semibold">
                {!online
                  ? "Sin conexión. La captura se guarda en este dispositivo."
                  : syncing
                    ? `Sincronizando ${pendingCount} cambio(s)...`
                    : `${pendingCount} cambio(s) pendiente(s) de sincronizar.`}
              </p>
              <p className="text-xs opacity-80">
                {!online
                  ? "Al volver internet se subirá todo automáticamente."
                  : (syncError ?? "Se reintenta automáticamente cada 10 segundos.")}
              </p>
            </div>
          </div>
          {online && pendingCount > 0 && (
            <Button size="sm" variant="outline" onClick={() => void flush()} disabled={syncing}>
              {syncing ? <Loader2 className="animate-spin" /> : <RefreshCw />} Reintentar
            </Button>
          )}
        </div>
      )}

      <section className="court-lines sticky top-16 z-20 overflow-hidden rounded-2xl bg-gradient-navy p-4 text-navy-foreground shadow-card md:p-6">
        <p className="mb-4 text-center font-display text-xs font-semibold uppercase tracking-[0.2em] text-orange">
          {match.round ? `Jornada ${match.round} · ` : ""}
          {match.court}
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-6">
          <ScoreSide team={home} score={score("home")} fouls={teamFouls("home")} />
          <div className="flex flex-col items-center gap-1 text-center">
            <Popover open={periodOpen} onOpenChange={setPeriodOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  disabled={finished}
                  aria-label={`Cambiar periodo (actual: ${period})`}
                  className="flex items-center gap-1 rounded-md border border-navy-foreground/25 bg-navy-foreground/5 px-2.5 py-1 font-display text-sm font-semibold uppercase tracking-widest text-navy-foreground transition-colors hover:bg-navy-foreground/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Periodo {period}
                  <ChevronDown className="size-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" align="center">
                <p className="px-1 pb-1 text-xs font-semibold uppercase text-muted-foreground">
                  Seleccionar periodo
                </p>
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((value) => (
                    <Button
                      key={value}
                      type="button"
                      size="sm"
                      variant={value === period ? "orange" : "outline"}
                      className="w-9"
                      aria-label={`Periodo ${value}`}
                      aria-pressed={value === period}
                      onClick={() => {
                        setPeriod(value);
                        setPeriodOpen(false);
                      }}
                    >
                      {value}
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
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
          disabled={finished}
        />
        <RosterPanel
          team={away}
          roster={rosterFor(away.id)}
          side="away"
          events={events}
          onAdd={add}
          disabled={finished}
        />
      </div>

      <Panel
        title="Jugadas registradas"
        action={
          <div className="flex items-center gap-3">
            {syncing ? (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" /> Sincronizando
              </span>
            ) : pendingCount > 0 ? (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CloudUpload className="size-3" /> Guardado local ({pendingCount})
              </span>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              disabled={!events.length || finished}
              onClick={undo}
            >
              <Undo2 /> Deshacer
            </Button>
          </div>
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
                  <span className="scoreboard text-xs text-muted-foreground">P{event.period}</span>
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
        <Button variant="outline" size="lg" onClick={nextPeriod} disabled={period >= 4 || finished}>
          Siguiente periodo
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="orange"
              size="lg"
              disabled={
                finished ||
                finalizing ||
                pendingCount > 0 ||
                syncing ||
                !online ||
                events.length === 0
              }
            >
              {finalizing && <Loader2 className="animate-spin" />}
              {finished ? "Partido finalizado" : "Finalizar partido"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Finalizar el partido?</AlertDialogTitle>
              <AlertDialogDescription>
                Se guardará el marcador final y las estadísticas de todos los jugadores. El partido
                dejará de aparecer en tu lista de captura.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction onClick={finalize}>Finalizar y guardar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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
      <span className="text-xs uppercase tracking-wider text-navy-foreground/70">
        Faltas acumuladas: {fouls}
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
  disabled,
}: {
  team: RefereeTeam;
  roster: CapturePlayer[];
  side: CaptureSide;
  events: CaptureEventView[];
  onAdd: (side: CaptureSide, playerId: string, kind: CaptureKind, value: number) => void;
  disabled: boolean;
}) {
  const stat = (player: CapturePlayer, kind: CaptureKind) =>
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
                      disabled={out || disabled}
                      onClick={() => onAdd(side, player.id, "pts", value)}
                      aria-label={`${value} puntos para ${player.name}`}
                    >
                      +{value}
                    </Button>
                  ))}
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={out || disabled}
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
