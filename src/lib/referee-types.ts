/** Tipos compartidos por la zona de árbitros. */

export interface RefereeTeam {
  id: string;
  name: string;
  uniformColor: string | null;
  logoUrl: string | null;
}

export interface RefereeMatch {
  id: string;
  round: number | null;
  date: string;
  time: string;
  court: string;
  status: string;
  homeScore: number;
  awayScore: number;
  home: RefereeTeam | null;
  away: RefereeTeam | null;
}

export interface CapturePlayer {
  id: string;
  name: string;
  number: number;
  teamId: string;
}

export interface CaptureData {
  match: RefereeMatch;
  home: RefereeTeam;
  away: RefereeTeam;
  players: CapturePlayer[];
}
