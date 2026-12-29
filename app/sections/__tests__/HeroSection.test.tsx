import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* La scène WebGL a ses propres tests ; ici, on vérifie le HTML livré. */
const { mockCreateStage, mockTravelTo } = vi.hoisted(() => ({
  mockCreateStage: vi.fn(),
  mockTravelTo: vi.fn(),
}));
vi.mock("../../scene/stage", () => ({ createStage: mockCreateStage }));
vi.mock("../../engine/clock", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../engine/clock")>()),
  travelTo: mockTravelTo,
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: ({ fill, priority, quality, ...props }: Record<string, unknown>) => <img {...props} />,
}));

import { HeroSection } from "../HeroSection";

let container: HTMLElement;
let root: Root;

async function renderHero() {
  await act(async () => {
    root.render(<HeroSection cdiDuration="2 ans 8 mois" />);
  });
  /* L'import différé de la scène se résout après le rendu */
  await act(async () => {
    await vi.dynamicImportSettled();
  });
}

beforeEach(() => {
  mockCreateStage.mockReset().mockResolvedValue({ destroy: vi.fn() });
  mockTravelTo.mockReset();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
});

describe("HeroSection — contenu", () => {
  it("affiche le nom complet dans l'unique H1, sans copie décorative dedans", async () => {
    await renderHero();
    const titles = container.querySelectorAll("h1");
    expect(titles).toHaveLength(1);
    expect(titles[0].textContent).toBe("JOH TANDOU");
    expect(titles[0].className).toContain("font-display");
  });

  it("affiche l'intitulé métier en H2", async () => {
    await renderHero();
    expect(container.querySelector("h2")?.textContent).toBe("Software Engineer, Java & Full-Stack");
  });

  it("affiche le sous-titre et la pile exacts de la copie centralisée", async () => {
    await renderHero();
    const texts = Array.from(container.querySelectorAll("p"), (p) => p.textContent);
    expect(texts).toContain(
      "3 ans d’expérience (dont 2 ans 8 mois en CDI) sur des applications métier, des interfaces web et des produits mis en production.",
    );
    const stack = Array.from(container.querySelectorAll("p.font-mono"), (p) => p.textContent?.replaceAll("\u00a0", " "));
    expect(stack).toContain("Java/Swing · Angular · React/Next.js · Python/FastAPI · SQL");
  });

  it("affiche l'accroche publique, sans vocabulaire banni", async () => {
    await renderHero();
    const tagline = container.querySelector(".hero__tagline")?.textContent;
    expect(tagline).toBe(
      "Du desktop Java/Swing au SaaS full-stack\u00a0: je construis des applications qui résistent au réel.",
    );
    expect(container.textContent).not.toMatch(/opérationnel|DISPONIBLE/);
  });

  it("affiche les preuves Talan et TopSeeker, reliées à leurs sections", async () => {
    await renderHero();
    const proofs = Array.from(container.querySelectorAll(".hero__proofs li"));
    expect(proofs.find((p) => p.textContent?.includes("Talan"))?.querySelector("a")?.getAttribute("href")).toBe("#experience");
    expect(proofs.find((p) => p.textContent?.includes("TopSeeker"))?.querySelector("a")?.getAttribute("href")).toBe("#missions");
  });

  it("place la garde de navigation avant le H1", async () => {
    await renderHero();
    const spacer = container.querySelector('[data-testid="hero-nav-spacer"]');
    const h1 = container.querySelector("h1")!;
    expect(spacer?.className).toContain("h-8");
    expect(spacer!.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("HeroSection — contact", () => {
  it("propose un vrai lien vers le contact, utilisable sans script", async () => {
    await renderHero();
    const link = container.querySelector<HTMLAnchorElement>('a.button[href="#contact"]');
    expect(link?.textContent).toBe("Contacter Joh");
  });

  it("conduit au contact au clic", async () => {
    const contact = document.createElement("section");
    contact.id = "contact";
    document.body.appendChild(contact);
    await renderHero();
    act(() => container.querySelector<HTMLAnchorElement>('a.button[href="#contact"]')!.click());
    expect(mockTravelTo).toHaveBeenCalledWith("contact");
  });
});

describe("HeroSection — charge", () => {
  it("propose de monter puis de baisser la charge quand la scène est prête", async () => {
    await renderHero();
    const button = container.querySelector<HTMLButtonElement>(".charge__button")!;
    expect(button.textContent).toBe("Monter la charge");
    expect(container.querySelector(".charge__note")?.textContent).toContain("reste au sec");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    act(() => button.click());
    expect(button.textContent).toBe("Revenir au calme");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    /* Le spectacle se conclut sur un fait vérifiable du CV */
    expect(container.querySelector(".charge__note")?.textContent).toContain("Hardis");
  });

  it("remplace le bouton par le fait qu'il illustre si WebGL2 manque", async () => {
    mockCreateStage.mockResolvedValue(null);
    await renderHero();
    expect(container.querySelector(".charge__button")).toBeNull();
    expect(container.querySelector(".charge__proof")?.textContent).toContain("Hardis");
  });

  it("n'initialise aucune scène en mouvement réduit", async () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((media: string) => ({
      matches: media.includes("reduce"), media, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    await renderHero();
    expect(mockCreateStage).not.toHaveBeenCalled();
    expect(container.querySelector(".charge__proof")).not.toBeNull();
    window.matchMedia = original;
  });
});
