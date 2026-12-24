import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Power, Shield } from "lucide-react";
import { toast } from "sonner";
import { AdminFormDialog } from "@/components/admin/AdminFormDialog";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { TeamEditDialog } from "@/components/admin/TeamEditDialog";
import { TeamBadge } from "@/components/site/TeamBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  adminCreateTeam,
  adminListPlayers,
  adminListTeams,
  adminSetTeamActive,
} from "@/lib/admin.functions";
import type { AdminTeam } from "@/lib/admin-types";
import { toBadgeTeam } from "@/lib/admin-view";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin/equipos")({
  head: () => ({
    meta: [
      { title: "Equipos · Administración" },
      { name: "description", content: "Registro y edición de los equipos de la liga." },
      { property: "og:title", content: "Equipos · Administración" },
      { property: "og:description", content: "Gestión de equipos inscritos." },
    ],
  }),
  component: AdminTeams,
});

function AdminTeams() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();

  const teams = useQuery({
    queryKey: ["admin", "teams"],
    queryFn: () => adminListTeams({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const players = useQuery({
    queryKey: ["admin", "players"],
    queryFn: () => adminListPlayers({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const rows = teams.data ?? [];
  const playerRows = players.data ?? [];
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "teams"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "players"] }),
    ]);
  };

  const toggle = async (team: AdminTeam) => {
    try {
      await adminSetTeamActive({
        data: { accessToken: accessToken!, teamId: team.id, active: !team.active },
      });
      await refresh();
      toast.success(team.active ? "Equipo dado de baja" : "Equipo reactivado");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo actualizar el equipo.");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Equipos"
        description={`${rows.length} equipos inscritos en la temporada.`}
        actions={
          <AdminFormDialog
            triggerLabel="Nuevo equipo"
            title="Registrar equipo"
            description="Agrega un equipo para que pueda recibir jugadores y partidos."
            fields={[
              {
                name: "name",
                label: "Nombre del equipo",
                type: "text",
                placeholder: "Ej. Halcones",
                required: true,
              },
              {
                name: "coachName",
                label: "Entrenador",
                type: "text",
                placeholder: "Nombre del entrenador",
              },
              {
                name: "uniformColor",
                label: "Color de uniforme",
                type: "text",
                placeholder: "Azul, rojo, verde...",
              },
            ]}
            onSubmit={async (values) => {
              await adminCreateTeam({
                data: {
                  accessToken: accessToken!,
                  name: values.name,
                  coachName: values.coachName,
                  uniformColor: values.uniformColor,
                },
              });
              await refresh();
              toast.success("Equipo registrado");
            }}
          />
        }
      />
      <Panel>
        {teams.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando equipos...
          </div>
        ) : teams.isError ? (
          <p className="p-6 text-sm text-destructive">
            {teams.error instanceof Error
              ? teams.error.message
              : "No se pudieron cargar los equipos."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipo</TableHead>
                <TableHead className="hidden md:table-cell">Entrenador</TableHead>
                <TableHead className="text-center">Jugadores</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((team) => (
                <TableRow key={team.id}>
                  <TableCell>
                    <TeamEditDialog
                      accessToken={accessToken!}
                      team={team}
                      players={playerRows}
                      onChanged={refresh}
                    >
                      <button
                        type="button"
                        title={`Editar ${team.name}`}
                        className="group flex items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <TeamBadge team={toBadgeTeam(team)} size="md" />
                        <div>
                          <p className="flex items-center gap-1.5 font-semibold text-navy group-hover:underline">
                            {team.name}
                            <Pencil className="size-3.5 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
                          </p>
                          {team.uniformColor && (
                            <p className="text-xs text-muted-foreground">
                              Uniforme {team.uniformColor}
                            </p>
                          )}
                        </div>
                      </button>
                    </TeamEditDialog>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{team.coachName ?? "—"}</TableCell>
                  <TableCell className="text-center tabular-nums">{team.playerCount}</TableCell>
                  <TableCell>
                    <Badge variant={team.active ? "orange" : "muted"} className="uppercase">
                      {team.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => toggle(team)}>
                        <Power /> {team.active ? "Dar de baja" : "Reactivar"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    <Shield className="mx-auto mb-2 size-6 text-muted-foreground" /> Aún no hay
                    equipos registrados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
