import { describe, expect, it } from "vitest";
import { reflexVerdict } from "../reflex";

describe("le verdict du réflexe", () => {
  it.each([
    [219, "Plus vite que la pluie."],
    [220, "Réflexe de match."],
    [320, "Bien vu, la balle est revenue."],
    [480, "Renvoyée de justesse. Une autre ?"],
  ])("à %i ms : %s", (latency, verdict) => {
    expect(reflexVerdict(latency)).toBe(verdict);
  });
});
