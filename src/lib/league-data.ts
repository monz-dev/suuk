/**
 * Datos de ejemplo de la liga.
 * Este módulo es el único punto de acceso a datos de la interfaz: al conectar
 * la base de datos existente, se reemplazan estas funciones por consultas reales
 * manteniendo los mismos tipos.
 */

export type GameStatus = "final" | "programado" | "en_vivo";

export interface Team {
  id: string;
  name: string;
  short: string;
  coach: string;
  category: string;
  /** Tono (0-360) del color identificador del equipo. */
  hue: number;
  founded: number;
}

export interface Player {
  id: string;
  teamId: string;
  name: string;
  number: number;
  position: "Base" | "Escolta" | "Alero" | "Ala-pívot" | "Pívot";
  games: number;
  points: number;
  rebounds: number;
  assists: number;
  threes: number;
}

export interface Game {
  id: string;
  round: number;
  date: string; // ISO yyyy-mm-dd
  time: string; // HH:mm
  venue: string;
  homeId: string;
  awayId: string;
  homeScore?: number;
  awayScore?: number;
  status: GameStatus;
  referee?: string;
}

export interface Referee {
  id: string;
  name: string;
  level: string;
}

export const LEAGUE = {
  name: "Liga Municipal de Básquetbol Camargo",
  shortName: "LMBC",
  season: "Temporada 2026",
  city: "Camargo, Chihuahua",
};

export const teams: Team[] = [
  { id: "halcones", name: "Halcones", short: "HAL", coach: "Ramón Ortega", category: "Libre Varonil", hue: 28, founded: 2012 },
  { id: "coyotes", name: "Coyotes", short: "COY", coach: "Luis Chavira", category: "Libre Varonil", hue: 70, founded: 2015 },
  { id: "toros", name: "Toros del Conchos", short: "TOR", coach: "Arturo Villa", category: "Libre Varonil", hue: 15, founded: 2009 },
  { id: "lobos", name: "Lobos", short: "LOB", coach: "Jesús Holguín", category: "Libre Varonil", hue: 250, founded: 2018 },
  { id: "aguilas", name: "Águilas Doradas", short: "AGU", coach: "Marco Prieto", category: "Libre Varonil", hue: 85, founded: 2011 },
  { id: "venados", name: "Venados", short: "VEN", coach: "Óscar Baeza", category: "Libre Varonil", hue: 150, founded: 2016 },
  { id: "pumas", name: "Pumas", short: "PUM", coach: "Daniel Loya", category: "Libre Varonil", hue: 300, founded: 2019 },
  { id: "mineros", name: "Mineros", short: "MIN", coach: "Héctor Rascón", category: "Libre Varonil", hue: 200, founded: 2010 },
];

export const referees: Referee[] = [
  { id: "r1", name: "Carlos Mendoza", level: "Principal" },
  { id: "r2", name: "Jorge Anchondo", level: "Principal" },
  { id: "r3", name: "Sofía Durán", level: "Auxiliar" },
  { id: "r4", name: "Iván Terrazas", level: "Auxiliar" },
];

const firstNames = ["José", "Luis", "Miguel", "Juan", "Carlos", "Diego", "Andrés", "Pedro", "Raúl", "Iván", "Emilio", "Sergio", "Omar", "Adrián", "Rubén", "Hugo", "Javier", "Eduardo", "Manuel", "Ángel"];
const lastNames = ["García", "Hernández", "Ramírez", "Torres", "Flores", "Domínguez", "Aguirre", "Chávez", "Ruiz", "Castillo", "Ornelas", "Gallegos", "Rivera", "Muñoz", "Soto", "Quezada", "Ochoa", "Lozano", "Pacheco", "Rentería"];
const positions: Player["position"][] = ["Base", "Escolta", "Alero", "Ala-pívot", "Pívot"];

// Generador determinista para que los datos de ejemplo sean estables entre renders (SSR = cliente).
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const players: Player[] = teams.flatMap((team, ti) => {
  const rand = seeded(ti + 7);
  return Array.from({ length: 8 }, (_, i) => {
    const games = 6;
    const ppg = 4 + rand() * 18;
    return {
      id: `${team.id}-${i + 1}`,
      teamId: team.id,
      name: `${firstNames[(ti * 3 + i * 7) % firstNames.length]} ${lastNames[(ti * 5 + i * 3) % lastNames.length]}`,
      number: [4, 5, 7, 8, 10, 11, 13, 23][i]!,
      position: positions[i % positions.length]!,
      games,
      points: Math.round(ppg * games),
      rebounds: Math.round((2 + rand() * 9) * games),
      assists: Math.round((0.5 + rand() * 6) * games),
      threes: Math.round(rand() * 2.5 * games),
    };
  });
});

const venues = ["Gimnasio Municipal Camargo", "Unidad Deportiva Sur", "Auditorio Benito Juárez"];

