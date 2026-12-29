import { describe, expect, it } from "vitest";
import { formatElapsed, formatPeriod, formatTimeline } from "@/lib/dates";
import { CDI_START_DATE, EXPERIENCE_DATA } from "@/lib/experience";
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

describe("durée écoulée", () => {
  it.each([
    ["2024-05-01T00:00:00Z", "1 mois"],
    ["2025-03-31T23:59:59Z", "11 mois"],
    ["2025-04-01T00:00:00Z", "1 an"],
    ["2026-11-30T23:59:59Z", "2 ans 7 mois"],
    ["2026-12-29T12:00:00Z", "2 ans 8 mois"],
    ["2027-04-01T00:00:00Z", "3 ans"],
  ])("au %s, compte %s depuis avril 2024", (now, expected) => {
    expect(formatElapsed("04/2024", new Date(now))).toBe(expected);
  });
  it("fait partir le CDI de la première mission Talan", () => {
    const talan = EXPERIENCE_DATA.filter(({ company }) => company === "TALAN");
    expect(talan.at(-1)!.startDate).toBe(CDI_START_DATE);
    expect(CDI_START_DATE).toBe("04/2024");
  });
});
