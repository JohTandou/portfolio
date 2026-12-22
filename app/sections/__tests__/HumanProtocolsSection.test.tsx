import { describe, expect, it } from "vitest";
import { COPY } from "@/lib/copy";
import { EXPERIENCE_DATA } from "@/lib/experience";
import { render } from "@/lib/testing/render";
import { HumanProtocolsSection } from "@/sections/HumanProtocolsSection";

const renderSection = () => render(<HumanProtocolsSection />).querySelector<HTMLElement>("#human-protocols")!;

describe("HumanProtocolsSection", () => {
  it("annonce son sujet et se nomme par son titre", () => {
    const section = renderSection();
    expect(section.querySelector("h2")?.textContent).toBe("Autour de la table.");
    expect(section.getAttribute("aria-labelledby")).toBe(section.querySelector("h2")?.id);
    expect(section.textContent).toContain(COPY.humanProtocolsSubtitle);
  });

  it("fait parler les cinq qualités, dans l'ordre", () => {
    const names = [...renderSection().querySelectorAll("ol > li h3")].map((name) => name.textContent);
    expect(names).toEqual(["Adaptation", "Sens du terrain", "Fiabilité", "Esprit d’équipe", "Curiosité appliquée"]);
  });

  it.each([
    ["Adaptation", ["Xamarin", "React/FastAPI", "Angular", "Java/Swing", "SNCF"]],
    ["Sens du terrain", ["support de 20 utilisateurs", "mise en production"]],
    ["Fiabilité", ["JUnit", "Pytest", "scripts SQL"]],
    ["Esprit d’équipe", ["Daily scrums", "Ekiden"]],
    ["Curiosité appliquée", ["Devoxx", "Swarm"]],
  ])("appuie « %s » sur des faits", (name, facts) => {
    const speech = [...renderSection().querySelectorAll("li")].find((item) => item.querySelector("h3")?.textContent === name);
    facts.forEach((fact) => expect(speech?.textContent).toContain(fact));
  });

  it("relie chaque lieu cité à une mission qui existe", () => {
    const targets = [...renderSection().querySelectorAll("a")].map((link) => link.getAttribute("href"));
    const known = ["#missions", ...EXPERIENCE_DATA.map(({ id }) => `#experience-${id}`)];
    expect(targets.length).toBeGreaterThanOrEqual(5);
    targets.forEach((target) => expect(known).toContain(target));
  });

  it("n'utilise plus de carte de verre", () => {
    expect(renderSection().querySelector(".glass-card")).toBeNull();
  });
});
