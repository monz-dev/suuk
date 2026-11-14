import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { FormDialog } from "@/components/admin/FormDialog";
import { FilterChip } from "@/components/site/FilterChip";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getTeam, players, teams } from "@/lib/league-data";
import { notifyPending } from "@/lib/pending";

export const Route = createFileRoute("/admin/jugadores")({
  head: () => ({
    meta: [
      { title: "Jugadores · Administración Liga Camargo" },
      { name: "description", content: "Registro de jugadores por equipo con sus estadísticas de temporada." },
      { property: "og:title", content: "Jugadores · Administración Liga Camargo" },
      { property: "og:description", content: "Gestión de jugadores inscritos." },
    ],
  }),
  component: AdminPlayers,
});

const positionOptions = ["Base", "Escolta", "Alero", "Ala-pívot", "Pívot"].map((p) => ({ value: p, label: p }));

function AdminPlayers() {
  const [teamId, setTeamId] = useState("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = players.filter((p) => (teamId === "all" || p.teamId === teamId) && (!q || p.name.toLowerCase().includes(q)));

  return (
    <>
      <AdminPageHeader
        title="Jugadores"
        description={`${players.length} jugadores registrados en ${teams.length} equipos.`}
        actions={
          <FormDialog
            triggerLabel="Nuevo jugador"
            title="Registrar jugador"
            fields={[
              { name: "name", label: "Nombre completo", type: "text" },
              { name: "team", label: "Equipo", type: "select", options: teams.map((t) => ({ value: t.id, label: t.name })) },
              { name: "number", label: "Número", type: "number", placeholder: "23", half: true },
              { name: "position", label: "Posición", type: "select", options: positionOptions, half: true },
            ]}
          />
        }
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar jugador" className="bg-card pl-9" aria-label="Buscar jugador" />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          <FilterChip active={teamId === "all"} onClick={() => setTeamId("all")}>
            Todos
          </FilterChip>
          {teams.map((t) => (
            <FilterChip key={t.id} active={teamId === t.id} onClick={() => setTeamId(t.id)}>
              {t.short}
            </FilterChip>
          ))}
        </div>
      </div>
      <Panel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Jugador</TableHead>
              <TableHead className="hidden md:table-cell">Equipo</TableHead>
              <TableHead className="hidden sm:table-cell">Posición</TableHead>
              <TableHead className="text-center">PJ</TableHead>
              <TableHead className="text-center">PPJ</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((p) => {
              const team = getTeam(p.teamId)!;
              return (
                <TableRow key={p.id}>
                  <TableCell className="scoreboard text-lg text-navy">{p.number}</TableCell>
                  <TableCell className="font-semibold text-navy">{p.name}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex items-center gap-2">
                      <TeamBadge team={team} size="sm" /> {team.name}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{p.position}</TableCell>
                  <TableCell className="text-center tabular-nums">{p.games}</TableCell>
                  <TableCell className="scoreboard text-center text-lg text-orange">{(p.points / p.games).toFixed(1)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => notifyPending("Editar jugador")}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Eliminar" onClick={() => notifyPending("Eliminar jugador")}>
                        <Trash2 className="text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No se encontraron jugadores.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
