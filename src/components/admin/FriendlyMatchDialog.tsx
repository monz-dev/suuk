import { Loader2, Plus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  adminCreateFriendlyMatch,
  adminCreatePlayer,
  adminCreateTeam,
} from "@/lib/admin.functions";
import type { AdminPlayer, AdminTeam } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

const CREATE_TEAM = "__create__";

interface FriendlyMatchDialogProps {
  accessToken: string;
  teams: AdminTeam[];
  players: AdminPlayer[];
  onTeamsChanged: () => Promise<void> | void;
  onPlayersChanged: () => Promise<void> | void;
  onCreated: () => Promise<void> | void;
}

interface FriendlySideSectionProps {
  label: string;
  idPrefix: string;
  accessToken: string;
  teams: AdminTeam[];
  players: AdminPlayer[];
  teamId: string;
  onTeamChange: (teamId: string) => void;
  selectedIds: string[];
  onTogglePlayer: (playerId: string) => void;
  disabledPlayerIds: Set<string>;
  onTeamCreated: (team: AdminTeam) => void;
  onPlayerCreated: (player: AdminPlayer) => void;
  onTeamsChanged: () => Promise<void> | void;
  onPlayersChanged: () => Promise<void> | void;
}

function FriendlySideSection({
  label,
  idPrefix,
  accessToken,
  teams,
  players,
  teamId,
  onTeamChange,
  selectedIds,
  onTogglePlayer,
  disabledPlayerIds,
  onTeamCreated,
  onPlayerCreated,
  onTeamsChanged,
  onPlayersChanged,
}: FriendlySideSectionProps) {
  const [query, setQuery] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamCoach, setTeamCoach] = useState("");
  const [teamColor, setTeamColor] = useState("");
  const [teamError, setTeamError] = useState<string | null>(null);
  const [teamBusy, setTeamBusy] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [playerNumber, setPlayerNumber] = useState("");
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [playerBusy, setPlayerBusy] = useState(false);

  const creatingTeam = teamId === CREATE_TEAM;
  const sideTeamId = creatingTeam ? "" : teamId;
  const activeTeams = teams.filter((team) => team.active);
  const activePlayers = players.filter((player) => player.active);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredPlayers = normalizedQuery
    ? activePlayers.filter(
        (player) =>
          player.fullName.toLowerCase().includes(normalizedQuery) ||
          (player.teamName ?? "").toLowerCase().includes(normalizedQuery),
      )
    : activePlayers;

  const createTeam = async () => {
    setTeamError(null);
    const name = teamName.trim();
    if (!name) {
      setTeamError("El nombre del equipo es obligatorio.");
      return;
    }
    setTeamBusy(true);
    try {
      const team = await adminCreateTeam({
        data: {
          accessToken,
          name,
          ...(teamCoach.trim() ? { coachName: teamCoach.trim() } : {}),
          ...(teamColor.trim() ? { uniformColor: teamColor.trim() } : {}),
        },
      });
      onTeamCreated(team);
      setTeamName("");
      setTeamCoach("");
      setTeamColor("");
      try {
        await onTeamsChanged();
      } catch {
        // El equipo ya fue creado; un fallo al refrescar no debe impedir continuar.
      }
    } catch (cause) {
      setTeamError(cause instanceof Error ? cause.message : "No se pudo crear el equipo.");
    } finally {
      setTeamBusy(false);
    }
  };

  const createPlayer = async () => {
    setPlayerError(null);
    if (!sideTeamId) {
      setPlayerError("Selecciona un equipo antes de registrar jugadores.");
      return;
    }
    const name = playerName.trim();
    if (!name) {
      setPlayerError("El nombre del jugador es obligatorio.");
      return;
    }
    const jerseyNumber = Number(playerNumber);
    if (!playerNumber.trim() || !Number.isInteger(jerseyNumber) || jerseyNumber < 0) {
      setPlayerError("El número debe ser un entero mayor o igual a 0.");
      return;
    }
    setPlayerBusy(true);
    try {
      const player = await adminCreatePlayer({
        data: {
          accessToken,
          fullName: name,
          jerseyNumber,
          teamId: sideTeamId,
          friendlyOnly: true,
        },
      });
      onPlayerCreated(player);
      setPlayerName("");
      setPlayerNumber("");
      try {
        await onPlayersChanged();
      } catch {
        // El jugador ya fue creado; un fallo al refrescar no debe impedir continuar.
      }
    } catch (cause) {
      setPlayerError(cause instanceof Error ? cause.message : "No se pudo crear el jugador.");
    } finally {
      setPlayerBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="font-display text-base font-bold uppercase text-navy">{label}</h3>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-team`}>Equipo</Label>
        <Select value={teamId} onValueChange={onTeamChange}>
          <SelectTrigger id={`${idPrefix}-team`}>
            <SelectValue placeholder="Seleccionar equipo" />
          </SelectTrigger>
          <SelectContent>
            {activeTeams.map((team) => (
              <SelectItem key={team.id} value={team.id}>
                {team.name}
              </SelectItem>
            ))}
            <SelectItem value={CREATE_TEAM}>Crear nuevo equipo...</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {creatingTeam && (
        <div className="space-y-2 rounded-md border border-dashed p-3">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Nuevo equipo</p>
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-team-name`}>Nombre</Label>
            <Input
              id={`${idPrefix}-team-name`}
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              placeholder="Nombre del equipo"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-team-coach`}>Entrenador</Label>
              <Input
                id={`${idPrefix}-team-coach`}
                value={teamCoach}
                onChange={(event) => setTeamCoach(event.target.value)}
                placeholder="Opcional"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-team-color`}>Color</Label>
              <Input
                id={`${idPrefix}-team-color`}
                value={teamColor}
                onChange={(event) => setTeamColor(event.target.value)}
                placeholder="Opcional"
              />
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="orange"
            onClick={() => void createTeam()}
            disabled={teamBusy}
          >
            {teamBusy && <Loader2 className="animate-spin" />} Crear equipo
          </Button>
          {teamError && <p className="text-sm text-destructive">{teamError}</p>}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor={`${idPrefix}-search`}
            className="text-xs font-semibold uppercase text-muted-foreground"
          >
            Convocatoria
          </Label>
          <span className="text-xs text-muted-foreground">Seleccionados: {selectedIds.length}</span>
        </div>
        <Input
          id={`${idPrefix}-search`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar jugador o equipo"
        />
        <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-1">
          {filteredPlayers.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">
              No hay jugadores disponibles.
            </p>
          ) : (
            filteredPlayers.map((player) => {
              const disabled = disabledPlayerIds.has(player.id);
              const checkboxId = `${idPrefix}-player-${player.id}`;
              return (
                <div
                  key={player.id}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50",
                    disabled && "opacity-60",
                  )}
                >
                  <Checkbox
                    id={checkboxId}
                    checked={selectedIds.includes(player.id)}
                    disabled={disabled}
                    onCheckedChange={() => onTogglePlayer(player.id)}
                  />
                  <Label
                    htmlFor={checkboxId}
                    className={cn(
                      "flex flex-1 cursor-pointer flex-wrap items-center justify-between gap-1 font-normal",
                      disabled && "cursor-not-allowed",
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-1.5 text-sm text-navy">
                      <span className="scoreboard text-xs text-muted-foreground">
                        #{player.jerseyNumber}
                      </span>
                      <span>{player.fullName}</span>
                      {player.friendlyOnly && (
                        <Badge variant="muted" className="text-[10px] uppercase">
                          Solo amistosos
                        </Badge>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {player.teamName ?? "Sin equipo"}
                    </span>
                  </Label>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="space-y-2 rounded-md border border-dashed p-3">
        <p className="text-xs font-semibold uppercase text-muted-foreground">
          Registrar jugador nuevo
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1.5 sm:col-span-1">
            <Label htmlFor={`${idPrefix}-player-name`}>Nombre</Label>
            <Input
              id={`${idPrefix}-player-name`}
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value)}
              placeholder="Nombre completo"
              required
            />
          </div>
          <div className="col-span-2 space-y-1.5 sm:col-span-1">
            <Label htmlFor={`${idPrefix}-player-number`}>Número</Label>
            <Input
              id={`${idPrefix}-player-number`}
              type="number"
              min={0}
              step={1}
              value={playerNumber}
              onChange={(event) => setPlayerNumber(event.target.value)}
              placeholder="23"
              required
            />
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void createPlayer()}
          disabled={playerBusy || !sideTeamId}
        >
          {playerBusy && <Loader2 className="animate-spin" />} Crear jugador
        </Button>
        {!sideTeamId && (
          <p className="text-xs text-muted-foreground">
            Selecciona un equipo para registrar jugadores.
          </p>
        )}
        {playerError && <p className="text-sm text-destructive">{playerError}</p>}
      </div>
    </section>
  );
}

export function FriendlyMatchDialog({
  accessToken,
  teams,
  players,
  onTeamsChanged,
  onPlayersChanged,
  onCreated,
}: FriendlyMatchDialogProps) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [court, setCourt] = useState("");
  const [homeTeamId, setHomeTeamId] = useState("");
  const [awayTeamId, setAwayTeamId] = useState("");
  const [homeSelected, setHomeSelected] = useState<string[]>([]);
  const [awaySelected, setAwaySelected] = useState<string[]>([]);
  const [createdTeams, setCreatedTeams] = useState<AdminTeam[]>([]);
  const [createdPlayers, setCreatedPlayers] = useState<AdminPlayer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);

  const mergedTeams = useMemo(() => {
    const map = new Map<string, AdminTeam>();
    for (const team of teams) map.set(team.id, team);
    for (const team of createdTeams) map.set(team.id, team);
    return [...map.values()];
  }, [teams, createdTeams]);

  const mergedPlayers = useMemo(() => {
    const map = new Map<string, AdminPlayer>();
    for (const player of players) map.set(player.id, player);
    for (const player of createdPlayers) map.set(player.id, player);
    return [...map.values()];
  }, [players, createdPlayers]);

  const homeSelectedSet = useMemo(() => new Set(homeSelected), [homeSelected]);
  const awaySelectedSet = useMemo(() => new Set(awaySelected), [awaySelected]);

  const resetForm = () => {
    setDate("");
    setTime("");
    setCourt("");
    setHomeTeamId("");
    setAwayTeamId("");
    setHomeSelected([]);
    setAwaySelected([]);
    setCreatedTeams([]);
    setCreatedPlayers([]);
    setError(null);
    setBusy(false);
    setSessionKey((key) => key + 1);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) resetForm();
    else setError(null);
  };

  const registerTeam = (side: "home" | "away", team: AdminTeam) => {
    setCreatedTeams((current) =>
      current.some((item) => item.id === team.id) ? current : [...current, team],
    );
    if (side === "home") setHomeTeamId(team.id);
    else setAwayTeamId(team.id);
  };

  const registerPlayer = (side: "home" | "away", player: AdminPlayer) => {
    setCreatedPlayers((current) =>
      current.some((item) => item.id === player.id) ? current : [...current, player],
    );
    if (side === "home") {
      setHomeSelected((current) =>
        current.includes(player.id) ? current : [...current, player.id],
      );
    } else {
      setAwaySelected((current) =>
        current.includes(player.id) ? current : [...current, player.id],
      );
    }
  };

  const togglePlayer = (side: "home" | "away", playerId: string) => {
    const update = (current: string[]) =>
      current.includes(playerId) ? current.filter((id) => id !== playerId) : [...current, playerId];
    if (side === "home") setHomeSelected(update);
    else setAwaySelected(update);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const homeTeam = homeTeamId === CREATE_TEAM ? "" : homeTeamId;
    const awayTeam = awayTeamId === CREATE_TEAM ? "" : awayTeamId;
    if (!homeTeam || !awayTeam) {
      setError("Selecciona un equipo para cada lado.");
      return;
    }
    if (homeTeam === awayTeam) {
      setError("El equipo local y el visitante deben ser diferentes.");
      return;
    }
    if (!date.trim() || !time.trim() || !court.trim()) {
      setError("Completa la fecha, la hora y la sede.");
      return;
    }
    if (homeSelected.length === 0 || awaySelected.length === 0) {
      setError("Selecciona al menos un jugador para cada equipo.");
      return;
    }
    if (homeSelected.some((id) => awaySelected.includes(id))) {
      setError("Un jugador no puede estar en ambos equipos.");
      return;
    }
    setBusy(true);
    try {
      await adminCreateFriendlyMatch({
        data: {
          accessToken,
          homeTeamId: homeTeam,
          awayTeamId: awayTeam,
          date: date.trim(),
          time: time.trim(),
          court: court.trim(),
          homePlayerIds: homeSelected,
          awayPlayerIds: awaySelected,
        },
      });
      await onCreated();
      setOpen(false);
      resetForm();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo programar el partido amistoso.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="orange">
          <Plus /> Nuevo amistoso
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold uppercase text-navy">
            Programar partido amistoso
          </DialogTitle>
          <DialogDescription>
            Los partidos amistosos usan sus propias estadísticas y no afectan torneos ni la
            clasificación oficial.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="friendly-date">Fecha</Label>
              <Input
                id="friendly-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="friendly-time">Hora</Label>
              <Input
                id="friendly-time"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                required
              />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="friendly-court">Sede</Label>
              <Input
                id="friendly-court"
                type="text"
                value={court}
                onChange={(event) => setCourt(event.target.value)}
                placeholder="Gimnasio Municipal"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FriendlySideSection
              key={`home-${sessionKey}`}
              label="Equipo local"
              idPrefix="friendly-home"
              accessToken={accessToken}
              teams={mergedTeams}
              players={mergedPlayers}
              teamId={homeTeamId}
              onTeamChange={setHomeTeamId}
              selectedIds={homeSelected}
              onTogglePlayer={(playerId) => togglePlayer("home", playerId)}
              disabledPlayerIds={awaySelectedSet}
              onTeamCreated={(team) => registerTeam("home", team)}
              onPlayerCreated={(player) => registerPlayer("home", player)}
              onTeamsChanged={onTeamsChanged}
              onPlayersChanged={onPlayersChanged}
            />
            <FriendlySideSection
              key={`away-${sessionKey}`}
              label="Equipo visitante"
              idPrefix="friendly-away"
              accessToken={accessToken}
              teams={mergedTeams}
              players={mergedPlayers}
              teamId={awayTeamId}
              onTeamChange={setAwayTeamId}
              selectedIds={awaySelected}
              onTogglePlayer={(playerId) => togglePlayer("away", playerId)}
              disabledPlayerIds={homeSelectedSet}
              onTeamCreated={(team) => registerTeam("away", team)}
              onPlayerCreated={(player) => registerPlayer("away", player)}
              onTeamsChanged={onTeamsChanged}
              onPlayersChanged={onPlayersChanged}
            />
          </div>

          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" variant="orange" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Programar amistoso
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
