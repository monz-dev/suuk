import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getStandings } from "@/lib/league-data";
import type { StandingsRowView } from "@/lib/public-data";
import { cn } from "@/lib/utils";
import { TeamBadge } from "./TeamBadge";

/**
 * Tabla de posiciones. Las páginas públicas pasan `rows` con datos reales;
 * sin `rows` usa los datos de ejemplo (solo el panel de administración).
 */
export function StandingsTable({
  limit,
  compact = false,
  rows: rowsProp,
  footnote = "Victoria = 2 pts · Derrota = 1 pt · Los primeros 4 clasifican a playoffs.",
}: {
  limit?: number;
  compact?: boolean;
  rows?: StandingsRowView[];
  footnote?: string | null;
}) {
  const rows: StandingsRowView[] = (rowsProp ?? getStandings()).slice(0, limit);
  const showStreak = rows.some((r) => r.streak);
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-navy hover:bg-navy">
            <TableHead className="w-10 text-navy-foreground/70">#</TableHead>
            <TableHead className="text-navy-foreground/70">Equipo</TableHead>
            <TableHead className="text-center text-navy-foreground/70">JJ</TableHead>
            <TableHead className="text-center text-navy-foreground/70">G</TableHead>
            <TableHead className="text-center text-navy-foreground/70">P</TableHead>
            {!compact && (
              <>
                <TableHead className="hidden text-center text-navy-foreground/70 md:table-cell">PF</TableHead>
                <TableHead className="hidden text-center text-navy-foreground/70 md:table-cell">PC</TableHead>
                <TableHead className="hidden text-center text-navy-foreground/70 sm:table-cell">Dif</TableHead>
                {showStreak && <TableHead className="hidden text-center text-navy-foreground/70 sm:table-cell">Racha</TableHead>}
              </>
            )}
            <TableHead className="text-center font-bold text-orange">Pts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={r.team.id}>
              <TableCell>
                <span
                  className={cn(
                    "scoreboard inline-flex size-6 items-center justify-center rounded text-sm",
                    i < 4 ? "bg-orange text-orange-foreground" : "text-muted-foreground",
                  )}
                >
                  {i + 1}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2.5">
                  <TeamBadge team={r.team} size="sm" />
                  <span className="font-semibold text-navy">{r.team.name}</span>
                </div>
              </TableCell>
              <TableCell className="text-center tabular-nums">{r.played}</TableCell>
              <TableCell className="text-center tabular-nums">{r.wins}</TableCell>
              <TableCell className="text-center tabular-nums">{r.losses}</TableCell>
              {!compact && (
                <>
                  <TableCell className="hidden text-center tabular-nums md:table-cell">{r.pointsFor}</TableCell>
                  <TableCell className="hidden text-center tabular-nums md:table-cell">{r.pointsAgainst}</TableCell>
                  <TableCell
                    className={cn(
                      "hidden text-center tabular-nums sm:table-cell",
                      r.diff > 0 ? "text-success" : r.diff < 0 ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {r.diff > 0 ? `+${r.diff}` : r.diff}
                  </TableCell>
                  {showStreak && (
                    <TableCell className="hidden text-center sm:table-cell">
                      <span className={cn("font-semibold", r.streak?.startsWith("G") ? "text-success" : "text-destructive")}>
                        {r.streak ?? "-"}
                      </span>
                    </TableCell>
                  )}
                </>
              )}
              <TableCell className="scoreboard text-center text-lg text-navy">{r.tablePoints}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {footnote && <p className="border-t px-4 py-2 text-xs text-muted-foreground">{footnote}</p>}
    </div>
  );
}
