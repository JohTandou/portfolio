import { describe, expect, it } from "vitest";
import { render } from "@/lib/testing/render";
import { FooterSection } from "@/sections/FooterSection";

const renderFooter = () => render(<FooterSection />).querySelector<HTMLElement>("footer")!;

describe("FooterSection", () => {
  it("signe la page, une seule fois pour les lecteurs d'écran", () => {
    const footer = renderFooter();
    const spoken = [...footer.querySelectorAll("p")].filter((line) => line.textContent === "JOH TANDOU" && !line.closest("[aria-hidden]"));
    expect(spoken).toHaveLength(1);
    expect(footer.querySelector("h1, h2")).toBeNull();
  });

  it.each([
    ["Email", "mailto:johtandou@gmail.com"],
    ["LinkedIn", "https://www.linkedin.com/in/johtandou/"],
    ["GitHub", "https://github.com/JohTandou"],
  ])("mène à %s", (label, href) => {
    const link = [...renderFooter().querySelectorAll("a")].find((anchor) => anchor.textContent === label)!;
    expect(link.getAttribute("href")).toBe(href);
    if (href.startsWith("http")) expect(link.rel).toBe("noopener noreferrer");
  });

  it("propose de remonter à l'accueil", () => {
    const back = renderFooter().querySelector<HTMLAnchorElement>(".footer__back")!;
    expect(back.textContent).toBe("Remonter sous la pluie");
    expect(back.getAttribute("href")).toMatch(/#hero$/);
  });
});
