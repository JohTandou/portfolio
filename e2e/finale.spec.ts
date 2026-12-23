import { test, expect, type Page } from "@playwright/test";

/* ── Dernier trajet : objectifs, contact, pied de page, et la 404 ────
   L'API de contact est toujours simulée : aucun message ne part. */

const isNarrow = (page: Page) => page.viewportSize()!.width < 900;

const goTo = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  await expect(page.locator('.finale canvas[data-scene="finale"]')).toHaveAttribute("data-running", "true", { timeout: 15000 });
};

async function fillForm(page: Page) {
  await page.getByLabel("Votre nom").fill("Camille Dupont");
  await page.getByLabel("Votre email").fill("camille@exemple.com");
  await page.getByLabel("Le sujet").fill("Refonte d’un outil métier");
  await page.getByLabel("Votre message").fill("Notre outil interne tombe dès que dix personnes s’en servent.");
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("visited", "true"));
});

test("le relais entre les intérêts et la passerelle garde la même image à la même place", async ({ page }) => {
  await page.goto("/");
  await page.locator(".finale").evaluate((finale) => {
    window.scrollBy({ top: finale.getBoundingClientRect().top, behavior: "instant" });
  });
  await page.waitForTimeout(400);
  const boxes = await page.evaluate(() => {
    const box = (element: Element) => {
      const { left, top, width } = element.getBoundingClientRect();
      return { left, top, width };
    };
    return {
      before: box([...document.querySelectorAll(".passage [data-plate]")].at(-1)!),
      after: box(document.querySelector(".finale [data-plate]")!),
    };
  });
  for (const side of ["left", "top", "width"] as const) {
    expect(Math.abs(boxes.before[side] - boxes.after[side])).toBeLessThan(3);
  }
});

test("la mise au point se règle au clavier et mène à son échéance", async ({ page }) => {
  await goTo(page, "roadmap");
  const farthest = page.locator('[data-horizon="long"]');
  if (isNarrow(page)) {
    await expect(page.locator(".horizons__ring")).toBeHidden();
    await farthest.scrollIntoViewIfNeeded();
    await expect(farthest).toBeVisible();
    return;
  }
  const stop = page.getByRole("button", { name: "Plus loin" });
  await page.getByRole("button", { name: "Ensuite" }).focus();
  await page.keyboard.press("Tab");
  await expect(stop).toBeFocused();
  await expect(farthest).toHaveAttribute("data-sharp", "");
  await page.keyboard.press("Enter");
  await expect(stop).toHaveAttribute("aria-current", "true");
  await expect(farthest).toHaveCSS("opacity", "1");
});

test("un message complet part et la pluie s'arrête", async ({ page }) => {
  let received: Record<string, string> | undefined;
  await page.route("**/api/contact", async (route) => {
    received = route.request().postDataJSON();
    await route.fulfill({ json: { success: true } });
  });
  await goTo(page, "contact");
  await fillForm(page);
  await expect(page.getByText("L’abri est complet.")).toBeVisible();
  await page.getByRole("button", { name: "Transmettre à Joh" }).click();
  await expect(page.getByRole("heading", { name: "La pluie s’arrête." })).toBeFocused();
  await expect(page.getByRole("heading", { name: "La pluie s’arrête." })).toBeInViewport();
  expect(received).toMatchObject({ nom: "Camille Dupont", email: "camille@exemple.com" });
});

test("un envoi incomplet mène au champ à corriger", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/contact", (route) => { calls += 1; return route.abort(); });
  await goTo(page, "contact");
  await page.getByLabel("Votre nom").fill("Camille Dupont");
  await page.getByRole("button", { name: "Transmettre à Joh" }).click();
  await expect(page.getByLabel("Votre email")).toBeFocused();
  await expect(page.getByLabel("Votre email")).toHaveAttribute("aria-invalid", "true");
  expect(calls).toBe(0);
});

test("un échec s'explique et ne perd pas le texte", async ({ page }) => {
  await page.route("**/api/contact", (route) => route.fulfill({ status: 429, json: { success: false } }));
  await goTo(page, "contact");
  await fillForm(page);
  await page.getByRole("button", { name: "Transmettre à Joh" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "quart d’heure" })).toBeVisible();
  await expect(page.getByLabel("Votre message")).toHaveValue(/dix personnes/);
});

test("mouvement réduit : tout le texte est là, sans canvas", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("visited", "true"));
  await page.goto("/#roadmap");
  for (const id of ["now", "mid", "long"]) await expect(page.locator(`[data-horizon="${id}"]`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dites-moi ce qui doit tenir." })).toBeVisible();
  await expect(page.locator("canvas[data-scene]")).toHaveCount(0);
  await context.close();
});

test.describe("404", () => {
  test("répond 404, dit où l'on est et ne prétend à aucun lieu", async ({ page }) => {
    const response = await page.goto("/introuvable");
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle(/Secteur non trouvé/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Secteur non trouvé.");
    await expect(page.getByText("Hors du plan").first()).toBeVisible();
  });

  test("rallumer ramène à l'accueil, au clavier aussi", async ({ page }) => {
    await page.goto("/introuvable");
    await page.getByRole("link", { name: "Rallumer et revenir" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "JOH TANDOU" })).toBeVisible({ timeout: 15000 });
    expect(new URL(page.url()).pathname).toBe("/");
  });

  test("le bouton de contact marche encore", async ({ page }) => {
    await page.goto("/introuvable");
    await page.getByRole("link", { name: /Contacter/ }).first().click();
    await expect(page.getByRole("heading", { name: "Dites-moi ce qui doit tenir." })).toBeInViewport({ timeout: 15000 });
  });
});
