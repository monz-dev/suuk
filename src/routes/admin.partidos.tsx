import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Pencil } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { FormDialog } from "@/components/admin/FormDialog";
import { FilterChip } from "@/components/site/FilterChip";
import { StatusBadge } from "@/components/site/GameCard";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, games, getTeam, referees, teams, type GameStatus } from "@/lib/league-data";
import { notifyPending } from "@/lib/pending";

export const Route = createFileRoute("/admin/partidos")({
  head: () => ({
    meta: [
      { title: "Partidos · Administración Liga Camargo" },
      { name: "description", content: "Programa partidos, asigna árbitros y revisa marcadores." },
      { property: "og:title", content: "Partidos · Administración Liga Camargo" },
      { property: "og:description", content: "Gestión del calendario de la liga." },
    ],
  }),
  component: AdminGames,
});

const filters: { value: GameStatus | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "programado", label: "Programados" },
  { value: "en_vivo", label: "En vivo" },
  { value: "final", label: "Finalizados" },
];

function AdminGames() {
  const [filter, setFilter] = useState<GameStatus | "all">("all");
  const list = filter === "all" ? games : games.filter((g) => g.status === filter);
  const teamOptions = teams.map((t) => ({ value: t.id, label: t.name }));

  return (
    <>
      <AdminPageHeader
        title="Partidos"
        description="Calendario, sedes, árbitros y marcadores."
        actions={
          <FormDialog
            triggerLabel="Nuevo partido"
            title="Programar partido"
            description="Define equipos, fecha, horario y árbitro."
            fields={[
              { name: "home", label: "Equipo local", type: "select", options: teamOptions, half: true },
              { name: "away", label: "Equipo visitante", type: "select", options: teamOptions, half: true },
              { name: "date", label: "Fecha", type: "date", half: true },
              { name: "time", label: "Hora", type: "time", half: true },
              { name: "venue", label: "Sede", type: "text", placeholder: "Gimnasio Municipal Camargo" },
              { name: "referee", label: "Árbitro", type: "select", options: referees.map((r) => ({ value: r.id, label: r.name })) },
            ]}
          />
        }
      />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {filters.map((f) => (
          <FilterChip key={f.value} active={filter === f.value} onClick={() => setFilter(f.value)}>
            {f.label}
          </FilterChip>
        ))}
      </div>
      <Panel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Jornada</TableHead>
              <TableHead>Partido</TableHead>
              <TableHead className="hidden md:table-cell">Fecha</TableHead>
              <TableHead className="hidden lg:table-cell">Sede</TableHead>
              <TableHead className="hidden lg:table-cell">Árbitro</TableHead>
              <TableHead className="text-center">Marcador</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((g) => {
              const home = getTeam(g.homeId)!;
              const away = getTeam(g.awayId)!;
              return (
                <TableRow key={g.id}>
                  <TableCell className="scoreboard text-lg text-navy">J{g.round}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 font-semibold text-navy">
                      <TeamBadge team={home} size="sm" />
                      <span className="hidden sm:inline">{home.short}</span>
                      <span className="text-muted-foreground">vs</span>
                      <span className="hidden sm:inline">{away.short}</span>
                      <TeamBadge team={away} size="sm" />
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">
                    {formatDate(g.date)} · {g.time}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{g.venue}</TableCell>
                  <TableCell className="hidden text-sm lg:table-cell">{g.referee}</TableCell>
                  <TableCell className="scoreboard text-center text-lg text-navy">
                    {g.homeScore !== undefined ? `${g.homeScore}-${g.awayScore}` : "–"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={g.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => notifyPending("Editar partido")}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Capturar" asChild>
                        <Link to="/arbitro/partido/$gameId" params={{ gameId: g.id }}>
                          <ClipboardList />
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
