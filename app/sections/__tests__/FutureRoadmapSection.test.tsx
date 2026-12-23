import { describe, expect, it } from "vitest";
import { COPY } from "@/lib/copy";
import { render } from "@/lib/testing/render";
import { FutureRoadmapSection } from "@/sections/FutureRoadmapSection";

const renderSection = () => render(<FutureRoadmapSection />).querySelector<HTMLElement>("#roadmap")!;

describe("FutureRoadmapSection", () => {
  it("affiche son titre et les trois échéances, de la plus proche à la plus lointaine", () => {
    const section = renderSection();
    expect(section.querySelector("h2")?.textContent).toBe("La suite, de près puis de loin.");
    expect([...section.querySelectorAll("h3")].map((title) => title.textContent)).toEqual(["Aujourd’hui", "Ensuite", "Plus loin"]);
  });

  it.each(["now", "mid", "long"] as const)("garde l'objectif et le texte de « %s »", (id) => {
    const horizon = renderSection().querySelector(`[data-horizon="${id}"]`)!;
    expect(horizon.textContent).toContain(COPY.roadmap[id].title);
    expect(horizon.textContent).toContain(COPY.roadmap[id].manifesto);
  });

  it("offre un bouton par échéance, dont le double flou reste décoratif", () => {
    const stops = [...renderSection().querySelectorAll<HTMLButtonElement>("[data-ring]")];
    expect(stops).toHaveLength(3);
    stops.forEach((stop) => expect(stop.querySelector(".ring__soft")?.getAttribute("aria-hidden")).toBe("true"));
    expect(stops.map((stop) => stop.getAttribute("aria-current"))).toEqual(["true", null, null]);
  });
});
