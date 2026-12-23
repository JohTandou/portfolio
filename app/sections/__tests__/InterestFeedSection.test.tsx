import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "gsap";
import { render } from "@/lib/testing/render";
import { InterestFeedSection } from "@/sections/InterestFeedSection";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const renderSection = () => render(<InterestFeedSection />).querySelector<HTMLElement>("#interests")!;

describe("InterestFeedSection", () => {
  it("annonce son sujet", () => {
    expect(renderSection().querySelector("h2")?.textContent).toBe("Ce qui nourrit mon regard.");
  });

  it.each([
    ["Tennis et padel", "Réflexes calibrés pour basse latence."],
    ["Beatmaking, MAO", "Compositeur en chambre."],
    ["Photographie, vidéographie, montage", "Cadrer le réel, le couper, le ré-assembler."],
  ])("présente « %s » avec sa phrase", (title, sentence) => {
    const item = [...renderSection().querySelectorAll("li")].find((lens) => lens.querySelector("h3")?.textContent === title);
    expect(item?.textContent).toContain(sentence);
  });

  it("change le son d'une case et l'annonce", () => {
    const pad = renderSection().querySelectorAll<HTMLButtonElement>(".pad")[1];
    expect(pad.getAttribute("aria-label")).toBe("Pas 2, silence");
    act(() => pad.click());
    expect(pad.getAttribute("aria-label")).toBe("Pas 2, grosse caisse");
  });

  describe("l'échange", () => {
    let serve: (() => void) | undefined;
    beforeEach(() => {
      /* On tient le service en main : pas d'attente aléatoire dans un test */
      vi.spyOn(gsap, "delayedCall").mockImplementation((_, callback) => {
        serve = callback as () => void;
        return { kill() {} } as unknown as gsap.core.Tween;
      });
    });
    afterEach(() => { vi.restoreAllMocks(); });

    const start = () => {
      const section = renderSection();
      const button = section.querySelector<HTMLButtonElement>(".lens--rally .button")!;
      const press = () => act(() => button.click());
      return { press, button, status: () => section.querySelector('[role="status"]')?.textContent };
    };

    it("mesure le temps de réaction réel", () => {
      const now = vi.spyOn(performance, "now");
      const { press, status, button } = start();
      press();
      expect(status()).toBe("Attendez la balle…");
      now.mockReturnValue(1000);
      act(() => serve!());
      now.mockReturnValue(1250);
      press();
      expect(status()).toBe("250 millisecondes. Réflexe de match.");
      expect(button.textContent).toBe("Rejouer");
    });

    it("signale un geste parti trop tôt", () => {
      const { press, status } = start();
      press();
      press();
      expect(status()).toContain("Trop tôt");
    });
  });
});
