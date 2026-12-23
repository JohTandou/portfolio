import { act } from "react";
import { describe, expect, it } from "vitest";
import { COPY } from "@/lib/copy";
import { render } from "@/lib/testing/render";
import { LanguageModulesSection } from "@/sections/LanguageModulesSection";

const renderSection = () => render(<LanguageModulesSection />).querySelector<HTMLElement>("#languages")!;
const line = (section: HTMLElement, lang: string) => section.querySelector<HTMLElement>(`.tongue[data-lang="${lang}"]`)!;

describe("LanguageModulesSection", () => {
  it("annonce son sujet", () => {
    const section = renderSection();
    expect(section.querySelector("h2")?.textContent).toBe("La même phrase, trois langues.");
    expect(section.textContent).toContain(COPY.languageModulesSubtitle);
  });

  it.each([
    ["fr", "Je construis des applications", "qui résistent au réel.", ["Français", "Langue maternelle"]],
    ["en", "I build applications", "that hold up in the real world.", ["Anglais", "C1", "TOEIC 840/990", "ILSC", "Montréal", "2023"]],
    ["es", "Construyo aplicaciones", "que resisten la realidad.", ["Espagnol", "B1"]],
  ])("dit la phrase en %s, prononçable, avec son niveau et ses preuves", (lang, start, end, facts) => {
    const item = line(renderSection(), lang);
    const phrase = item.querySelector<HTMLElement>(".tongue__phrase")!;
    expect(phrase.lang).toBe(lang);
    expect(phrase.textContent).toContain(start);
    expect(phrase.textContent).toContain(end);
    facts.forEach((fact) => expect(item.textContent).toContain(fact));
  });

  it("éclaire ensemble les morceaux qui se répondent", () => {
    const section = renderSection();
    const part = line(section, "en").querySelectorAll(".tongue__part")[2];
    /* jsdom n'a pas de PointerEvent : React lit seulement ces champs */
    const event = Object.assign(new MouseEvent("pointerover", { bubbles: true }), { pointerType: "mouse" });
    act(() => { part.dispatchEvent(event); });
    const lit = [...section.querySelectorAll('[data-lit="true"]')].map((piece) => piece.textContent);
    expect(lit).toEqual(["qui résistent", "that hold up", "que resisten"]);
  });

  it("ne note aucune langue en pourcentage", () => {
    expect(renderSection().textContent).not.toContain("%");
  });
});
