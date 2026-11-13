import { Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate, getTeam, type Game } from "@/lib/league-data";
import { cn } from "@/lib/utils";
import { TeamBadge } from "./TeamBadge";

export function StatusBadge({ status }: { status: Game["status"] }) {
  if (status === "en_vivo")
    return (
      <Badge variant="live" className="gap-1.5 uppercase">
        <span className="size-1.5 rounded-full bg-navy-foreground animate-live" /> En vivo
      </Badge>
    );
  if (status === "final") return <Badge variant="muted" className="uppercase">Final</Badge>;
  return <Badge variant="orange" className="uppercase">Programado</Badge>;
}

export function GameCard({ game, className }: { game: Game; className?: string }) {
  const home = getTeam(game.homeId)!;
  const away = getTeam(game.awayId)!;
  const played = game.homeScore !== undefined && game.awayScore !== undefined;
  const homeWins = played && game.homeScore! > game.awayScore!;
  const awayWins = played && game.awayScore! > game.homeScore!;

  const row = (team: typeof home, score: number | undefined, winner: boolean) => (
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
    <article className={cn("rounded-xl border bg-card p-4 shadow-card transition-transform hover:-translate-y-0.5", className)}>
      <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-display font-semibold uppercase tracking-wider">
          Jornada {game.round} · {formatDate(game.date)}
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
      </div>
    </article>
  );
}
