import { ChevronRight, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate, type PublicMatch, type PublicTeam } from "@/lib/public-data";
import { cn } from "@/lib/utils";
import { TeamBadge } from "./TeamBadge";

export function StatusBadge({ status }: { status: "final" | "programado" | "en_vivo" }) {
  if (status === "en_vivo")
    return (
      <Badge variant="live" className="gap-1.5 uppercase">
        <span className="size-1.5 rounded-full bg-navy-foreground animate-live" /> En vivo
      </Badge>
    );
  if (status === "final") return <Badge variant="muted" className="uppercase">Final</Badge>;
  return <Badge variant="orange" className="uppercase">Programado</Badge>;
}

/** Equipo no visible para el público (por ejemplo, dado de baja). */
const unknownTeam = { id: "", name: "Equipo no disponible", short: "?", hue: 250, logoUrl: null };

export const teamOrUnknown = (t: PublicTeam | null) => t ?? unknownTeam;

export function GameCard({
  game,
  className,
  onSelect,
}: {
  game: PublicMatch;
  className?: string;
  onSelect?: (() => void) | undefined;
}) {
  const home = teamOrUnknown(game.home);
  const away = teamOrUnknown(game.away);
  const played = game.status !== "programado";
  const homeWins = game.status === "final" && game.homeScore > game.awayScore;
  const awayWins = game.status === "final" && game.awayScore > game.homeScore;
  const interactive = Boolean(onSelect);

  const row = (team: typeof home, score: number, winner: boolean) => (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <TeamBadge team={team} size="sm" />
        <span className={cn("truncate font-semibold", winner ? "text-navy" : "text-foreground/80")}>{team.name}</span>
      </div>
      <span
        className={cn(
          "scoreboard text-2xl",
          !played && "text-muted-foreground",
          winner ? "text-orange" : "text-navy",
        )}
      >
        {played ? score : "–"}
      </span>
    </div>
  );

  return (
    <article
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-haspopup={interactive ? "dialog" : undefined}
      aria-label={interactive ? `Ver estadísticas de ${home.name} vs ${away.name}` : undefined}
      onClick={onSelect}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                if (event.key === " ") event.preventDefault();
                onSelect?.();
              }
            }
          : undefined
      }
      className={cn(
        "rounded-xl border bg-card p-4 shadow-card transition-transform hover:-translate-y-0.5",
        interactive &&
          "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-display font-semibold uppercase tracking-wider">
          {game.round !== null ? `Jornada ${game.round} · ` : ""}
          {formatDate(game.date)}
        </span>
        <StatusBadge status={game.status} />
      </div>
      <div className="space-y-2.5">
        {row(home, game.homeScore, homeWins)}
        {row(away, game.awayScore, awayWins)}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Clock className="size-3.5 text-orange" /> {game.time} h
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className="size-3.5 text-orange" /> {game.venue}
        </span>
        {onSelect && (
          <span className="ml-auto flex items-center gap-1 font-display font-semibold uppercase tracking-wide text-orange">
            Estadísticas <ChevronRight className="size-3.5" />
          </span>
        )}
      </div>
    </article>
  );
}
