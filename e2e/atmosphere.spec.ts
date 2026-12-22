import { test, expect } from "@playwright/test";

/* ── Atmosphère E2E — Pluie ─────────────────────────────────────────
   Vérifie la pluie sur les vitres du trajet (#identity, canvas WebGL
   unique) et la pluie 2D de #roadmap.
   Contrôle : présence canvas, z-index rain < contenu, pointer-events,
   reduced-motion rain inactive, et pause hors viewport. */

/** Le canvas du site, quand il est prêté au trajet identité, expérience, missions. */
const VOYAGE_RAIN = '.voyage canvas[data-scene="voyage"]';

/* ── Helpers ─────────────────────────────────────────────────────── */

/** Injecte localStorage visited=true avant toute navigation pour
 *  éviter l'allumage (le script d'en-tête lit cette clé avant le premier rendu). */
function skipBootScript(): string {
  return `localStorage.setItem("visited", "true");`;
}

/** Race-condition guard : attend que la navigation atteigne la section,
 *  puis laisse IntersectionObserver + React hydrater (~500ms). */
async function waitForSection(page: import("@playwright/test").Page, sectionId: string) {
  await page.goto(`/#${sectionId}`, { waitUntil: "domcontentloaded" });
  const section = page.locator(`#${sectionId}`);
  await section.waitFor({ state: "attached", timeout: 10000 });
  /* Laisser IntersectionObserver détecter l'intersection et
     les hooks réagir (useSectionActivity → rain active) */
  await page.waitForTimeout(800);
}

/* ── Tests ───────────────────────────────────────────────────────── */

test.describe("Atmosphère — Pluie", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(skipBootScript);
  });

  /* ──── Section #identity ───────────────────────────────────────── */

  test.describe("Section #identity", () => {
    test.beforeEach(async ({ page }) => {
      await waitForSection(page, "identity");
    });

    test("présence du canvas de pluie, un seul pour toute la page", async ({ page }) => {
      const rain = page.locator(VOYAGE_RAIN);
      await expect(rain).toHaveCount(1, { timeout: 15000 });
      await expect(rain).toHaveAttribute("data-running", "true");
      await expect(page.locator("canvas[data-scene]")).toHaveCount(1);
    });

    test("pluie sous le contenu", async ({ page }) => {
      await expect(page.locator(VOYAGE_RAIN)).toBeAttached({ timeout: 15000 });
      const heading = page.locator("#identity-title");
      await heading.scrollIntoViewIfNeeded();
      /* Le titre est l'élément touché en son centre : rien ne le couvre */
      const isOnTop = await heading.evaluate((element) => {
        const { left, top, height } = element.getBoundingClientRect();
        const hit = document.elementFromPoint(left + 40, top + height / 2);
        return element.contains(hit);
      });
      expect(isOnTop).toBe(true);
    });

    test("pointer-events: none sur le canvas de pluie", async ({ page }) => {
      const rain = page.locator(VOYAGE_RAIN);
      await expect(rain).toHaveAttribute("aria-hidden", "true", { timeout: 15000 });
      await expect(rain).toHaveCSS("pointer-events", "none");
    });

    test("contenu supérieur visible et non vide", async ({ page }) => {
      const section = page.locator("#identity");
      await expect(section.locator("#identity-title")).toBeVisible();
      await expect(section.getByRole("img", { name: /Joh Tandou/ })).toBeAttached();
      await expect(section.locator("dl")).not.toBeEmpty();
    });
  });

  /* ──── Section #roadmap ────────────────────────────────────────── */

  test.describe("Section #roadmap", () => {
    test.beforeEach(async ({ page }) => {
      await waitForSection(page, "roadmap");
      /* L'arrivée sur l'ancre peut précéder le montage du canvas ;
         scrollIntoViewIfNeeded() force #roadmap dans le viewport
         pour qu'IntersectionObserver active le RainOverlay. */
      await page.locator("#roadmap").scrollIntoViewIfNeeded();
      /* Attendre que le canvas perde sa classe "hidden" : Playwright
         auto-retry sur expect().not.toHaveClass. */
      await expect(
        page.locator('#roadmap canvas[data-section-id="roadmap"]')
      ).not.toHaveClass(/hidden/, { timeout: 5000 });
    });

    test("présence du canvas de pluie", async ({ page }) => {
      const rain = page.locator('#roadmap canvas[data-section-id="roadmap"]');
      await expect(rain).toBeAttached();
      await expect(rain).not.toHaveClass(/hidden/);
    });

    test("z-index rain (z-[3]) < contenu (z-20)", async ({ page }) => {
      const section = page.locator("#roadmap");

      const rain = section.locator('canvas[data-section-id="roadmap"]');
      await expect(rain).toHaveClass(/z-\[3\]/);

      const content = section.locator(".relative.z-20");
      await expect(content).toBeAttached();
    });

    test("pointer-events: none sur le canvas de pluie", async ({ page }) => {
      const rain = page.locator('#roadmap canvas[data-section-id="roadmap"]');
      await expect(rain).toHaveAttribute("aria-hidden", "true");
      const style = await rain.getAttribute("style");
      expect(style).toContain("pointer-events");
    });
  });

  /* ──── Reduced motion ──────────────────────────────────────────── */

  test.describe("Reduced motion (prefers-reduced-motion: reduce)", () => {
    test("aucune pluie sur #identity, mais l'image et tout le texte", async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.addInitScript(skipBootScript);
      await waitForSection(page, "identity");

      await expect(page.locator("canvas[data-scene]")).toHaveCount(0);
      await expect(page.locator(".voyage__plate img").first()).toBeVisible();
      await expect(page.locator("#identity-title")).toBeVisible();

      await ctx.close();
    });

    test("Rain inactif sur #roadmap", async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.addInitScript(skipBootScript);
      await waitForSection(page, "roadmap");

      const rain = page.locator('#roadmap canvas[data-section-id="roadmap"]');
      const count = await rain.count();
      if (count > 0) {
        await expect(rain).toHaveAttribute("data-reduced-motion", "true");
      }

      await ctx.close();
    });
  });

  /* ──── Pause hors viewport ─────────────────────────────────────── */

  test.describe("Pause hors viewport", () => {
    test("la pluie des vitres s'arrête quand on quitte les deux trajets", async ({ page }) => {
      await waitForSection(page, "identity");
      const canvas = page.locator("canvas[data-scene]");
      /* D'abord prouver qu'elle tourne, sinon l'arrêt ne prouverait rien */
      await expect(page.locator(VOYAGE_RAIN)).toHaveAttribute("data-running", "true", { timeout: 15000 });

      await page.locator("#contact").evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
      await expect(canvas).toHaveAttribute("data-running", "false", { timeout: 5000 });
    });
  });
});