const pairings: [string, string][][] = [
  [["halcones", "coyotes"], ["toros", "lobos"], ["aguilas", "venados"], ["pumas", "mineros"]],
  [["coyotes", "toros"], ["lobos", "aguilas"], ["venados", "pumas"], ["mineros", "halcones"]],
  [["halcones", "toros"], ["coyotes", "aguilas"], ["lobos", "pumas"], ["venados", "mineros"]],
  [["aguilas", "halcones"], ["pumas", "coyotes"], ["mineros", "toros"], ["venados", "lobos"]],
  [["halcones", "lobos"], ["toros", "venados"], ["coyotes", "mineros"], ["aguilas", "pumas"]],
  [["pumas", "halcones"], ["mineros", "lobos"], ["venados", "coyotes"], ["toros", "aguilas"]],
  [["halcones", "venados"], ["lobos", "coyotes"], ["aguilas", "mineros"], ["pumas", "toros"]],
  [["mineros", "pumas"], ["halcones", "aguilas"], ["coyotes", "venados"], ["lobos", "toros"]],
];

const roundDates = ["2026-10-03", "2026-10-10", "2026-10-17", "2026-10-24", "2026-10-31", "2026-11-07", "2026-11-14", "2026-11-21"];
const times = ["17:00", "18:30", "20:00", "21:30"];

export const games: Game[] = pairings.flatMap((round, ri) => {
  const rand = seeded(ri + 101);
  return round.map(([homeId, awayId], gi) => {
    const base: Game = {
      id: `j${ri + 1}-${gi + 1}`,
      round: ri + 1,
      date: roundDates[ri]!,
      time: times[gi]!,
      venue: venues[gi % venues.length]!,
      homeId,
      awayId,
      status: "programado",
      referee: referees[gi % referees.length]!.name,
    };
    if (ri < 6) {
      return {
        ...base,
        status: "final" as const,
        homeScore: 58 + Math.round(rand() * 34),
        awayScore: 55 + Math.round(rand() * 34),
      };
    }
    if (ri === 6 && gi === 0) {
      return { ...base, status: "en_vivo" as const, homeScore: 41, awayScore: 38 };
    }
    return base;
  });
});

export interface StandingRow {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  diff: number;
  /** Puntos de tabla: 2 por victoria, 1 por derrota. */
  tablePoints: number;
  streak: string;
}

export function getStandings(): StandingRow[] {
  const rows = new Map<string, StandingRow & { results: ("G" | "P")[] }>();
  for (const team of teams) {
    rows.set(team.id, { team, played: 0, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0, diff: 0, tablePoints: 0, streak: "-", results: [] });
  }
  const finals = games
    .filter((g) => g.status === "final" && g.homeScore !== undefined && g.awayScore !== undefined)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const g of finals) {
    const home = rows.get(g.homeId)!;
    const away = rows.get(g.awayId)!;
    const hs = g.homeScore!;
    const as = g.awayScore!;
    home.played++;
    away.played++;
    home.pointsFor += hs;
    home.pointsAgainst += as;
    away.pointsFor += as;
    away.pointsAgainst += hs;
    if (hs > as) {
      home.wins++;
      away.losses++;
      home.results.push("G");
      away.results.push("P");
    } else {
      away.wins++;
      home.losses++;
      away.results.push("G");
      home.results.push("P");
    }
  }
  return [...rows.values()]
    .map(({ results, ...r }) => {
      let streak = "-";
      if (results.length) {
        const last = results[results.length - 1];
        let n = 0;
        for (let i = results.length - 1; i >= 0 && results[i] === last; i--) n++;
        streak = `${last}${n}`;
      }
      return { ...r, diff: r.pointsFor - r.pointsAgainst, tablePoints: r.wins * 2 + r.losses, streak };
    })
    .sort((a, b) => b.tablePoints - a.tablePoints || b.diff - a.diff);
}

export const getTeam = (id: string) => teams.find((t) => t.id === id);
export const getPlayersByTeam = (teamId: string) => players.filter((p) => p.teamId === teamId);
export const getGame = (id: string) => games.find((g) => g.id === id);

export type StatKey = "points" | "rebounds" | "assists" | "threes";

export function getLeaders(stat: StatKey, limit = 10) {
  return [...players]
    .map((p) => ({ player: p, team: getTeam(p.teamId)!, perGame: p[stat] / p.games, total: p[stat] }))
    .sort((a, b) => b.perGame - a.perGame)
    .slice(0, limit);
}

export const statLabels: Record<StatKey, { label: string; short: string }> = {
  points: { label: "Puntos", short: "PPJ" },
  rebounds: { label: "Rebotes", short: "RPJ" },
  assists: { label: "Asistencias", short: "APJ" },
  threes: { label: "Triples", short: "3PJ" },
};

const dateFmt = new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const longDateFmt = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export const formatDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`));
export const formatLongDate = (iso: string) => longDateFmt.format(new Date(`${iso}T00:00:00Z`));
