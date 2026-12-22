import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockTravelTo, mockHoldScroll, mockToggleAudio, audio, position } = vi.hoisted(() => ({
  mockTravelTo: vi.fn(),
  mockHoldScroll: vi.fn(),
  mockToggleAudio: vi.fn(),
  audio: { isActive: false },
  position: { report: (_position: number, _hasLeftHero: boolean) => {} },
}));
vi.mock("../../engine/clock", () => ({ travelTo: mockTravelTo, holdScroll: mockHoldScroll }));
vi.mock("../../engine/position", () => ({
  watchPosition: (onChange: typeof position.report) => {
    position.report = onChange;
    return () => {};
  },
}));
vi.mock("../../hooks/useAudioPlayer", () => ({
  useAudioPlayer: () => ({ isActive: audio.isActive, toggle: mockToggleAudio, activate: vi.fn(), deactivate: vi.fn() }),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: ({ fill, priority, quality, ...props }: Record<string, unknown>) => <img {...props} />,
}));

import { PLACES } from "../../lib/places";
import { Navigation } from "../Navigation";

let container: HTMLElement;
let root: Root;

function renderNavigation() {
  act(() => root.render(<Navigation />));
}

beforeEach(() => {
  vi.clearAllMocks();
  audio.isActive = false;
  /* jsdom n'implémente pas l'ouverture des <dialog>. Mouvement réduit : la
     fermeture est immédiate, sans attendre une animation. */
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) { this.open = true; });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) { this.open = false; });
  vi.spyOn(window, "matchMedia").mockImplementation((media: string) => ({
    matches: true, media, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }) as unknown as MediaQueryList);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("Navigation — où je suis", () => {
  it("offre un lien nommé vers chacun des dix lieux, dans l'ordre de la page", () => {
    renderNavigation();
    const ticks = Array.from(container.querySelectorAll<HTMLAnchorElement>(".nav__tick"));
    expect(ticks.map((tick) => tick.getAttribute("href"))).toEqual(PLACES.map(({ id }) => `#${id}`));
    ticks.forEach((tick, index) => expect(tick.getAttribute("aria-label")).toBe(PLACES[index].name));
  });

  it("affiche et annonce le lieu courant", () => {
    renderNavigation();
    act(() => position.report(3.4, true));
    expect(container.querySelector(".nav__place")?.textContent).toBe("Missions");
    const current = container.querySelectorAll('.nav__tick[aria-current="location"]');
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute("aria-label")).toBe("Missions");
    /* Hors du hero, la barre reçoit un fond : le contenu passe dessous */
    expect(container.querySelector("header")?.hasAttribute("data-sheltered")).toBe(true);
  });
});

describe("Navigation — où aller", () => {
  it("garde le contact accessible en permanence", () => {
    renderNavigation();
    const contact = container.querySelector<HTMLAnchorElement>('header a.button[href="#contact"]');
    expect(contact?.textContent).toBe("Contacter");
  });

  it("ramène à l'accueil depuis le logo", () => {
    document.body.insertAdjacentHTML("beforeend", '<section id="hero"></section>');
    renderNavigation();
    const brand = container.querySelector<HTMLAnchorElement>(".nav__brand")!;
    expect(brand.getAttribute("aria-label")).toContain("Joh Tandou");
    expect(brand.querySelector("img")?.getAttribute("src")).toBe("/logo.png");
    act(() => brand.click());
    expect(mockTravelTo).toHaveBeenCalledWith("hero");
  });

  it("laisse le navigateur gérer un clic avec touche de modification", () => {
    document.body.insertAdjacentHTML("beforeend", '<section id="hero"></section>');
    renderNavigation();
    const brand = container.querySelector<HTMLAnchorElement>(".nav__brand")!;
    act(() => { brand.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true })); });
    expect(mockTravelTo).not.toHaveBeenCalled();
  });
});

describe("Navigation — plan", () => {
  const openPlan = () => act(() => container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!.click());

  it("ouvre les dix lieux et suspend le défilement", () => {
    renderNavigation();
    expect(container.querySelectorAll(".plan__place")).toHaveLength(0);
    openPlan();
    expect(container.querySelector("dialog")?.open).toBe(true);
    expect(container.querySelectorAll(".plan__place")).toHaveLength(PLACES.length);
    expect(mockHoldScroll).toHaveBeenLastCalledWith(true);
  });

  it("se ferme avec Échap et rend le défilement", () => {
    renderNavigation();
    openPlan();
    act(() => { container.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true })); });
    expect(container.querySelector("dialog")?.open).toBe(false);
    expect(mockHoldScroll).toHaveBeenLastCalledWith(false);
  });

  it("se ferme et conduit au lieu choisi", () => {
    document.body.insertAdjacentHTML("beforeend", '<section id="missions"></section>');
    renderNavigation();
    openPlan();
    act(() => container.querySelector<HTMLAnchorElement>('.plan__place[href="#missions"]')!.click());
    expect(container.querySelector("dialog")?.open).toBe(false);
    expect(mockTravelTo).toHaveBeenCalledWith("missions");
  });
});

describe("Navigation — son", () => {
  const sound = () => container.querySelector<HTMLButtonElement>(".nav__sound")!;

  it("est coupé par défaut, et l'annonce", () => {
    renderNavigation();
    expect(sound().textContent).toBe("Activer le son");
    expect(sound().getAttribute("aria-label")).toBe("Activer le son : musique d’ambiance");
  });

  it("annonce l'état actif", () => {
    audio.isActive = true;
    renderNavigation();
    expect(sound().getAttribute("aria-label")).toBe("Couper le son : musique d’ambiance");
  });

  it("bascule au clic, y compris en mouvement réduit", () => {
    renderNavigation();
    act(() => sound().click());
    expect(mockToggleAudio).toHaveBeenCalledTimes(1);
  });
});
