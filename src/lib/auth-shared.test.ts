import { describe, expect, it } from "vitest";
import { normalizeRole, roleFromProfile, type AuthProfile } from "./auth-shared";

const profile = (over: Partial<AuthProfile>): AuthProfile => ({
  id: "p1",
  full_name: "Persona",
  role: "official",
  active: true,
  leagueId: null,
  league: null,
  ...over,
});

describe("role rules", () => {
  it("normalizes the role variants stored in profiles.role", () => {
    expect(normalizeRole("admin")).toBe("admin");
    expect(normalizeRole("Official")).toBe("official");
    expect(normalizeRole("referee")).toBe("official");
    expect(normalizeRole("árbitro")).toBe("official");
    expect(normalizeRole("visitor")).toBe("visitor");
    expect(normalizeRole(null)).toBe("visitor");
  });

  it("treats inactive or missing profiles as visitors", () => {
    expect(roleFromProfile(profile({ role: "admin" }))).toBe("admin");
    expect(roleFromProfile(profile({ role: "admin", active: false }))).toBe("visitor");
    expect(roleFromProfile(null)).toBe("visitor");
  });
});
