import { test, expect, type Page } from "@playwright/test";

/* ── Scène du hero et navigation ────────────────────────────────────
   Pluie WebGL (présence, neutralité, pause hors écran, secours), allumage
   de la première visite, plan au clavier, liens partagés. */

const CANVAS = '#hero canvas[data-scene="hero"]';

const rememberVisit = (page: Page) =>
  page.addInitScript(() => localStorage.setItem("visited", "true"));

test.describe("Scène du hero", () => {
  test("le canvas est unique, décoratif et ne capte aucun clic", async ({ page }) => {
    await rememberVisit(page);
    await page.goto("/");
    const canvas = page.locator(CANVAS);
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute("aria-hidden", "true");
    await expect(canvas).toHaveCSS("pointer-events", "none");
  });

  test("la scène se met en pause hors de l'écran", async ({ page }) => {
    await rememberVisit(page);
    await page.goto("/");
    await expect(page.locator(CANVAS)).toHaveAttribute("data-running", "true");
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await expect(page.locator(CANVAS)).toHaveAttribute("data-running", "false");
  });

  test("la charge monte, la pluie se fige, puis elle retombe", async ({ page }) => {
    await rememberVisit(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Monter la charge" }).click();
    /* Sans carte graphique, la montée prend plus que ses trois secondes */
    const release = page.getByRole("button", { name: "Relâcher la pluie" });
    await expect(release).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
    await release.click();
    await expect(page.getByRole("button", { name: "Monter la charge" })).toHaveAttribute("aria-pressed", "false");
  });

  test("le nom reste un vrai titre sous sa version en miroir", async ({ page }) => {
    await rememberVisit(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/is-lit/);
    await expect(page.getByRole("heading", { level: 1, name: "JOH TANDOU" })).toBeVisible();
  });

  test("en mouvement réduit : image fixe, aucun canvas, tout le texte visible", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator(".charge__proof")).toContainText("Hardis");
    await expect(page.locator(CANVAS)).toHaveCount(0);
    await expect(page.locator("#hero").getByRole("link", { name: "Contacter Joh" })).toBeVisible();
    await expect(page.locator(".hero__tagline")).toBeVisible();
    await context.close();
  });
});

test.describe("Allumage", () => {
  test("joue à la première visite, laisse le nom lisible, puis ne revient pas", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/allumage/, { timeout: 15000 });
    /* Le texte tombe à 30 % de l'allumage ; la visite est retenue à la fin */
    await expect.poll(() => page.evaluate(() => localStorage.getItem("visited")), { timeout: 10000 }).toBe("true");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).not.toHaveClass(/allumage/, { timeout: 1000 });
  });
});

test.describe("Navigation", () => {
  test.beforeEach(({ page }) => rememberVisit(page));

  test("le plan s'ouvre, se ferme avec Échap et rend le focus", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Plan", exact: true });
    await trigger.click();
    const plan = page.getByRole("dialog");
    await expect(plan.getByRole("link")).toHaveCount(10);
    await page.keyboard.press("Escape");
    await expect(plan).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("le plan conduit au lieu choisi et la position suit", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Plan", exact: true }).click();
    await page.getByRole("dialog").getByRole("link", { name: /Missions/ }).click();
    await expect(page.locator(".nav__place")).toHaveText("Missions", { timeout: 10000 });
    await expect(page).toHaveURL(/#missions$/);
  });

  test("le contact reste accessible en bas de page", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator("header").getByRole("link", { name: "Contacter", exact: true })).toBeInViewport();
  });

  test("les commandes offrent une cible de 44 px", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("header");
    const controls = [
      header.getByRole("link", { name: /retour à l’accueil/ }),
      header.getByRole("button", { name: /Activer le son/ }),
      header.getByRole("button", { name: "Plan", exact: true }),
      header.getByRole("link", { name: "Contacter", exact: true }),
      page.locator("#hero").getByRole("button", { name: "Monter la charge" }),
    ];
    for (const control of controls) {
      const box = await control.boundingBox();
      expect(Math.round(box!.height)).toBeGreaterThanOrEqual(44);
      expect(Math.round(box!.width)).toBeGreaterThanOrEqual(44);
    }
  });

  test("un lien partagé arrive sur sa section", async ({ page }) => {
    await page.goto("/#missions");
    await expect(page.locator(".nav__place")).toHaveText("Missions", { timeout: 10000 });
  });
});
