import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FilterChip } from "@/components/site/FilterChip";
import { PublicShell } from "@/components/site/PublicShell";
import { PageHero, SectionHeading } from "@/components/site/SectionHeading";
import { StandingsTable } from "@/components/site/StandingsTable";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLeaders, statLabels, type StatKey } from "@/lib/league-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/estadisticas")({
  head: () => ({
    meta: [
      { title: "Estadísticas · Liga Municipal de Básquetbol Camargo" },
      { name: "description", content: "Líderes en puntos, rebotes, asistencias y triples, además de la tabla general." },
      { property: "og:title", content: "Estadísticas · Liga Camargo" },
      { property: "og:description", content: "Líderes individuales y tabla general de la temporada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StatsPage,
});

const statKeys = Object.keys(statLabels) as StatKey[];

function StatsPage() {
  const [stat, setStat] = useState<StatKey>("points");
  const leaders = getLeaders(stat, 10);
  const top3 = leaders.slice(0, 3);

  return (
    <PublicShell>
      <PageHero eyebrow="Temporada 2026" title="Estadísticas" description="Líderes individuales por juego y tabla general de la liga." />
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 md:px-6">
        <section>
          <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
            {statKeys.map((k) => (
              <FilterChip key={k} active={stat === k} onClick={() => setStat(k)}>
                {statLabels[k].label}
              </FilterChip>
            ))}
          </div>

          <div className="mb-8 grid gap-4 md:grid-cols-3">
            {top3.map((l, i) => (
              <div
                key={l.player.id}
                className={cn(
                  "relative overflow-hidden rounded-xl p-6 shadow-card",
                  i === 0 ? "court-lines bg-gradient-navy text-navy-foreground" : "border bg-card",
                )}
              >
                <span className={cn("scoreboard absolute right-4 top-3 text-6xl", i === 0 ? "text-orange/40" : "text-muted")}>
                  {i + 1}
                </span>
                <TeamBadge team={l.team} size="lg" />
                <p className={cn("mt-4 text-xl font-bold", i === 0 ? "" : "text-navy")}>{l.player.name}</p>
                <p className={cn("text-sm", i === 0 ? "text-navy-foreground/70" : "text-muted-foreground")}>
                  #{l.player.number} · {l.team.name} · {l.player.position}
                </p>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className={cn("scoreboard text-5xl", i === 0 ? "text-orange" : "text-navy")}>{l.perGame.toFixed(1)}</span>
                  <span className={cn("font-display text-sm font-semibold uppercase", i === 0 ? "text-navy-foreground/70" : "text-muted-foreground")}>
                    {statLabels[stat].short}
                  </span>
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-navy hover:bg-navy">
                  <TableHead className="w-10 text-navy-foreground/70">#</TableHead>
                  <TableHead className="text-navy-foreground/70">Jugador</TableHead>
                  <TableHead className="hidden text-navy-foreground/70 sm:table-cell">Equipo</TableHead>
                  <TableHead className="text-center text-navy-foreground/70">JJ</TableHead>
                  <TableHead className="text-center text-navy-foreground/70">Total</TableHead>
                  <TableHead className="text-center font-bold text-orange">{statLabels[stat].short}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaders.map((l, i) => (
                  <TableRow key={l.player.id}>
                    <TableCell className="scoreboard text-muted-foreground">{i + 1}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <TeamBadge team={l.team} size="sm" className="sm:hidden" />
                        <div>
                          <p className="font-semibold text-navy">{l.player.name}</p>
                          <p className="text-xs text-muted-foreground">#{l.player.number} · {l.player.position}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="flex items-center gap-2">
                        <TeamBadge team={l.team} size="sm" /> {l.team.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-center tabular-nums">{l.player.games}</TableCell>
                    <TableCell className="text-center tabular-nums">{l.total}</TableCell>
                    <TableCell className="scoreboard text-center text-xl text-navy">{l.perGame.toFixed(1)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <section>
          <SectionHeading eyebrow="Clasificación" title="Tabla general" />
          <StandingsTable />
        </section>
      </div>
    </PublicShell>
  );
}
