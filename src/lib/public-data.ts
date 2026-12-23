/**
 * Datos reales para la sección pública.
 * Tipos de la interfaz + funciones puras que transforman las filas de Supabase.
 * Las consultas viven en `public-data.functions.ts`.
 */

export type PublicStatus = "programado" | "en_vivo" | "final";

export interface PublicLeague {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  city: string | null;
}

export interface PublicTeam {
  id: string;
  name: string;
  coach: string | null;
  logoUrl: string | null;
  uniformColor: string | null;
  /** Abreviatura derivada del nombre, para el escudo. */
  short: string;
  /** Tono (0-360) derivado del color de uniforme, para el escudo. */
  hue: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  number: number;
  photoUrl: string | null;
  team: PublicTeam | null;
}

export interface PublicMatch {
  id: string;
  tournamentId: string | null;
  round: number | null;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  venue: string;
  status: PublicStatus;
  home: PublicTeam | null;
  away: PublicTeam | null;
  homeScore: number;
  awayScore: number;
}

export interface PlayerStatRow {
  playerId: string;
  playerName: string;
  teamId: string | null;
  teamName: string | null;
  tournamentId: string | null;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  totalPoints: number;
  threePointers: number;
  twoPointers: number;
  freeThrows: number;
  personalFouls: number;
  technicalFouls: number;
}

export interface StandingViewRow {
  tournamentId: string;
  tournamentName: string;
  teamId: string;
  teamName: string;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDifference: number;
  technicalFouls: number;
  classificationPoints: number;
}

export interface TournamentInfo {
  id: string;
  name: string;
  pointsWin: number;
  pointsLoss: number;
}

/** Fila lista para la tabla de posiciones. */
export interface StandingsRowView {
  team: { id: string; name: string; short: string; hue: number; logoUrl?: string | null };
  played: number;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  diff: number;
  tablePoints: number;
  streak?: string;
}

export function mapStatus(status: string): PublicStatus {
  if (status === "live") return "en_vivo";
  if (status === "finished") return "final";
  return "programado";
}

/** Abreviatura de 2-3 letras a partir del nombre real del equipo. */
export function teamShort(name: string): string {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0]!.slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

const colorHues: Record<string, number> = {
  azul: 255,
  marino: 260,
  celeste: 225,
  rojo: 25,
  guinda: 10,
  vino: 10,
  verde: 150,
  amarillo: 90,
  dorado: 85,
  oro: 85,
  naranja: 50,
  anaranjado: 50,
  morado: 305,
  violeta: 300,
  rosa: 350,
  cafe: 55,
  gris: 250,
  negro: 260,
  blanco: 240,
};

function hashHue(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return h;
}

/** Tono del escudo: usa el color de uniforme si se reconoce; si no, uno estable por id. */
export function teamHue(uniformColor: string | null, id: string): number {
  if (uniformColor) {
    const key = uniformColor
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const [word, hue] of Object.entries(colorHues)) {
      if (key.includes(word)) return hue;
    }
  }
  return hashHue(id);
}

export function toPublicTeam(row: {
  id: string;
  name: string;
  coach_name?: string | null;
  logo_url: string | null;
  uniform_color: string | null;
}): PublicTeam {
  return {
    id: row.id,
    name: row.name,
    coach: row.coach_name ?? null,
    logoUrl: row.logo_url,
    uniformColor: row.uniform_color,
    short: teamShort(row.name),
    hue: teamHue(row.uniform_color, row.id),
  };
}

/** Récord de un equipo calculado solo con partidos terminados. */
export function teamRecord(teamId: string, matches: PublicMatch[]) {
  let wins = 0;
  let losses = 0;
  let pointsFor = 0;
  let pointsAgainst = 0;
  let played = 0;
  for (const m of matches) {
    if (m.status !== "final") continue;
    const isHome = m.home?.id === teamId;
    const isAway = m.away?.id === teamId;
    if (!isHome && !isAway) continue;
    const own = isHome ? m.homeScore : m.awayScore;
    const rival = isHome ? m.awayScore : m.homeScore;
    played++;
    pointsFor += own;
    pointsAgainst += rival;
    if (own > rival) wins++;
    else if (own < rival) losses++;
  }
  return { played, wins, losses, pointsFor, pointsAgainst, diff: pointsFor - pointsAgainst };
}

/** Torneos que aparecen en las vistas de estadísticas, en orden estable. */
export function tournamentOptions(standings: StandingViewRow[], stats: PlayerStatRow[]) {
  const map = new Map<string, string>();
  for (const s of standings) map.set(s.tournamentId, s.tournamentName);
  for (const s of stats) {
    if (s.tournamentId && !map.has(s.tournamentId)) map.set(s.tournamentId, "Torneo");
  }
  const list = [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "es"));
  if (stats.some((s) => s.tournamentId === null)) list.push({ id: NO_TOURNAMENT, name: "Sin torneo asignado" });
  return list;
}

export const NO_TOURNAMENT = "sin-torneo";

export function standingsFor(
  tournamentId: string | undefined,
  standings: StandingViewRow[],
  teams: PublicTeam[],
): StandingsRowView[] {
  if (!tournamentId) return [];
  return standings
    .filter((s) => s.tournamentId === tournamentId)
    .map((s) => {
      const t = teams.find((x) => x.id === s.teamId);
      return {
        team: t ?? { id: s.teamId, name: s.teamName, short: teamShort(s.teamName), hue: teamHue(null, s.teamId), logoUrl: null },
        played: s.gamesPlayed,
        wins: s.gamesWon,
        losses: s.gamesLost,
        pointsFor: s.pointsFor,
        pointsAgainst: s.pointsAgainst,
        diff: s.pointDifference,
        tablePoints: s.classificationPoints,
      };
    })
    .sort((a, b) => b.tablePoints - a.tablePoints || b.diff - a.diff || a.team.name.localeCompare(b.team.name, "es"));
}

