import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Power, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminFormDialog } from "@/components/admin/AdminFormDialog";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { FilterChip } from "@/components/site/FilterChip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  adminCreatePlayer,
  adminListPlayers,
  adminListTeams,
  adminSetPlayerActive,
} from "@/lib/admin.functions";
import type { AdminPlayer } from "@/lib/admin-types";
import { useAuth } from "@/lib/auth-context";
import { teamShort } from "@/lib/public-data";

export const Route = createFileRoute("/admin/jugadores")({
  head: () => ({
    meta: [
      { title: "Jugadores · Administración" },
      {
        name: "description",
        content: "Registro de jugadores por equipo con sus estadísticas de temporada.",
      },
      { property: "og:title", content: "Jugadores · Administración" },
      { property: "og:description", content: "Gestión de jugadores inscritos." },
    ],
  }),
  component: AdminPlayers,
});

function AdminPlayers() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const [teamId, setTeamId] = useState("all");
  const [query, setQuery] = useState("");

  const players = useQuery({
    queryKey: ["admin", "players"],
    queryFn: () => adminListPlayers({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const teams = useQuery({
    queryKey: ["admin", "teams"],
    queryFn: () => adminListTeams({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const teamRows = teams.data ?? [];
  const rows = players.data ?? [];

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (player) =>
        (teamId === "all" || player.teamId === teamId) &&
        (!q || player.fullName.toLowerCase().includes(q)),
    );
  }, [rows, teamId, query]);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "players"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "teams"] }),
    ]);

  const toggle = async (player: AdminPlayer) => {
    try {
      await adminSetPlayerActive({
        data: { accessToken: accessToken!, playerId: player.id, active: !player.active },
      });
      await refresh();
      toast.success(player.active ? "Jugador dado de baja" : "Jugador reactivado");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo actualizar el jugador.");
    }
  };

  const teamOptions = teamRows
    .filter((team) => team.active)
    .map((team) => ({ value: team.id, label: team.name }));

  return (
    <>
      <AdminPageHeader
        title="Jugadores"
        description={`${rows.length} jugadores registrados en ${teamRows.length} equipos.`}
        actions={
          <AdminFormDialog
            triggerLabel="Nuevo jugador"
            title="Registrar jugador"
            description="El jugador quedará disponible para la plantilla de su equipo."
            fields={[
              { name: "fullName", label: "Nombre completo", type: "text", required: true },
              {
                name: "teamId",
                label: "Equipo",
                type: "select",
                options: teamOptions,
                required: true,
              },
              {
                name: "jerseyNumber",
                label: "Número",
                type: "number",
                placeholder: "23",
                half: true,
                required: true,
              },
              { name: "birthDate", label: "Fecha de nacimiento", type: "date", half: true },
            ]}
            onSubmit={async (values) => {
              await adminCreatePlayer({
                data: {
                  accessToken: accessToken!,
                  fullName: values.fullName,
                  teamId: values.teamId,
                  jerseyNumber: Number(values.jerseyNumber),
                  birthDate: values.birthDate || undefined,
                },
              });
              await refresh();
              toast.success("Jugador registrado");
            }}
          />
        }
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar jugador"
            className="bg-card pl-9"
            aria-label="Buscar jugador"
          />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          <FilterChip active={teamId === "all"} onClick={() => setTeamId("all")}>
            Todos
          </FilterChip>
          {teamRows.map((team) => (
            <FilterChip
              key={team.id}
              active={teamId === team.id}
              onClick={() => setTeamId(team.id)}
            >
              {teamShort(team.name)}
            </FilterChip>
          ))}
        </div>
      </div>
      <Panel>
        {players.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando jugadores...
          </div>
        ) : players.isError ? (
          <p className="p-6 text-sm text-destructive">
            {players.error instanceof Error
              ? players.error.message
              : "No se pudieron cargar los jugadores."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Jugador</TableHead>
                <TableHead className="hidden md:table-cell">Equipo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((player) => (
                <TableRow key={player.id}>
                  <TableCell className="scoreboard text-lg text-navy">
                    {player.jerseyNumber}
                  </TableCell>
                  <TableCell className="font-semibold text-navy">
                    <div className="flex items-center gap-2">
                      <span>{player.fullName}</span>
                      {player.friendlyOnly && (
                        <Badge variant="muted" className="text-[10px] uppercase">
                          Solo amistosos
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {player.teamName ?? "Sin equipo"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={player.active ? "orange" : "muted"} className="uppercase">
                      {player.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => toggle(player)}>
                        <Power /> {player.active ? "Dar de baja" : "Reactivar"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {list.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No se encontraron jugadores.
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
