/** Tipos compartidos por las operaciones del panel de administración. */
import type { Json } from "@/integrations/supabase/types";

export interface AdminLeague {
  id: string;
  ownerId: string;
  name: string;
  shortName: string | null;
  slug: string;
  city: string | null;
  active: boolean;
  createdAt: string;
}

export interface SaveLeagueInput {
  name: string;
  shortName?: string | null;
  slug: string;
  city?: string | null;
}

export interface AdminTournament {
  id: string;
  name: string;
  format: string;
  status: string;
  pointsWin: number;
  pointsLoss: number;
  startDate: string | null;
  endDate: string | null;
  rules: Json;
}

export interface CreateTournamentInput {
  name: string;
  format?: string;
  status?: string;
  pointsWin?: number;
  pointsLoss?: number;
  startDate?: string | null;
  endDate?: string | null;
  rules?: Json | null;
}

export interface UpdateTournamentInput {
  tournamentId: string;
  name?: string;
  format?: string;
  status?: string;
  pointsWin?: number;
  pointsLoss?: number;
  startDate?: string | null;
  endDate?: string | null;
  rules?: Json | null;
}

export interface AdminTournamentTeam {
  teamId: string;
  name: string;
  uniformColor: string | null;
  active: boolean;
  registeredAt: string;
}

export interface SetTournamentTeamInput {
  tournamentId: string;
  teamId: string;
  registered: boolean;
}

export interface AdminReferee {
  id: string;
  fullName: string;
  email: string | null;
  active: boolean;
}

export interface AdminTeam {
  id: string;
  name: string;
  coachName: string | null;
  uniformColor: string | null;
  active: boolean;
  playerCount: number;
}

export interface AdminPlayer {
  id: string;
  fullName: string;
  jerseyNumber: number;
  teamId: string | null;
  teamName: string | null;
  active: boolean;
  friendlyOnly: boolean;
}

export interface AdminMatchTeam {
  id: string;
  name: string;
  uniformColor: string | null;
  logoUrl: string | null;
}

export interface AdminMatch {
  id: string;
  round: number | null;
  date: string;
  time: string;
  court: string;
  status: string;
  homeScore: number;
  awayScore: number;
  home: AdminMatchTeam | null;
  away: AdminMatchTeam | null;
  refereeId: string | null;
  refereeName: string | null;
  tournamentId: string | null;
  tournamentName: string | null;
  isFriendly: boolean;
}

export interface AdminDashboard {
  teams: number;
  players: number;
  matches: number;
  upcoming: AdminMatch[];
  recent: AdminMatch[];
}

export interface CreateRefereeInput {
  fullName: string;
  email: string;
  password: string;
}

export interface CreateTeamInput {
  name: string;
  coachName?: string;
  uniformColor?: string;
}

export interface UpdateTeamInput {
  teamId: string;
  name: string;
  coachName?: string | null;
  uniformColor?: string | null;
}

export interface CreatePlayerInput {
  fullName: string;
  jerseyNumber: number;
  teamId: string;
  birthDate?: string;
  friendlyOnly?: boolean;
}

export interface CreateMatchInput {
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  time: string;
  court: string;
  tournamentId?: string | null;
  round?: number | null;
  refereeId?: string | null;
}

export interface UpdateMatchInput {
  matchId: string;
  date: string;
  time: string;
  court: string;
  tournamentId?: string | null;
  homeTeamId?: string;
  awayTeamId?: string;
  round?: number | null;
  refereeId?: string | null;
}

export interface AssignRefereeInput {
  matchId: string;
  refereeId: string | null;
}

export interface CreateFriendlyMatchInput {
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  time: string;
  court: string;
  homePlayerIds: string[];
  awayPlayerIds: string[];
}

export interface AdminFriendlyTeamStat {
  teamId: string;
  teamName: string;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  pointsFor: number;
  pointsAgainst: number;
  pointDifference: number;
  technicalFouls: number;
}

export interface AdminFriendlyPlayerStat {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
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

export interface AdminFriendlyStats {
  teams: AdminFriendlyTeamStat[];
  players: AdminFriendlyPlayerStat[];
}
