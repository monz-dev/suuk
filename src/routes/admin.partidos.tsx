import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, UserCheck, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminFormDialog, type AdminField } from "@/components/admin/AdminFormDialog";
import { FriendlyMatchDialog } from "@/components/admin/FriendlyMatchDialog";
import { AdminPageHeader, Panel } from "@/components/admin/AdminPageHeader";
import { MatchStatusBadge } from "@/components/admin/MatchStatusBadge";
import { FilterChip } from "@/components/site/FilterChip";
import { TeamBadge } from "@/components/site/TeamBadge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  adminAssignReferee,
  adminCancelMatch,
  adminCreateMatch,
  adminGetFriendlyStats,
  adminListMatches,
  adminListPlayers,
  adminListReferees,
  adminListTeams,
  adminListTournaments,
  adminUpdateMatchSchedule,
} from "@/lib/admin.functions";
import type { AdminMatch } from "@/lib/admin-types";
import { toBadgeTeam } from "@/lib/admin-view";
import { useAuth } from "@/lib/auth-context";
import { formatDate } from "@/lib/public-data";

export const Route = createFileRoute("/admin/partidos")({
  head: () => ({
    meta: [
      { title: "Partidos · Administración" },
      { name: "description", content: "Programa partidos, asigna árbitros y revisa marcadores." },
      { property: "og:title", content: "Partidos · Administración" },
      { property: "og:description", content: "Gestión del calendario de la liga." },
    ],
  }),
  component: AdminGames,
});

const filters = [
  { value: "all", label: "Todos" },
  { value: "scheduled", label: "Programados" },
  { value: "live", label: "En vivo" },
  { value: "finished", label: "Finalizados" },
  { value: "cancelled", label: "Cancelados" },
] as const;

const NO_REFEREE = "__none__";
const NO_TOURNAMENT = "__none__";

function tournamentIdFromValue(value: string | undefined): string | null {
  return value && value !== NO_TOURNAMENT ? value : null;
}

