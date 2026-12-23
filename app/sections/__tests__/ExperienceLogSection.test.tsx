import { describe, expect, it } from "vitest";
import { EXPERIENCE_DATA } from "@/lib/experience";
import { render } from "@/lib/testing/render";
import { ExperienceLogSection } from "@/sections/ExperienceLogSection";

const missionText = (host: HTMLElement, id: string) =>
  host.querySelector(`#experience-${id}`)?.textContent ?? "";

describe("ExperienceLogSection", () => {
  it("liste toutes les missions, dans l'ordre des données", () => {
    const host = render(<ExperienceLogSection />);
    const ids = [...host.querySelectorAll("[data-step]")].map((step) => step.id);
    expect(ids).toEqual(EXPERIENCE_DATA.map(({ id }) => `experience-${id}`));
    expect(host.querySelectorAll("h3")).toHaveLength(EXPERIENCE_DATA.length);
  });

  it.each(EXPERIENCE_DATA.map((entry) => [entry.id, entry] as const))(
    "affiche tous les faits de %s",
    (id, entry) => {
      const text = missionText(render(<ExperienceLogSection />), id);
      [entry.client, entry.mission, entry.location, ...entry.impact, ...entry.stack].forEach((fact) =>
        expect(text).toContain(fact),
      );
    },
  );

  it("dit « depuis » pour la mission en cours, et signale les stages", () => {
    const host = render(<ExperienceLogSection />);
    expect(missionText(host, "talan-sncf")).toContain("depuis juin 2024");
    expect(missionText(host, "digit-xamarin")).toContain("Xamarin Developer, stage");
  });

  it("dresse un chiffre par mission, tiré de ses propres faits", () => {
    const figures = [...render(<ExperienceLogSection />).querySelectorAll("[data-figure]")];
    expect(figures).toHaveLength(EXPERIENCE_DATA.length);
    EXPERIENCE_DATA.forEach(({ highlight, impact }, index) => {
      expect(figures[index].textContent).toContain(highlight.label);
      /* Un chiffre géant ne peut pas être une invention : il est dans la liste */
      expect(impact.some((fact) => fact.includes(highlight.value))).toBe(true);
    });
  });

  it("tait les chiffres décoratifs aux lecteurs d'écran", () => {
    const host = render(<ExperienceLogSection />);
    expect(host.querySelector(".corridor")?.getAttribute("aria-hidden")).toBe("true");
  });
});
