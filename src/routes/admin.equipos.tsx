import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { FormDialog } from "@/components/admin/FormDialog";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPlayersByTeam, getStandings } from "@/lib/league-data";
import { notifyPending } from "@/lib/pending";

export const Route = createFileRoute("/admin/equipos")({
  head: () => ({
    meta: [
      { title: "Equipos · Administración Liga Camargo" },
      { name: "description", content: "Registro y edición de los equipos de la liga." },
      { property: "og:title", content: "Equipos · Administración Liga Camargo" },
      { property: "og:description", content: "Gestión de equipos inscritos." },
    ],
  }),
  component: AdminTeams,
});

function AdminTeams() {
  const rows = getStandings();
  return (
    <>
      <AdminPageHeader
        title="Equipos"
        description={`${rows.length} equipos inscritos en la temporada.`}
        actions={
          <FormDialog
            triggerLabel="Nuevo equipo"
            title="Registrar equipo"
            fields={[
              { name: "name", label: "Nombre del equipo", type: "text", placeholder: "Ej. Halcones" },
              { name: "short", label: "Abreviatura", type: "text", placeholder: "HAL", half: true },
              { name: "founded", label: "Año de fundación", type: "number", placeholder: "2026", half: true },
              { name: "coach", label: "Entrenador", type: "text" },
              {
                name: "category",
                label: "Categoría",
                type: "select",
                options: [
                  { value: "libre-varonil", label: "Libre Varonil" },
                  { value: "libre-femenil", label: "Libre Femenil" },
                  { value: "veteranos", label: "Veteranos" },
                  { value: "juvenil", label: "Juvenil" },
                ],
              },
            ]}
          />
        }
      />
      <Panel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Equipo</TableHead>
              <TableHead className="hidden md:table-cell">Entrenador</TableHead>
              <TableHead className="hidden lg:table-cell">Categoría</TableHead>
              <TableHead className="text-center">Jugadores</TableHead>
              <TableHead className="text-center">Récord</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ team, wins, losses }) => (
              <TableRow key={team.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <TeamBadge team={team} size="md" />
                    <div>
                      <p className="font-semibold text-navy">{team.name}</p>
                      <p className="text-xs text-muted-foreground">Desde {team.founded}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{team.coach}</TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">{team.category}</TableCell>
                <TableCell className="text-center tabular-nums">{getPlayersByTeam(team.id).length}</TableCell>
                <TableCell className="scoreboard text-center text-lg text-navy">
                  {wins}-{losses}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => notifyPending("Editar equipo")}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Eliminar" onClick={() => notifyPending("Eliminar equipo")}>
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