export type PublicStatKey = "totalPoints" | "threePointers" | "twoPointers" | "freeThrows" | "personalFouls";

export interface MatchEventInput {
  teamId: string;
  playerId: string | null;
  eventType: string;
  points: number;
}

export interface MatchPlayerLookup {
  id: string;
  name: string;
  number: number | null;
}

export interface MatchPlayerStats {
  playerId: string;
  playerName: string;
  number: number | null;
  twoPointers: number;
  threePointers: number;
  freeThrows: number;
  personalFouls: number;
  technicalFouls: number;
  fouls: number; // personal + technical
  points: number;
}

export interface MatchTeamStats {
  teamId: string;
  players: MatchPlayerStats[];
  twoPointers: number;
  threePointers: number;
  freeThrows: number;
  totalPoints: number;
  totalFouls: number;
}

export interface MatchStatsTeams {
  home: MatchTeamStats;
  away: MatchTeamStats;
}

export interface PublicMatchStats extends MatchStatsTeams {
  matchId: string;
}

function emptyTeamStats(teamId: string): MatchTeamStats {
  return {
    teamId,
    players: [],
    twoPointers: 0,
    threePointers: 0,
    freeThrows: 0,
    totalPoints: 0,
    totalFouls: 0,
  };
}

/** Acumula las jugadas de un partido en estadísticas por jugador y por equipo. */
export function aggregateMatchStats(
  events: MatchEventInput[],
  players: MatchPlayerLookup[],
  homeTeamId: string,
  awayTeamId: string,
): MatchStatsTeams {
  const home = emptyTeamStats(homeTeamId);
  const away = emptyTeamStats(awayTeamId);
  const lookup = new Map(players.map((p) => [p.id, p]));
  const rowsByTeam = new Map<string, Map<string, MatchPlayerStats>>([
    [homeTeamId, new Map()],
    [awayTeamId, new Map()],
  ]);

  for (const event of events) {
    const team =
      event.teamId === homeTeamId ? home : event.teamId === awayTeamId ? away : null;
    if (!team) continue;

    const isPoints = event.eventType === "points";
    const isFoul =
      event.eventType === "personal_foul" || event.eventType === "technical_foul";
    if (!isPoints && !isFoul) continue;

    if (isPoints) {
      team.totalPoints += event.points;
      if (event.points === 3) team.threePointers++;
      else if (event.points === 2) team.twoPointers++;
      else if (event.points === 1) team.freeThrows++;
    } else {
      team.totalFouls++;
    }

    if (!event.playerId) continue;

    const teamRows = rowsByTeam.get(team.teamId)!;
    let row = teamRows.get(event.playerId);
    if (!row) {
      const player = lookup.get(event.playerId);
      row = {
        playerId: event.playerId,
        playerName: player?.name ?? "Jugador",
        number: player?.number ?? null,
        twoPointers: 0,
        threePointers: 0,
        freeThrows: 0,
        personalFouls: 0,
        technicalFouls: 0,
        fouls: 0,
        points: 0,
      };
      teamRows.set(event.playerId, row);
    }

    if (isPoints) {
      row.points += event.points;
      if (event.points === 3) row.threePointers++;
      else if (event.points === 2) row.twoPointers++;
      else if (event.points === 1) row.freeThrows++;
    } else if (event.eventType === "personal_foul") {
      row.personalFouls++;
      row.fouls++;
    } else {
      row.technicalFouls++;
      row.fouls++;
    }
  }

  for (const team of [home, away]) {
    team.players = [...rowsByTeam.get(team.teamId)!.values()].sort(
      (a, b) =>
        b.points - a.points ||
        b.fouls - a.fouls ||
        a.playerName.localeCompare(b.playerName, "es"),
    );
  }

  return { home, away };
}

export const publicStatLabels: Record<PublicStatKey, { label: string; short: string; cardUnit: string }> = {
  totalPoints: { label: "Puntos", short: "PPJ", cardUnit: "pts" },
  threePointers: { label: "Triples", short: "3PJ", cardUnit: "triples" },
  twoPointers: { label: "Dobles", short: "2PJ", cardUnit: "dobles" },
  freeThrows: { label: "Tiros libres", short: "TLJ", cardUnit: "tiros" },
  personalFouls: { label: "Faltas personales", short: "FPJ", cardUnit: "faltas" },
};

export function statsFor(tournamentId: string | undefined, stats: PlayerStatRow[]) {
  if (!tournamentId) return [];
  return stats.filter((s) => (tournamentId === NO_TOURNAMENT ? s.tournamentId === null : s.tournamentId === tournamentId));
}

export function leaders(
  rows: PlayerStatRow[],
  stat: PublicStatKey,
  limit = 10,
  sort: "perGame" | "total" = "perGame",
) {
  return rows
    .filter((r) => r.gamesPlayed > 0)
    .map((r) => ({ row: r, total: r[stat], perGame: r[stat] / r.gamesPlayed }))
    .sort((a, b) =>
      sort === "total"
        ? b.total - a.total || b.perGame - a.perGame
        : b.perGame - a.perGame || b.total - a.total,
    )
    .slice(0, limit);
}

const dateFmt = new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const longDateFmt = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const formatDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`));
export const formatLongDate = (iso: string) => longDateFmt.format(new Date(`${iso}T00:00:00Z`));
