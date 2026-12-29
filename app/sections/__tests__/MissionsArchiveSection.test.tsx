import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MISSIONS_DATA } from "@/lib/missions";
import { render } from "@/lib/testing/render";
import { MissionsArchiveSection } from "@/sections/MissionsArchiveSection";

const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  /* Mouvement réduit : ouverture immédiate, on teste le comportement */
  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduced-motion"), media: query,
    addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
  /* jsdom ne sait pas ouvrir un <dialog> */
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  history.replaceState(null, "", "/");
});
afterEach(() => { window.matchMedia = originalMatchMedia; });

const dialog = () => document.querySelector<HTMLDialogElement>("dialog.dossier")!;
const sheet = () => [...dialog().querySelectorAll("article")].filter((article) => !article.hidden);
const linkTo = (id: string) =>
  document.querySelector<HTMLAnchorElement>(`section > :not(dialog) a[href="#mission-${id}"]`)!;
const click = (element: Element, init: MouseEventInit = {}) => {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
  act(() => { element.dispatchEvent(event); });
  return event;
};

describe("MissionsArchiveSection", () => {
  it("met TopSeeker en tête, puis les cinq autres projets", () => {
    const host = render(<MissionsArchiveSection />);
    expect(host.querySelector(".missions__name")?.textContent).toBe("TopSeeker");
    const names = [...host.querySelectorAll(".index__name")].map((name) => name.textContent);
    expect(names).toEqual(MISSIONS_DATA.slice(1).map(({ name }) => name));
    /* Chaque projet dit ce qu'il fait sans qu'on ouvre son dossier */
    const pitches = [...host.querySelectorAll(".missions__pitch, .index__pitch")].map((pitch) => pitch.textContent);
    expect(pitches).toEqual(MISSIONS_DATA.map(({ pitch }) => pitch));
  });

  it("dessine un plan propre à chaque mission", () => {
    const plans = [...render(<MissionsArchiveSection />).querySelectorAll(".projector__plan")];
    expect(plans).toHaveLength(MISSIONS_DATA.length);
    expect(plans.every((plan) => plan.querySelector("svg"))).toBe(true);
    expect(new Set(plans.map((plan) => plan.innerHTML)).size).toBe(MISSIONS_DATA.length);
  });

  it("projette le plan de la ligne qui reçoit le focus", () => {
    const host = render(<MissionsArchiveSection />);
    act(() => linkTo("puck-collector").focus());
    expect(host.querySelector('[data-active="true"]')?.getAttribute("data-flip-id")).toBe("plan-puck-collector");
  });

  it("ouvre le dossier demandé, seul, à une adresse partageable", () => {
    render(<MissionsArchiveSection />);
    click(linkTo("zero-waste"));
    expect(dialog().open).toBe(true);
    expect(location.hash).toBe("#mission-zero-waste");
    expect(sheet()).toHaveLength(1);
    expect(sheet()[0].querySelector("h2")?.textContent).toBe("UseFood");
  });

  it("montre tous les faits et tous les liens de chaque dossier", () => {
    render(<MissionsArchiveSection />);
    MISSIONS_DATA.forEach((mission) => {
      const article = document.querySelector(`#dossier-${mission.id}`)!.closest("article")!;
      /* Une réalisation titrée s'affiche en liste : chaque élément doit y être */
      const built = mission.chapters ? mission.objectives.flatMap((line) => line.split(", ")) : mission.objectives;
      if (mission.chapters) expect(mission.chapters).toHaveLength(mission.objectives.length);
      [mission.briefing, ...built, ...mission.arsenal].forEach((fact) =>
        expect(article.textContent).toContain(fact),
      );
      mission.access.forEach(({ url }) => {
        const link = article.querySelector<HTMLAnchorElement>(`a[href="${url}"]`);
        expect(link?.target).toBe("_blank");
        expect(link?.rel).toBe("noopener noreferrer");
      });
    });
  });

  it("date le projet, pas sa mise en ligne", () => {
    render(<MissionsArchiveSection />);
    const article = document.querySelector("#dossier-bible-ai")!.closest("article")!;
    expect(article.querySelector(".dossier__period")!.textContent).toBe("Projet depuis mars 2026, en production");
  });

  it("ne met en avant que des chiffres déjà écrits dans les faits", () => {
    MISSIONS_DATA.forEach(({ highlight, briefing, objectives }) => {
      if (!highlight) return;
      const facts = [briefing, ...objectives].join(" ");
      expect(facts).toMatch(new RegExp(`\\b${parseInt(highlight.value, 10)} ${highlight.label}`));
    });
  });

  it("se ferme avec Échap et rend l'adresse de départ", async () => {
    render(<MissionsArchiveSection />);
    click(linkTo("bible-ai"));
    await act(async () => {
      dialog().dispatchEvent(new Event("cancel", { cancelable: true }));
      await vi.waitFor(() => expect(location.hash).toBe(""));
    });
    await vi.waitFor(() => expect(dialog().open).toBe(false));
  });

  it("passe au dossier suivant sans allonger l'historique", () => {
    render(<MissionsArchiveSection />);
    click(linkTo("topseeker"));
    const { length } = history;
    click(sheet()[0].querySelector('a[href="#mission-swarm-wiki"]')!);
    expect(location.hash).toBe("#mission-swarm-wiki");
    expect(history.length).toBe(length);
    expect(sheet()[0].querySelector("h2")?.textContent).toBe("Agent Swarm");
  });

  it("ouvre directement le dossier d'un lien partagé", async () => {
    history.replaceState(null, "", "/#mission-strategy-ai");
    render(<MissionsArchiveSection />);
    await vi.waitFor(() => expect(dialog().open).toBe(true));
    click(dialog().querySelector(".dossier__bar button")!);
    expect(dialog().open).toBe(false);
    expect(location.hash).toBe("#missions");
  });

  it("laisse le navigateur ouvrir un nouvel onglet", () => {
    render(<MissionsArchiveSection />);
    const event = click(linkTo("topseeker"), { metaKey: true });
    expect(event.defaultPrevented).toBe(false);
    expect(dialog().open).toBe(false);
  });
});