function AdminGames() {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string>("all");
  const [editingMatch, setEditingMatch] = useState<AdminMatch | null>(null);

  const matches = useQuery({
    queryKey: ["admin", "matches"],
    queryFn: () => adminListMatches({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const teams = useQuery({
    queryKey: ["admin", "teams"],
    queryFn: () => adminListTeams({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const referees = useQuery({
    queryKey: ["admin", "referees"],
    queryFn: () => adminListReferees({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const tournaments = useQuery({
    queryKey: ["admin", "tournaments"],
    queryFn: () => adminListTournaments({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const players = useQuery({
    queryKey: ["admin", "players"],
    queryFn: () => adminListPlayers({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const friendlyStats = useQuery({
    queryKey: ["admin", "friendly-stats"],
    queryFn: () => adminGetFriendlyStats({ data: { accessToken: accessToken! } }),
    enabled: Boolean(accessToken),
  });

  const teamRows = (teams.data ?? []).filter((team) => team.active);
  const refereeRows = (referees.data ?? []).filter((referee) => referee.active);
  const tournamentRows = tournaments.data ?? [];
  const all = matches.data ?? [];
  const list = filter === "all" ? all : all.filter((match) => match.status === filter);

  const teamOptions = teamRows.map((team) => ({ value: team.id, label: team.name }));
  const refereeOptions = [
    { value: NO_REFEREE, label: "Sin árbitro" },
    ...refereeRows.map((referee) => ({ value: referee.id, label: referee.fullName })),
  ];
  const tournamentOptions = [
    { value: NO_TOURNAMENT, label: "Sin torneo" },
    ...tournamentRows.map((tournament) => ({ value: tournament.id, label: tournament.name })),
  ];

  const refreshMatches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "matches"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "friendly-stats"] }),
    ]);
  };

  const refreshTeams = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "teams"] });
  };

  const refreshPlayers = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "players"] });
  };

  const cancel = async (match: AdminMatch) => {
    try {
      await adminCancelMatch({ data: { accessToken: accessToken!, matchId: match.id } });
      await refreshMatches();
      toast.success("Partido cancelado");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo cancelar el partido.");
    }
  };

  const editMatchFields: AdminField[] = editingMatch
    ? [
        ...(editingMatch.isFriendly
          ? []
          : [
              {
                name: "homeTeamId",
                label: "Equipo local",
                type: "select" as const,
                options: teamOptions,
                half: true,
                required: true,
              },
              {
                name: "awayTeamId",
                label: "Equipo visitante",
                type: "select" as const,
                options: teamOptions,
                half: true,
                required: true,
              },
            ]),
        { name: "date", label: "Fecha", type: "date" as const, half: true, required: true },
        { name: "time", label: "Hora", type: "time" as const, half: true, required: true },
        { name: "court", label: "Sede", type: "text" as const, required: true },
        ...(editingMatch.isFriendly
          ? []
          : [
              {
                name: "tournamentId",
                label: "Torneo",
                type: "select" as const,
                options: tournamentOptions,
              },
              {
                name: "round",
                label: "Jornada",
                type: "number" as const,
                placeholder: "1",
                half: true,
              },
              {
                name: "refereeId",
                label: "Árbitro",
                type: "select" as const,
                options: refereeOptions,
                half: true,
              },
            ]),
      ]
    : [];

  const editMatchInitial = editingMatch
    ? {
        homeTeamId: editingMatch.home?.id ?? "",
        awayTeamId: editingMatch.away?.id ?? "",
        date: editingMatch.date,
        time: editingMatch.time,
        court: editingMatch.court,
        tournamentId: editingMatch.tournamentId ?? NO_TOURNAMENT,
        round: editingMatch.round != null ? String(editingMatch.round) : "",
        refereeId: editingMatch.refereeId ?? NO_REFEREE,
      }
    : undefined;

  return (
    <>
      <AdminPageHeader
        title="Partidos"
        description="Calendario, sedes, árbitros y marcadores."
        actions={
          <>
            <AdminFormDialog
              triggerLabel="Nuevo partido"
              title="Programar partido"
              description="Define equipos, fecha, horario, torneo y árbitro."
              submitLabel="Programar"
              initial={{ tournamentId: NO_TOURNAMENT }}
              fields={[
                {
                  name: "homeTeamId",
                  label: "Equipo local",
                  type: "select",
                  options: teamOptions,
                  half: true,
                  required: true,
                },
                {
                  name: "awayTeamId",
                  label: "Equipo visitante",
                  type: "select",
                  options: teamOptions,
                  half: true,
                  required: true,
                },
                { name: "date", label: "Fecha", type: "date", half: true, required: true },
                { name: "time", label: "Hora", type: "time", half: true, required: true },
                {
                  name: "court",
                  label: "Sede",
                  type: "text",
                  placeholder: "Gimnasio Municipal",
                  required: true,
                },
                {
                  name: "tournamentId",
                  label: "Torneo",
                  type: "select",
                  options: tournamentOptions,
                },
                { name: "round", label: "Jornada", type: "number", placeholder: "1", half: true },
                {
                  name: "refereeId",
                  label: "Árbitro",
                  type: "select",
                  options: refereeOptions,
                  half: true,
                },
              ]}
              onSubmit={async (values) => {
                const round = values["round"] ? Number(values["round"]) : null;
                const refereeId = values["refereeId"];
                await adminCreateMatch({
                  data: {
                    accessToken: accessToken!,
                    homeTeamId: values["homeTeamId"] ?? "",
                    awayTeamId: values["awayTeamId"] ?? "",
                    date: values["date"] ?? "",
                    time: values["time"] ?? "",
                    court: values["court"] ?? "",
                    tournamentId: tournamentIdFromValue(values["tournamentId"]),
                    round,
                    refereeId: refereeId && refereeId !== NO_REFEREE ? refereeId : null,
                  },
                });
                await refreshMatches();
                toast.success("Partido programado");
              }}
            />
            <FriendlyMatchDialog
              accessToken={accessToken!}
              teams={teams.data ?? []}
              players={players.data ?? []}
              onTeamsChanged={refreshTeams}
              onPlayersChanged={refreshPlayers}
              onCreated={async () => {
                await refreshMatches();
                toast.success("Partido amistoso programado");
              }}
            />
          </>
        }
      />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {filters.map((item) => (
          <FilterChip
            key={item.value}
            active={filter === item.value}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </FilterChip>
        ))}
      </div>
      <Panel>
        {matches.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando partidos...
          </div>
        ) : matches.isError ? (
          <p className="p-6 text-sm text-destructive">
            {matches.error instanceof Error
              ? matches.error.message
              : "No se pudieron cargar los partidos."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jornada</TableHead>
                <TableHead>Partido</TableHead>
                <TableHead className="hidden md:table-cell">Fecha</TableHead>
                <TableHead className="hidden lg:table-cell">Sede</TableHead>
                <TableHead className="hidden lg:table-cell">Árbitro</TableHead>
                <TableHead className="hidden xl:table-cell">Torneo</TableHead>
                <TableHead className="text-center">Marcador</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((match) => {
                const canEdit = match.status === "scheduled";
                const matchup = (
                  <>
                    <TeamBadge team={toBadgeTeam(match.home)} size="sm" />
                    <span className="hidden sm:inline">{match.home?.name ?? "Local"}</span>
                    <span className="text-muted-foreground">vs</span>
                    <span className="hidden sm:inline">{match.away?.name ?? "Visitante"}</span>
                    <TeamBadge team={toBadgeTeam(match.away)} size="sm" />
                  </>
                );
                return (
                  <TableRow
                    key={match.id}
                    className={
                      canEdit ? "cursor-pointer transition-colors hover:bg-muted/50" : undefined
                    }
                    onClick={canEdit ? () => setEditingMatch(match) : undefined}
                  >
                    <TableCell className="scoreboard text-lg text-navy">
                      {match.round ? `J${match.round}` : "—"}
                    </TableCell>
                    <TableCell>
                      {canEdit ? (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setEditingMatch(match);
                          }}
                          aria-label={`Editar partido: ${match.home?.name ?? "Local"} vs ${match.away?.name ?? "Visitante"}`}
                          className="flex items-center gap-2 rounded-sm text-left font-semibold text-navy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          {matchup}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 font-semibold text-navy">
                          {matchup}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-sm md:table-cell">
                      {formatDate(match.date)} · {match.time}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                      {match.court}
                    </TableCell>
                    <TableCell className="hidden text-sm lg:table-cell">
                      {match.refereeName ?? "Sin asignar"}
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">
                      {match.isFriendly ? (
                        <Badge variant="orange">Amistoso</Badge>
                      ) : (
                        (match.tournamentName ?? "—")
                      )}
                    </TableCell>
                    <TableCell className="scoreboard text-center text-lg text-navy">
                      {match.status === "finished" ? `${match.homeScore}-${match.awayScore}` : "–"}
                    </TableCell>
                    <TableCell>
                      <MatchStatusBadge status={match.status} />
                    </TableCell>
                    <TableCell onClick={(event) => event.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        {canEdit ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Editar partido"
                            onClick={() => setEditingMatch(match)}
                          >
                            <Pencil />
                          </Button>
                        ) : (
                          <AdminFormDialog
                            triggerLabel="Reprogramar"
                            title="Reprogramar partido"
                            submitLabel="Guardar cambios"
                            trigger={
                              <Button variant="ghost" size="icon" aria-label="Reprogramar partido">
                                <Pencil />
                              </Button>
                            }
                            initial={{
                              date: match.date,
                              time: match.time,
                              court: match.court,
                              tournamentId: match.tournamentId ?? NO_TOURNAMENT,
                            }}
                            fields={[
                              {
                                name: "date",
                                label: "Fecha",
                                type: "date",
                                half: true,
                                required: true,
                              },
                              {
                                name: "time",
                                label: "Hora",
                                type: "time",
                                half: true,
                                required: true,
                              },
                              { name: "court", label: "Sede", type: "text", required: true },
                              ...(match.isFriendly
                                ? []
                                : [
                                    {
                                      name: "tournamentId",
                                      label: "Torneo",
                                      type: "select" as const,
                                      options: tournamentOptions,
                                    },
                                  ]),
                            ]}
                            onSubmit={async (values) => {
                              await adminUpdateMatchSchedule({
                                data: {
                                  accessToken: accessToken!,
                                  matchId: match.id,
                                  date: values["date"] ?? "",
                                  time: values["time"] ?? "",
                                  court: values["court"] ?? "",
                                  tournamentId: match.isFriendly
                                    ? null
                                    : tournamentIdFromValue(values["tournamentId"]),
                                },
                              });
                              await refreshMatches();
                              toast.success("Partido reprogramado");
                            }}
                          />
                        )}
                        <AdminFormDialog
                          triggerLabel="Asignar árbitro"
                          title="Asignar árbitro"
                          submitLabel="Guardar asignación"
                          trigger={
                            <Button variant="ghost" size="icon" aria-label="Asignar árbitro">
                              <UserCheck />
                            </Button>
                          }
                          initial={{ refereeId: match.refereeId ?? NO_REFEREE }}
                          fields={[
                            {
                              name: "refereeId",
                              label: "Árbitro",
                              type: "select",
                              options: refereeOptions,
                              required: true,
                            },
                          ]}
                          onSubmit={async (values) => {
                            await adminAssignReferee({
                              data: {
                                accessToken: accessToken!,
                                matchId: match.id,
                                refereeId:
                                  values["refereeId"] === NO_REFEREE
                                    ? null
                                    : (values["refereeId"] ?? null),
                              },
                            });
                            await refreshMatches();
                            toast.success("Asignación actualizada");
                          }}
                        />
                        {match.status !== "cancelled" && match.status !== "finished" && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label="Cancelar partido">
                                <XCircle className="text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>¿Cancelar este partido?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  El partido quedará marcado como cancelado y dejará de aparecer
                                  como pendiente para los árbitros.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Volver</AlertDialogCancel>
                                <AlertDialogAction onClick={() => cancel(match)}>
                                  Cancelar partido
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {list.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                    No hay partidos con este filtro.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Panel>
      <Panel title="Estadísticas de amistosos" className="mt-6">
        {friendlyStats.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Cargando estadísticas...
          </div>
        ) : friendlyStats.isError ? (
          <p className="p-6 text-sm text-destructive">
            {friendlyStats.error instanceof Error
              ? friendlyStats.error.message
              : "No se pudieron cargar las estadísticas de amistosos."}
          </p>
        ) : !friendlyStats.data ||
          (friendlyStats.data.teams.length === 0 && friendlyStats.data.players.length === 0) ? (
          <p className="p-6 text-sm text-muted-foreground">
            Aún no hay estadísticas de partidos amistosos finalizados.
          </p>
        ) : (
          <div className="space-y-6 p-4">
            {friendlyStats.data.teams.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-bold uppercase text-navy">Equipos</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Equipo</TableHead>
                      <TableHead className="text-center">JJ</TableHead>
                      <TableHead className="text-center">G</TableHead>
                      <TableHead className="text-center">P</TableHead>
                      <TableHead className="text-center">PF</TableHead>
                      <TableHead className="text-center">PC</TableHead>
                      <TableHead className="text-center">DIF</TableHead>
                      <TableHead className="text-center">FT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {friendlyStats.data.teams.map((team) => (
                      <TableRow key={team.teamId}>
                        <TableCell className="font-semibold text-navy">{team.teamName}</TableCell>
                        <TableCell className="scoreboard text-center">{team.gamesPlayed}</TableCell>
                        <TableCell className="scoreboard text-center">{team.gamesWon}</TableCell>
                        <TableCell className="scoreboard text-center">{team.gamesLost}</TableCell>
                        <TableCell className="scoreboard text-center">{team.pointsFor}</TableCell>
                        <TableCell className="scoreboard text-center">
                          {team.pointsAgainst}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {team.pointDifference}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {team.technicalFouls}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {friendlyStats.data.players.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-bold uppercase text-navy">Jugadores</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Jugador</TableHead>
                      <TableHead>Equipo</TableHead>
                      <TableHead className="text-center">JJ</TableHead>
                      <TableHead className="text-center">G</TableHead>
                      <TableHead className="text-center">P</TableHead>
                      <TableHead className="text-center">PTS</TableHead>
                      <TableHead className="text-center">3PT</TableHead>
                      <TableHead className="text-center">2PT</TableHead>
                      <TableHead className="text-center">TL</TableHead>
                      <TableHead className="text-center">FP</TableHead>
                      <TableHead className="text-center">FT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {friendlyStats.data.players.map((player) => (
                      <TableRow key={`${player.playerId}-${player.teamId}`}>
                        <TableCell className="font-semibold text-navy">
                          {player.playerName}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{player.teamName}</TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.gamesPlayed}
                        </TableCell>
                        <TableCell className="scoreboard text-center">{player.gamesWon}</TableCell>
                        <TableCell className="scoreboard text-center">{player.gamesLost}</TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.totalPoints}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.threePointers}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.twoPointers}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.freeThrows}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.personalFouls}
                        </TableCell>
                        <TableCell className="scoreboard text-center">
                          {player.technicalFouls}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}
      </Panel>
      {editingMatch && (
        <AdminFormDialog
          key={editingMatch.id}
          open
          hideTrigger
          onOpenChange={(open) => {
            if (!open) setEditingMatch(null);
          }}
          triggerLabel="Editar partido"
          title="Editar partido"
          description="Actualiza equipos, fecha, sede, jornada y árbitro."
          submitLabel="Guardar cambios"
          fields={editMatchFields}
          initial={editMatchInitial ?? {}}
          onSubmit={async (values) => {
            await adminUpdateMatchSchedule({
              data: {
                accessToken: accessToken!,
                matchId: editingMatch.id,
                date: values["date"] ?? "",
                time: values["time"] ?? "",
                court: values["court"] ?? "",
                tournamentId: editingMatch.isFriendly
                  ? null
                  : tournamentIdFromValue(values["tournamentId"]),
                ...(editingMatch.isFriendly
                  ? {}
                  : {
                      homeTeamId: values["homeTeamId"] ?? "",
                      awayTeamId: values["awayTeamId"] ?? "",
                      round: values["round"] ? Number(values["round"]) : null,
                      refereeId:
                        values["refereeId"] === NO_REFEREE ? null : (values["refereeId"] ?? null),
                    }),
              },
            });
            await refreshMatches();
            toast.success("Partido actualizado");
          }}
        />
      )}
    </>
  );
}
