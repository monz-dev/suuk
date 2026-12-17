import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminFormDialog } from "@/components/admin/AdminFormDialog";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  adminCreateTournament,
  adminDeleteTournament,
  adminListTeams,
  adminListTournamentTeams,
  adminListTournaments,
  adminSetTournamentTeam,
  adminUpdateTournament,
} from "@/lib/admin.functions";
import type {
  AdminTournament,
  CreateTournamentInput,
  UpdateTournamentInput,
} from "@/lib/admin-types";
import { useAuth } from "@/lib/auth-context";
import { formatDate } from "@/lib/public-data";

export const Route = createFileRoute("/admin/torneos")({
  head: () => ({
    meta: [
      { title: "Torneos · Administración" },
      {
        name: "description",
        content: "Crea torneos, define su formato y puntaje e inscribe equipos.",
      },
      { property: "og:title", content: "Torneos · Administración" },
      { property: "og:description", content: "Gestión de torneos y equipos inscritos." },
    ],
  }),
  component: AdminTournaments,
});

const formatOptions = [
  { value: "round_robin", label: "Todos contra todos" },
  { value: "league", label: "Liga regular" },
  { value: "knockout", label: "Eliminación directa" },
];

const statusOptions = [
  { value: "draft", label: "Borrador" },
  { value: "active", label: "Activo" },
  { value: "finished", label: "Finalizado" },
];

function withCurrentOption(
  current: string,
  options: { value: string; label: string }[],
): { value: string; label: string }[] {
  if (options.some((option) => option.value === current)) return options;
  return [...options, { value: current, label: current }];
}

function formatLabel(value: string): string {
  return formatOptions.find((option) => option.value === value)?.label ?? value;
}

function statusLabel(value: string): string {
  return statusOptions.find((option) => option.value === value)?.label ?? value;
}

function TournamentStatusBadge({ status }: { status: string }) {
  const variant =
    status === "active" ? "success" : status === "finished" ? "secondary" : "outline";
  return (
    <Badge variant={variant} className="uppercase">
      {statusLabel(status)}
    </Badge>
  );
}

function parsePoints(value: string, label: string): number {
  const trimmed = value.trim();
  const num = Number(trimmed);
  if (!trimmed || !Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
    throw new Error(`${label} debe ser un número entero mayor o igual a 0.`);
  }
  return num;
}

