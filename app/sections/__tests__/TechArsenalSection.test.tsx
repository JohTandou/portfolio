import { act } from "react";
import { describe, expect, it } from "vitest";
import { COPY } from "@/lib/copy";
import { render } from "@/lib/testing/render";
import { CABLES, PROJECTS, projectsUsing, TOOLS } from "@/lib/wiring";
import { TechArsenalSection } from "@/sections/TechArsenalSection";

const renderSection = () => render(<TechArsenalSection />).querySelector<HTMLElement>("#tech-arsenal")!;
const plug = (section: HTMLElement, name: string) =>
  [...section.querySelectorAll<HTMLButtonElement>(".plug")].find((button) => button.querySelector(".plug__name")?.textContent === name)!;
const litNames = (section: HTMLElement) =>
  [...section.querySelectorAll('.plug[data-state="lit"] .plug__name')].map((name) => name.textContent);
const readout = (section: HTMLElement) => section.querySelector(".board__readout")?.textContent;

describe("TechArsenalSection", () => {
  it("annonce son sujet et ses trois familles d'outils", () => {
    const section = renderSection();
    expect(section.querySelector("h2")?.textContent).toBe("Chaque outil, et là où il a servi.");
    expect(section.textContent).toContain(COPY.techArsenalSubtitle);
    const groups = [...section.querySelectorAll(".board h3")].map((title) => title.textContent);
    expect(groups[0]).toBe("Professionnel");
    expect(groups[1]).toContain("Produits livrés");
    expect(groups[2]).toBe("IA et automatisation");
  });

  it("affiche tous les outils et tous les projets, dans le tableau comme dans la liste", () => {
    const section = renderSection();
    TOOLS.forEach((tool) => expect(plug(section, tool)).toBeDefined());
    PROJECTS.forEach(({ name }) => expect(plug(section, name)).toBeDefined());
    const listed = [...section.querySelectorAll(".tools__list dt")].map((term) => term.textContent);
    expect(listed.sort()).toEqual([...TOOLS].sort());
  });

  it("tire un câble par usage réel, Java branché au départ", () => {
    const section = renderSection();
    expect(section.querySelectorAll("[data-cable]")).toHaveLength(CABLES.length);
    expect(plug(section, "Java").getAttribute("aria-pressed")).toBe("true");
    expect(litNames(section)).toEqual(projectsUsing("Java").map(({ name }) => name));
  });

  it("montre, au clic sur un projet, les outils qui l'ont construit", () => {
    const section = renderSection();
    act(() => plug(section, "TopSeeker").click());
    expect(plug(section, "TopSeeker").getAttribute("aria-pressed")).toBe("true");
    expect(litNames(section)).toEqual(["Next.js", "FastAPI", "Supabase"]);
    expect(readout(section)).toBe("3outilspour TopSeeker");
  });

  it("dit franchement quand un outil n'a servi à aucun projet listé", () => {
    const section = renderSection();
    act(() => plug(section, "Codex").click());
    expect(litNames(section)).toEqual([]);
    expect(readout(section)).toContain("Codex ne figure dans la pile d’aucun de ces projets.");
  });

  it("ne prend que deux arrêts de tabulation, et se parcourt aux flèches", () => {
    const section = renderSection();
    const stops = () => [...section.querySelectorAll<HTMLButtonElement>(".plug")]
      .filter((button) => button.tabIndex === 0)
      .map((button) => button.querySelector(".plug__name")?.textContent);
    expect(stops()).toEqual(["Java", PROJECTS[0].name]);
    const press = (key: string) => act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
    act(() => plug(section, "Java").focus());
    press("ArrowDown");
    expect(document.activeElement).toBe(plug(section, "Swing"));
    expect(stops()[0]).toBe("Swing");
    press("End");
    press("ArrowRight");
    expect(document.activeElement).toBe(plug(section, TOOLS[TOOLS.length - 1]));
    press("Home");
    expect(document.activeElement).toBe(plug(section, "Java"));
  });
});
