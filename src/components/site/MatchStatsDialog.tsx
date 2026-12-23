import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatLongDate, type MatchTeamStats, type PublicMatch } from "@/lib/public-data";
import { matchStatsQuery } from "@/lib/public-queries";
import { EmptyState } from "./EmptyState";
import { teamOrUnknown } from "./GameCard";
import { TeamBadge } from "./TeamBadge";

function TeamStatsBlock({
  team,
  stats,
}: {
  team: ReturnType<typeof teamOrUnknown>;
  stats: MatchTeamStats;
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-lg font-extrabold uppercase text-navy">
          <TeamBadge team={team} size="sm" />
          {team.name} ({stats.totalPoints} pts)
        </h3>
        <p className="text-xs text-muted-foreground">
          Faltas de equipo: <span className="font-bold text-navy">{stats.totalFouls}</span>
        </p>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-navy hover:bg-navy">
              <TableHead className="text-navy-foreground/70">Jugador</TableHead>
              <TableHead className="text-center text-navy-foreground/70">Triples</TableHead>
              <TableHead className="text-center text-navy-foreground/70">Dobles</TableHead>
              <TableHead className="text-center text-navy-foreground/70">Libres</TableHead>
              <TableHead className="text-center text-navy-foreground/70">Faltas</TableHead>
              <TableHead className="text-center font-bold text-orange">Puntos</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats.players.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                  Sin jugadas registradas para este equipo.
                </TableCell>
              </TableRow>
            ) : (
              stats.players.map((p) => (
                <TableRow key={p.playerId}>
                  <TableCell>
                    <span className="font-semibold text-navy">{p.playerName}</span>
                    {p.number !== null && (
                      <span className="ml-1.5 text-xs text-muted-foreground">#{p.number}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center tabular-nums">{p.threePointers}</TableCell>
                  <TableCell className="text-center tabular-nums">{p.twoPointers}</TableCell>
                  <TableCell className="text-center tabular-nums">{p.freeThrows}</TableCell>
                  <TableCell
                    className="text-center tabular-nums"
                    title={`Personales: ${p.personalFouls} · Técnicas: ${p.technicalFouls}`}
                  >
                    {p.fouls}
                  </TableCell>
                  <TableCell className="scoreboard text-center text-navy">{p.points}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-semibold">Total equipo</TableCell>
              <TableCell className="text-center tabular-nums">{stats.threePointers}</TableCell>
              <TableCell className="text-center tabular-nums">{stats.twoPointers}</TableCell>
              <TableCell className="text-center tabular-nums">{stats.freeThrows}</TableCell>
              <TableCell className="text-center tabular-nums">{stats.totalFouls}</TableCell>
              <TableCell className="scoreboard text-center text-navy">{stats.totalPoints}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </section>
  );
}

export function MatchStatsDialog({
  game,
  leagueSlug,
  onClose,
}: {
  game: PublicMatch | null;
  leagueSlug?: string | undefined;
  onClose: () => void;
}) {
  const query = useQuery({
    ...matchStatsQuery(leagueSlug, game?.id ?? ""),
    enabled: Boolean(game),
  });

  const home = game ? teamOrUnknown(game.home) : null;
  const away = game ? teamOrUnknown(game.away) : null;

  return (
    <Dialog
      open={Boolean(game)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        {game && home && away && (
          <>
            <DialogHeader>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-orange">
                Estadísticas del partido
              </p>
              <DialogTitle className="font-display text-2xl font-extrabold uppercase text-navy">
                {home.name} {game.homeScore} – {game.awayScore} {away.name}
              </DialogTitle>
              <DialogDescription>
                {game.round !== null ? `Jornada ${game.round} · ` : ""}
                {formatLongDate(game.date)} · {game.time} h · {game.venue}
              </DialogDescription>
            </DialogHeader>

            {query.status === "pending" ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Cargando estadísticas…
              </p>
            ) : query.status === "error" ? (
              <div className="py-10 text-center">
                <p className="font-display text-lg font-bold uppercase text-navy">
                  No se pudieron cargar las estadísticas.
                </p>
                <p className="mt-2 break-words text-xs text-muted-foreground">
                  {query.error instanceof Error ? query.error.message : String(query.error)}
                </p>
              </div>
            ) : query.data === null ? (
              <EmptyState title="Sin estadísticas">
                No hay jugadas registradas para este partido.
              </EmptyState>
            ) : (
              <div className="space-y-6">
                <TeamStatsBlock team={home} stats={query.data.home} />
                <TeamStatsBlock team={away} stats={query.data.away} />
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
