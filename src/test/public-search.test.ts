import { describe, expect, it } from "vitest";
import { publicSearchSchema, withLeagueSearch } from "@/lib/public-search";

describe("publicSearchSchema", () => {
  it("normalizes the liga parameter", () => {
    expect(publicSearchSchema({ liga: "  Liga-Camargo " })).toEqual({ liga: "liga-camargo" });
  });

  it("drops empty or non-string values", () => {
    expect(publicSearchSchema({ liga: "   " })).toEqual({});
    expect(publicSearchSchema({ liga: 42 })).toEqual({});
    expect(publicSearchSchema({})).toEqual({});
  });
});

describe("withLeagueSearch", () => {
  it("keeps existing params and sets the active league", () => {
    expect(withLeagueSearch("liga-camargo")({ liga: "otra" })).toEqual({
      liga: "liga-camargo",
    });
  });

  it("returns the previous params when there is no active league", () => {
    const previous = { liga: "liga-camargo" };
    expect(withLeagueSearch(undefined)(previous)).toBe(previous);
  });
});
