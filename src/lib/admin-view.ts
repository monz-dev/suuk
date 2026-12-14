import type { AdminMatchTeam, AdminTeam } from "./admin-types";
import { teamHue, teamShort } from "./public-data";

export interface BadgeTeamView {
  short: string;
  hue: number;
  logoUrl: string | null;
}

const unknownTeam: BadgeTeamView = { short: "?", hue: 250, logoUrl: null };

/** Convierte un equipo del panel a lo mínimo que necesita <TeamBadge />. */
export function toBadgeTeam(team: AdminMatchTeam | AdminTeam | null | undefined): BadgeTeamView {
  if (!team) return unknownTeam;
  return {
    short: teamShort(team.name),
    hue: teamHue(team.uniformColor ?? null, team.id),
    logoUrl: team.logoUrl ?? null,
  };
}

export const matchStatusLabels: Record<string, string> = {
  scheduled: "Programado",
  live: "En vivo",
  finished: "Finalizado",
  cancelled: "Cancelado",
};

export function matchStatusLabel(status: string): string {
  return matchStatusLabels[status] ?? status;
}
