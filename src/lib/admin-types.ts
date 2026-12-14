/** Tipos compartidos por las operaciones del panel de administración. */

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

export interface CreatePlayerInput {
  fullName: string;
  jerseyNumber: number;
  teamId: string;
  birthDate?: string;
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
}

export interface AssignRefereeInput {
  matchId: string;
  refereeId: string | null;
}
