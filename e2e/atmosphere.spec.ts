import { test, expect } from "@playwright/test";

/* ── Atmosphère E2E — Pluie ─────────────────────────────────────────
   Vérifie la pluie sur les vitres du trajet (#identity, canvas WebGL
   unique) et sur la passerelle (#roadmap), dans ce même canvas.
   Contrôle : présence canvas, z-index rain < contenu, pointer-events,
   reduced-motion rain inactive, et pause hors viewport. */

/** Le canvas du site, quand il est prêté au trajet identité, expérience, missions. */
const VOYAGE_RAIN = '.voyage canvas[data-scene="voyage"]';
/** Le même, prêté au trajet objectifs, contact, pied de page. */
const FINALE_RAIN = '.finale canvas[data-scene="finale"]';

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
    });

    test("présence du canvas de pluie, un seul pour toute la page", async ({ page }) => {
      const rain = page.locator(FINALE_RAIN);
      await expect(rain).toHaveCount(1, { timeout: 15000 });
      await expect(rain).toHaveAttribute("data-running", "true");
      await expect(page.locator("canvas[data-scene]")).toHaveCount(1);
    });

    test("pluie sous le contenu", async ({ page }) => {
      await expect(page.locator(FINALE_RAIN)).toBeAttached({ timeout: 15000 });
      const heading = page.locator("#roadmap-title");
      await heading.scrollIntoViewIfNeeded();
      const isOnTop = await heading.evaluate((element) => {
        const { left, top, height } = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(left + 40, top + height / 2));
      });
      expect(isOnTop).toBe(true);
    });

    test("pointer-events: none sur le canvas de pluie", async ({ page }) => {
      const rain = page.locator(FINALE_RAIN);
      await expect(rain).toHaveAttribute("aria-hidden", "true", { timeout: 15000 });
      await expect(rain).toHaveCSS("pointer-events", "none");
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

      await expect(page.locator("canvas[data-scene]")).toHaveCount(0);
      await expect(page.locator(".finale .voyage__plate img").filter({ visible: true })).not.toHaveCount(0);
      await expect(page.locator("#roadmap h3")).toHaveText(["Aujourd’hui", "Ensuite", "Plus loin"]);

      await ctx.close();
    });
  });

  /* ──── Pause hors viewport ─────────────────────────────────────── */

  test.describe("Pause hors viewport", () => {
    test("la pluie s'arrête quand plus rien ne la montre", async ({ page }) => {
      await waitForSection(page, "identity");
      const canvas = page.locator("canvas[data-scene]");
      /* D'abord prouver qu'elle tourne, sinon l'arrêt ne prouverait rien */
      await expect(page.locator(VOYAGE_RAIN)).toHaveAttribute("data-running", "true", { timeout: 15000 });

      /* Les trajets couvrent maintenant toute la page : un bloc vide ajouté
         après le pied de page les fait tous sortir de l'écran */
      await page.evaluate(() => {
        const beyond = document.createElement("div");
        beyond.style.height = "300vh";
        document.body.append(beyond);
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      });
      await expect(canvas).toHaveAttribute("data-running", "false", { timeout: 5000 });
    });
  });
});
