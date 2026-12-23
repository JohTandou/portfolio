import { describe, expect, it } from "vitest";
import { COPY } from "@/lib/copy";
import { render } from "@/lib/testing/render";
import { IdentitySection } from "@/sections/IdentitySection";

const renderSection = () => render(<IdentitySection />).querySelector<HTMLElement>("#identity")!;
/** Le groupe de faits rangé sous un intitulé. */
const factsOf = (section: HTMLElement, term: string) =>
  [...section.querySelectorAll("dt")].find((dt) => dt.textContent === term)?.parentElement?.textContent;

describe("IdentitySection", () => {
  it("présente Joh : portrait décrit, déclaration et métier", () => {
    const section = renderSection();
    expect(section.querySelector("img")?.alt).toContain("Joh Tandou");
    expect(section.querySelector("h2")?.textContent).toBe(COPY.identityStatement);
    expect(section.textContent).toContain(COPY.identityBio);
  });

  it("dit où il est, son statut et son expérience", () => {
    const facts = factsOf(renderSection(), "Île-de-France");
    expect(facts).toContain(COPY.identityStatut);
    expect(facts).toContain("3 ans d’expérience");
  });

  it.each([
    ["EFREI Paris", "Diplôme d’ingénieur", "2021 à 2023"],
    ["Université Paris Cité", "Licence Informatique et Applications", "2018 à 2021"],
  ])("associe %s à son diplôme et à ses dates", (school, degree, years) => {
    const facts = factsOf(renderSection(), school);
    expect(facts).toContain(degree);
    expect(facts).toContain(years);
  });

  it("nomme la section par son titre et n'utilise plus de carte de verre", () => {
    const section = renderSection();
    expect(section.getAttribute("aria-labelledby")).toBe(section.querySelector("h2")?.id);
    expect(section.querySelector(".glass-card")).toBeNull();
  });
});