function AdminTournaments() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [pendingTeamId, setPendingTeamId] = useState<string | null>(null);

  const tournaments = useQuery({
    queryKey: ["admin", "tournaments"],
    queryFn: () => adminListTournaments({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const teams = useQuery({
    queryKey: ["admin", "teams"],
    queryFn: () => adminListTeams({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const tournamentRows = tournaments.data ?? [];
  const effectiveId = selectedId ?? tournamentRows[0]?.id;

  const tournamentTeams = useQuery({
    queryKey: ["admin", "tournament-teams", effectiveId],
    queryFn: () =>
      adminListTournamentTeams({
        data: { accessToken: accessToken!, tournamentId: effectiveId! },
      }),
    enabled: Boolean(accessToken && effectiveId),
  });

  const teamRows = teams.data ?? [];
  const registeredIds = new Set((tournamentTeams.data ?? []).map((team) => team.teamId));
  const selectedTournament = tournamentRows.find((row) => row.id === effectiveId);

  const refreshTournaments = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "tournaments"] });
  };

  const refreshTournamentTeams = async (tournamentId: string | undefined) => {
    if (!tournamentId) return;
    await queryClient.invalidateQueries({
      queryKey: ["admin", "tournament-teams", tournamentId],
    });
  };

  const remove = async (tournament: AdminTournament) => {
    try {
      await adminDeleteTournament({
        data: { accessToken: accessToken!, tournamentId: tournament.id },
      });
      if (selectedId === tournament.id) setSelectedId(undefined);
      await refreshTournaments();
      toast.success("Torneo eliminado");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo eliminar el torneo.");
    }
  };

  const toggleTeam = async (teamId: string, registered: boolean) => {
    if (!effectiveId) return;
    setPendingTeamId(teamId);
    try {
      await adminSetTournamentTeam({
        data: { accessToken: accessToken!, tournamentId: effectiveId, teamId, registered },
      });
      await refreshTournamentTeams(effectiveId);
      toast.success(registered ? "Equipo inscrito" : "Equipo dado de baja");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo actualizar la inscripción.");
    } finally {
      setPendingTeamId(null);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Torneos"
        description="Crea torneos, define su formato y puntaje e inscribe equipos."
        actions={
          <AdminFormDialog
            triggerLabel="Nuevo torneo"
            title="Nuevo torneo"
            description="Define el formato, estado y sistema de puntos del torneo."
            submitLabel="Crear torneo"
            initial={{ format: "round_robin", status: "active", pointsWin: "2", pointsLoss: "1" }}
            fields={[
              { name: "name", label: "Nombre del torneo", type: "text", required: true },
              {
                name: "format",
                label: "Formato",
                type: "select",
                options: formatOptions,
                half: true,
                required: true,
              },
              {
                name: "status",
                label: "Estado",
                type: "select",
                options: statusOptions,
                half: true,
                required: true,
              },
              {
                name: "pointsWin",
                label: "Puntos por victoria",
                type: "number",
                half: true,
                placeholder: "2",
              },
              {
                name: "pointsLoss",
                label: "Puntos por derrota",
                type: "number",
                half: true,
                placeholder: "1",
              },
              { name: "startDate", label: "Fecha de inicio", type: "date", half: true },
              { name: "endDate", label: "Fecha de fin", type: "date", half: true },
            ]}
            onSubmit={async (values) => {
              const value = (key: string) => values[key] ?? "";
              const input: CreateTournamentInput = {
                name: value("name").trim(),
                format: value("format") || "round_robin",
                status: value("status") || "active",
                startDate: value("startDate").trim() || null,
                endDate: value("endDate").trim() || null,
              };
              if (value("pointsWin").trim()) {
                input.pointsWin = parsePoints(value("pointsWin"), "Los puntos por victoria");
              }
              if (value("pointsLoss").trim()) {
                input.pointsLoss = parsePoints(value("pointsLoss"), "Los puntos por derrota");
              }
              await adminCreateTournament({ data: { accessToken: accessToken!, ...input } });
              await refreshTournaments();
              toast.success("Torneo creado");
            }}
          />
        }
      />

      <Panel title="Torneos de la liga">
        {tournaments.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando torneos...
          </div>
        ) : tournaments.isError ? (
          <p className="p-6 text-sm text-destructive">
            {tournaments.error instanceof Error
              ? tournaments.error.message
              : "No se pudieron cargar los torneos."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Torneo</TableHead>
                <TableHead className="hidden md:table-cell">Formato</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden sm:table-cell">Puntos</TableHead>
                <TableHead className="hidden lg:table-cell">Fechas</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tournamentRows.map((tournament) => (
                <TableRow key={tournament.id}>
                  <TableCell className="font-semibold text-navy">{tournament.name}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {formatLabel(tournament.format)}
                  </TableCell>
                  <TableCell>
                    <TournamentStatusBadge status={tournament.status} />
                  </TableCell>
                  <TableCell className="hidden text-sm tabular-nums sm:table-cell">
                    V {tournament.pointsWin} · D {tournament.pointsLoss}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                    {tournament.startDate ? formatDate(tournament.startDate) : "—"}
                    {" → "}
                    {tournament.endDate ? formatDate(tournament.endDate) : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <AdminFormDialog
                        triggerLabel="Editar"
                        title="Editar torneo"
                        submitLabel="Guardar cambios"
                        trigger={
                          <Button variant="ghost" size="icon" aria-label="Editar torneo">
                            <Pencil />
                          </Button>
                        }
                        initial={{
                          name: tournament.name,
                          format: tournament.format,
                          status: tournament.status,
                          pointsWin: String(tournament.pointsWin),
                          pointsLoss: String(tournament.pointsLoss),
                          startDate: tournament.startDate ?? "",
                          endDate: tournament.endDate ?? "",
                        }}
                        fields={[
                          {
                            name: "name",
                            label: "Nombre del torneo",
                            type: "text",
                            required: true,
                          },
                          {
                            name: "format",
                            label: "Formato",
                            type: "select",
                            options: withCurrentOption(tournament.format, formatOptions),
                            half: true,
                            required: true,
                          },
                          {
                            name: "status",
                            label: "Estado",
                            type: "select",
                            options: withCurrentOption(tournament.status, statusOptions),
                            half: true,
                            required: true,
                          },
                          {
                            name: "pointsWin",
                            label: "Puntos por victoria",
                            type: "number",
                            half: true,
                            required: true,
                          },
                          {
                            name: "pointsLoss",
                            label: "Puntos por derrota",
                            type: "number",
                            half: true,
                            required: true,
                          },
                          { name: "startDate", label: "Fecha de inicio", type: "date", half: true },
                          { name: "endDate", label: "Fecha de fin", type: "date", half: true },
                        ]}
                        onSubmit={async (values) => {
                          const value = (key: string) => values[key] ?? "";
                          const input: UpdateTournamentInput = {
                            tournamentId: tournament.id,
                            name: value("name").trim(),
                            format: value("format"),
                            status: value("status"),
                            pointsWin: parsePoints(value("pointsWin"), "Los puntos por victoria"),
                            pointsLoss: parsePoints(value("pointsLoss"), "Los puntos por derrota"),
                            startDate: value("startDate").trim() || null,
                            endDate: value("endDate").trim() || null,
                          };
                          await adminUpdateTournament({
                            data: { accessToken: accessToken!, ...input },
                          });
                          await refreshTournaments();
                          toast.success("Torneo actualizado");
                        }}
                      />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Eliminar torneo">
                            <Trash2 className="text-destructive" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Eliminar este torneo?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Se eliminará «{tournament.name}» junto con sus equipos inscritos.
                              Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Volver</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove(tournament)}>
                              Eliminar torneo
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {tournamentRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    Aún no hay torneos. Crea el primero para inscribir equipos y programar
                    partidos.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Panel className="mt-6" title="Equipos por torneo">
        <div className="space-y-4 p-5">
          {tournamentRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Crea un torneo para poder inscribir equipos.
            </p>
          ) : (
            <>
              <div className="max-w-sm space-y-1.5">
                <p className="text-sm font-semibold text-navy">Torneo</p>
                <Select
                  value={effectiveId ?? ""}
                  onValueChange={(value) => setSelectedId(value)}
                >
                  <SelectTrigger aria-label="Seleccionar torneo">
                    <SelectValue placeholder="Seleccionar torneo" />
                  </SelectTrigger>
                  <SelectContent>
                    {tournamentRows.map((tournament) => (
                      <SelectItem key={tournament.id} value={tournament.id}>
                        {tournament.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {teams.isLoading || tournamentTeams.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Cargando equipos...
                </div>
              ) : teams.isError || tournamentTeams.isError ? (
                <p className="text-sm text-destructive">
                  {teams.error instanceof Error
                    ? teams.error.message
                    : tournamentTeams.error instanceof Error
                      ? tournamentTeams.error.message
                      : "No se pudieron cargar los equipos."}
                </p>
              ) : teamRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay equipos registrados en tu liga. Créalos primero en la sección Equipos.
                </p>
              ) : (
                <>
                  {selectedTournament && (
                    <p className="text-xs text-muted-foreground">
                      {registeredIds.size} de {teamRows.length} equipos inscritos en{" "}
                      <span className="font-semibold text-navy">{selectedTournament.name}</span>.
                    </p>
                  )}
                  <ul className="divide-y rounded-xl border">
                    {teamRows.map((team) => {
                      const registered = registeredIds.has(team.id);
                      const pending = pendingTeamId === team.id;
                      return (
                        <li
                          key={team.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                          <div>
                            <p className="font-semibold text-navy">{team.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {team.playerCount} jugadores
                              {team.active ? "" : " · Equipo inactivo"}
                            </p>
                          </div>
                          <Button
                            variant={registered ? "outline" : "orange"}
                            size="sm"
                            disabled={pending}
                            onClick={() => toggleTeam(team.id, !registered)}
                          >
                            {pending ? (
                              <Loader2 className="animate-spin" />
                            ) : registered ? (
                              <UserMinus />
                            ) : (
                              <UserPlus />
                            )}
                            {registered ? "Dar de baja" : "Inscribir"}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      </Panel>
    </>
  );
}
