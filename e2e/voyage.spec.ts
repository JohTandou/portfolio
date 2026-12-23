import { test, expect, type Page } from "@playwright/test";

/* ── Trajet identité, expérience, missions ──────────────────────────
   Le décor suit la lecture, un dossier s'ouvre et se referme avec le
   clavier ou le bouton retour, et rien ne déborde. */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("visited", "true"));
});

const openLead = async (page: Page) => {
  await page.goto("/#missions");
  const button = page.getByRole("link", { name: "Ouvrir le dossier" });
  await button.scrollIntoViewIfNeeded();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.dossier")).toBeVisible();
};

test("le décor suit la lecture : un chiffre par mission", async ({ page }) => {
  await page.goto("/");
  for (const [id, value] of [["talan-sncf", "200+"], ["hardis-java", "64"]]) {
    await page.locator(`#experience-${id}`).evaluate((job) => {
      const isNarrow = matchMedia("(max-width: 899px), (max-aspect-ratio: 1/1)").matches;
      const { top, height } = job.getBoundingClientRect();
      window.scrollBy(0, isNarrow ? top - innerHeight * 0.44 : top + height / 2 - innerHeight * 0.55);
    });
    const shown = page.locator(".corridor__value").filter({ visible: true });
    await expect(shown).toHaveCount(1);
    await expect(shown).toHaveText(value);
  }
});

test("un dossier s'ouvre au clavier, se ferme avec Échap et rend le focus", async ({ page }) => {
  await openLead(page);
  await expect(page).toHaveURL(/#mission-topseeker$/);
  await expect(page.locator("dialog.dossier").getByRole("heading", { level: 2, name: "TopSeeker" })).toBeVisible();
  await page.waitForTimeout(1200);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.dossier")).toBeHidden();
  await expect(page.getByRole("link", { name: "Ouvrir le dossier" })).toBeFocused();
});

test("le bouton retour referme le dossier sans quitter la page", async ({ page }) => {
  await openLead(page);
  await page.waitForTimeout(1200);
  await page.goBack();
  await expect(page.locator("dialog.dossier")).toBeHidden();
  await expect(page.locator("#missions")).toBeInViewport();
});

test("le lien d'un dossier l'ouvre directement", async ({ page }) => {
  await page.goto("/#mission-zero-waste");
  await expect(page.locator("dialog.dossier").getByRole("heading", { level: 2, name: "UseFood" })).toBeVisible();
});

test("le décor reste en place sous un dossier ouvert", async ({ page }) => {
  await openLead(page);
  const top = await page.locator(".voyage:not(.relayed) .voyage__frame").evaluate((frame) => frame.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(2);
});

test("un lien partagé arrive sur son lieu et y reste quand les scènes démarrent", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("visited", "true"));
  await page.goto("/#identity");
  await expect(page.locator('.voyage canvas[data-scene="voyage"]')).toBeAttached({ timeout: 15000 });
  /* La scène du hero prête, son bouton remplace une phrase : rien ne doit descendre */
  await expect(page.locator(".charge__button")).toBeAttached({ timeout: 15000 });
  await page.waitForTimeout(500);
  const top = await page.locator("#identity").evaluate((section) => section.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(3);
});

test("le plan de la mission lue est projeté devant le décor", async ({ page }) => {
  await page.goto("/#missions");
  const plan = page.locator(".projector");
  await expect(plan).toHaveCSS("clip-path", /^inset\(0(%|px)?( 0(%|px)){0,3}\)$/, { timeout: 15000 });
  /* Rien ne le recouvre : ses schémas laissent passer le curseur, on le rend donc touchable */
  const isInFront = await plan.evaluate((element) => {
    element.style.pointerEvents = "auto";
    const { left, top, width, height } = element.getBoundingClientRect();
    const hit = document.elementsFromPoint(left + width / 2, top + height * 0.6);
    const frame = document.querySelector(".voyage__frame")!;
    const front = hit.findIndex((node) => element.contains(node));
    const back = hit.findIndex((node) => frame.contains(node));
    return front >= 0 && (back < 0 || front < back);
  });
  expect(isInFront).toBe(true);
});
