import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { FormDialog } from "@/components/admin/FormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { games, referees } from "@/lib/league-data";
import { notifyPending } from "@/lib/pending";

export const Route = createFileRoute("/admin/arbitros")({
  head: () => ({
    meta: [
      { title: "Árbitros · Administración Liga Camargo" },
      { name: "description", content: "Registro de árbitros y partidos asignados en la temporada." },
      { property: "og:title", content: "Árbitros · Administración Liga Camargo" },
      { property: "og:description", content: "Gestión del cuerpo arbitral de la liga." },
    ],
  }),
  component: AdminReferees,
});

function AdminReferees() {
  return (
    <>
      <AdminPageHeader
        title="Árbitros"
        description={`${referees.length} árbitros registrados.`}
        actions={
          <FormDialog
            triggerLabel="Nuevo árbitro"
            title="Registrar árbitro"
            fields={[
              { name: "name", label: "Nombre completo", type: "text" },
              {
                name: "level",
                label: "Nivel",
                type: "select",
                options: [
                  { value: "Principal", label: "Principal" },
                  { value: "Auxiliar", label: "Auxiliar" },
                ],
                half: true,
              },
              { name: "phone", label: "Teléfono", type: "text", placeholder: "648 000 0000", half: true },
            ]}
          />
        }
      />
      <Panel>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Árbitro</TableHead>
              <TableHead>Nivel</TableHead>
              <TableHead className="text-center">Dirigidos</TableHead>
              <TableHead className="text-center">Pendientes</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {referees.map((r) => {
              const assigned = games.filter((g) => g.referee === r.name);
              const done = assigned.filter((g) => g.status === "final").length;
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-semibold text-navy">{r.name}</TableCell>
                  <TableCell>
                    <Badge variant={r.level === "Principal" ? "orange" : "muted"}>{r.level}</Badge>
                  </TableCell>
                  <TableCell className="scoreboard text-center text-lg text-navy">{done}</TableCell>
                  <TableCell className="scoreboard text-center text-lg text-orange">{assigned.length - done}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => notifyPending("Editar árbitro")}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Eliminar" onClick={() => notifyPending("Eliminar árbitro")}>
                        <Trash2 className="text-destructive" />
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
