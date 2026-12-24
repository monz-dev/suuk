import { Loader2, Power, UserMinus, UserPlus } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TeamBadge } from "@/components/site/TeamBadge";
import {
  adminCreatePlayer,
  adminSetPlayerActive,
  adminSetPlayerTeam,
  adminUpdateTeam,
} from "@/lib/admin.functions";
import type { AdminPlayer, AdminTeam } from "@/lib/admin-types";
import { toBadgeTeam } from "@/lib/admin-view";

interface TeamEditDialogProps {
  accessToken: string;
  team: AdminTeam;
  players: AdminPlayer[];
  onChanged: () => Promise<void> | void;
  children: ReactNode;
}

export function TeamEditDialog({
  accessToken,
  team,
  players,
  onChanged,
  children,
}: TeamEditDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(team.name);
  const [coachName, setCoachName] = useState(team.coachName ?? "");
  const [uniformColor, setUniformColor] = useState(team.uniformColor ?? "");
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamBusy, setTeamBusy] = useState(false);

  const [playerName, setPlayerName] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [playerBusy, setPlayerBusy] = useState(false);

  const [freeAgentId, setFreeAgentId] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);

  const roster = players
    .filter((player) => player.teamId === team.id)
    .sort((a, b) => a.jerseyNumber - b.jerseyNumber || a.fullName.localeCompare(b.fullName, "es"));
  const freeAgents = players
    .filter((player) => player.teamId === null)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "es"));

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setName(team.name);
      setCoachName(team.coachName ?? "");
      setUniformColor(team.uniformColor ?? "");
      setTeamError(null);
      setPlayerError(null);
    }
  };

  const saveTeam = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTeamError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setTeamError("El nombre del equipo es obligatorio.");
      return;
    }
    setTeamBusy(true);
    try {
      await adminUpdateTeam({
        data: {
          accessToken,
          teamId: team.id,
          name: trimmedName,
          coachName: coachName.trim(),
          uniformColor: uniformColor.trim(),
        },
      });
      await onChanged();
      toast.success("Equipo actualizado");
    } catch (cause) {
      setTeamError(cause instanceof Error ? cause.message : "No se pudo actualizar el equipo.");
    } finally {
      setTeamBusy(false);
    }
  };

  const toggleActive = async (player: AdminPlayer) => {
    setRowBusyId(player.id);
    try {
      await adminSetPlayerActive({
        data: { accessToken, playerId: player.id, active: !player.active },
      });
      await onChanged();
      toast.success(player.active ? "Jugador dado de baja" : "Jugador reactivado");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo actualizar el jugador.");
    } finally {
      setRowBusyId(null);
    }
  };

  const removeFromTeam = async (player: AdminPlayer) => {
    setRowBusyId(player.id);
    try {
      await adminSetPlayerTeam({
        data: { accessToken, playerId: player.id, teamId: null },
      });
      await onChanged();
      toast.success("Jugador quitado del equipo");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo quitar el jugador.");
    } finally {
      setRowBusyId(null);
    }
  };

  const addPlayer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPlayerError(null);
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setPlayerError("El nombre del jugador es obligatorio.");
      return;
    }
    const parsedNumber = Number(jerseyNumber);
    if (!jerseyNumber.trim() || !Number.isInteger(parsedNumber) || parsedNumber < 0) {
      setPlayerError("El número debe ser un entero mayor o igual a 0.");
      return;
    }
    setPlayerBusy(true);
    try {
      await adminCreatePlayer({
        data: {
          accessToken,
          fullName: trimmedName,
          jerseyNumber: parsedNumber,
          teamId: team.id,
          ...(birthDate ? { birthDate } : {}),
        },
      });
      setPlayerName("");
      setJerseyNumber("");
      setBirthDate("");
      await onChanged();
      toast.success("Jugador agregado");
    } catch (cause) {
      setPlayerError(cause instanceof Error ? cause.message : "No se pudo agregar el jugador.");
    } finally {
      setPlayerBusy(false);
    }
  };

  const assignFreeAgent = async () => {
    if (!freeAgentId) return;
    setAssignBusy(true);
    try {
      await adminSetPlayerTeam({
        data: { accessToken, playerId: freeAgentId, teamId: team.id },
      });
      setFreeAgentId("");
      await onChanged();
      toast.success("Jugador agregado al equipo");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "No se pudo agregar el jugador.");
    } finally {
      setAssignBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold uppercase text-navy">
            Editar equipo
          </DialogTitle>
          <DialogDescription>
            Actualiza los datos de {team.name} y administra su plantilla.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 rounded-lg border p-4">
          <TeamBadge team={toBadgeTeam(team)} size="md" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy">{team.name}</p>
            {team.uniformColor && (
              <p className="text-xs text-muted-foreground">Uniforme {team.uniformColor}</p>
            )}
          </div>
          <Badge variant={team.active ? "orange" : "muted"} className="ml-auto uppercase">
            {team.active ? "Activo" : "Inactivo"}
          </Badge>
        </div>

        <form onSubmit={saveTeam} className="grid grid-cols-2 gap-4 rounded-lg border p-4">
          <h3 className="col-span-2 font-display text-base font-bold uppercase text-navy">
            Datos del equipo
          </h3>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="team-edit-name">Nombre del equipo</Label>
            <Input
              id="team-edit-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Halcones"
              required
            />
          </div>
          <div className="col-span-2 space-y-1.5 sm:col-span-1">
            <Label htmlFor="team-edit-coach">Entrenador</Label>
            <Input
              id="team-edit-coach"
              value={coachName}
              onChange={(event) => setCoachName(event.target.value)}
              placeholder="Nombre del entrenador"
            />
          </div>
          <div className="col-span-2 space-y-1.5 sm:col-span-1">
            <Label htmlFor="team-edit-color">Color de uniforme</Label>
            <Input
              id="team-edit-color"
              value={uniformColor}
              onChange={(event) => setUniformColor(event.target.value)}
              placeholder="Azul, rojo, verde..."
            />
          </div>
          {teamError && (
            <p className="col-span-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {teamError}
            </p>
          )}
          <div className="col-span-2 flex justify-end">
            <Button type="submit" disabled={teamBusy}>
              {teamBusy && <Loader2 className="animate-spin" />} Guardar cambios
            </Button>
          </div>
        </form>

        <section className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold uppercase text-navy">
              Plantilla ({roster.length})
            </h3>
          </div>

          {roster.length === 0 ? (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              Este equipo aún no tiene jugadores.
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {roster.map((player) => {
                const busy = rowBusyId === player.id;
                return (
                  <li
                    key={player.id}
                    className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="scoreboard w-8 text-center text-lg text-navy">
                        {player.jerseyNumber}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy">{player.fullName}</p>
                        {player.friendlyOnly && (
                          <span className="text-[10px] uppercase text-muted-foreground">
                            Solo amistosos
                          </span>
                        )}
                      </div>
                      <Badge
                        variant={player.active ? "orange" : "muted"}
                        className="ml-auto uppercase"
                      >
                        {player.active ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActive(player)}
                        disabled={busy}
                      >
                        {busy ? <Loader2 className="animate-spin" /> : <Power />}
                        {player.active ? "Dar de baja" : "Reactivar"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeFromTeam(player)}
                        disabled={busy}
                      >
                        <UserMinus /> Quitar
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {freeAgents.length > 0 && (
            <div className="space-y-2 rounded-md border border-dashed p-3">
              <Label htmlFor="team-add-existing">Agregar jugador existente</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={freeAgentId} onValueChange={setFreeAgentId}>
                  <SelectTrigger id="team-add-existing" className="flex-1">
                    <SelectValue placeholder="Seleccionar jugador sin equipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {freeAgents.map((player) => (
                      <SelectItem key={player.id} value={player.id}>
                        {player.fullName} (#{player.jerseyNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={assignFreeAgent}
                  disabled={!freeAgentId || assignBusy}
                >
                  {assignBusy ? <Loader2 className="animate-spin" /> : <UserPlus />} Agregar
                </Button>
              </div>
            </div>
          )}

          <form onSubmit={addPlayer} className="space-y-3 rounded-md border border-dashed p-3">
            <p className="text-xs font-semibold uppercase text-muted-foreground">Nuevo jugador</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="team-new-player-name">Nombre completo</Label>
                <Input
                  id="team-new-player-name"
                  value={playerName}
                  onChange={(event) => setPlayerName(event.target.value)}
                  placeholder="Nombre del jugador"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="team-new-player-number">Número</Label>
                <Input
                  id="team-new-player-number"
                  type="number"
                  min={0}
                  value={jerseyNumber}
                  onChange={(event) => setJerseyNumber(event.target.value)}
                  placeholder="23"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="team-new-player-birth">Fecha de nacimiento</Label>
                <Input
                  id="team-new-player-birth"
                  type="date"
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                />
              </div>
            </div>
            {playerError && (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {playerError}
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" variant="orange" disabled={playerBusy}>
                {playerBusy ? <Loader2 className="animate-spin" /> : <UserPlus />} Agregar jugador
              </Button>
            </div>
          </form>
        </section>
      </DialogContent>
    </Dialog>
  );
}
