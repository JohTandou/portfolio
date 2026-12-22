import { describe, expect, it } from "vitest";
import { formatPeriod, formatTimeline } from "@/lib/dates";
import { MISSIONS_DATA } from "@/lib/missions";

describe("dates lisibles", () => {
  it("dit une mission en cours", () => {
    expect(formatPeriod("06/2024", null)).toBe("depuis juin 2024");
  });
  it("ne répète pas l'année commune", () => {
    expect(formatPeriod("04/2023", "09/2023")).toBe("avril à septembre 2023");
    expect(formatPeriod("12/2021", "04/2022")).toBe("décembre 2021 à avril 2022");
  });
  it("lit toutes les périodes des missions", () => {
    for (const { timeline } of MISSIONS_DATA) {
      expect(formatTimeline(timeline)).toMatch(/^(depuis )?\p{L}+ .*\d{4}$/u);
      expect(formatTimeline(timeline)).not.toContain("undefined");
    }
  });
});
