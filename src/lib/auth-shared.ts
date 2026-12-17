/** Tipos y reglas de rol compartidos entre cliente y servidor. */

export type UserRole = "admin" | "official" | "visitor";

export interface AuthProfileLeague {
  id: string;
  name: string;
  shortName: string | null;
  slug: string;
  city: string | null;
}

export interface AuthProfile {
  id: string;
  full_name: string;
  role: string;
  active: boolean;
  leagueId: string | null;
  league: AuthProfileLeague | null;
}

const OFFICIAL_ROLES = ["official", "referee", "oficial", "arbitro", "árbitro", "arbiter"];

/** Normaliza los valores de rol que puede contener `profiles.role`. */
export function normalizeRole(role: string | null | undefined): UserRole {
  const value = (role ?? "").trim().toLowerCase();
  if (!value) return "visitor";
  if (value === "admin" || value.includes("admin")) return "admin";
  if (OFFICIAL_ROLES.some((candidate) => value === candidate || value.includes(candidate)))
    return "official";
  return "visitor";
}

export function roleFromProfile(profile: AuthProfile | null | undefined): UserRole {
  if (!profile || !profile.active) return "visitor";
  return normalizeRole(profile.role);
}

export function isOfficialRole(role: string | null | undefined): boolean {
  return normalizeRole(role) === "official";
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  official: "Árbitro",
  visitor: "Visitante",
};
