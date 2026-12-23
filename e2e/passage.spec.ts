import { test, expect, type Page } from "@playwright/test";

/* ── Second trajet : équipe, outils, langues, intérêts ───────────────
   Il prend le relais du premier sans changer de canvas, et chacun de ses
   gestes marche à la souris, au clavier et au doigt. */

const isNarrow = (page: Page) => page.viewportSize()!.width < 900;

const goTo = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  await expect(page.locator('.passage canvas[data-scene="passage"]')).toHaveAttribute("data-running", "true", { timeout: 15000 });
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("visited", "true"));
});

test("un lien direct vers un lieu démarre sa scène, avec un seul canvas", async ({ page }) => {
  await goTo(page, "tech-arsenal");
  await expect(page.locator("canvas[data-scene]")).toHaveCount(1);
});

test("le relais entre les deux trajets garde la même image à la même place", async ({ page }) => {
  await page.goto("/");
  await page.locator(".passage").evaluate((passage) => {
    window.scrollBy({ top: passage.getBoundingClientRect().top, behavior: "instant" });
  });
  await page.waitForTimeout(400);
  const boxes = await page.evaluate(() => {
    const box = (element: Element) => {
      const { left, top, width } = element.getBoundingClientRect();
      return { left, top, width };
    };
    const first = [...document.querySelectorAll(".voyage:not(.relayed) [data-plate]")].at(-1)!;
    return { before: box(first), after: box(document.querySelector(".passage [data-plate]")!) };
  });
  for (const side of ["left", "top", "width"] as const) {
    expect(Math.abs(boxes.before[side] - boxes.after[side])).toBeLessThan(3);
  }
});

test("chaque outil mène à ses projets", async ({ page }) => {
  await goTo(page, "tech-arsenal");
  if (isNarrow(page)) {
    const row = page.locator(".tools__list dl > div").filter({ has: page.getByText("Supabase", { exact: true }) });
    await expect(row).toContainText("TopSeeker");
    await expect(page.locator(".board__tools")).toBeHidden();
    return;
  }
  await page.getByRole("button", { name: /^Supabase/ }).focus();
  await expect(page.locator(".board__readout")).toContainText("2");
  await expect(page.locator('.plug--project[data-state="lit"]')).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Supabase/ })).toHaveAttribute("aria-pressed", "true");
});

test("la balle renvoyée affiche un vrai temps de réaction", async ({ page }) => {
  await goTo(page, "interests");
  const rally = page.locator(".lens--rally");
  /* Le renvoi part de la page : le délai entre Playwright et un rendu logiciel
     dépasse parfois la durée du vol */
  await rally.evaluate((item) => {
    const frame = item.querySelector<HTMLElement>(".lens__frame")!;
    new MutationObserver((_, observer) => {
      if (frame.dataset.phase !== "flying") return;
      observer.disconnect();
      item.querySelector<HTMLButtonElement>(".button")!.click();
    }).observe(frame, { attributeFilter: ["data-phase"] });
  });
  await rally.getByRole("button").click();
  await expect(rally.getByRole("status")).toHaveText(/^\d+ millisecondes\. /, { timeout: 15000 });
});

test("la boucle ne joue qu'après un clic et s'arrête hors de l'écran", async ({ page }) => {
  await goTo(page, "interests");
  const loop = page.locator(".lens--loop");
  await expect(loop.locator('.pad[data-now="true"]')).toHaveCount(0);
  await loop.getByRole("button", { name: "Écouter la boucle" }).click();
  await expect(loop.getByRole("button", { name: "Arrêter la boucle" })).toBeVisible();
  await page.locator("#contact").evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  await expect(loop.locator('button[aria-pressed="false"]')).toHaveCount(1);
});

test("le viseur photo se déplace au clavier et ne sort pas de sa rue", async ({ page }) => {
  await goTo(page, "interests");
  const lens = page.locator('[data-lens="free"]');
  if (isNarrow(page)) {
    await expect(lens).toBeDisabled();
    return;
  }
  await lens.focus();
  await page.waitForTimeout(600);
  const start = (await lens.boundingBox())!;
  await page.keyboard.press("ArrowRight");
  expect((await lens.boundingBox())!.x).toBeGreaterThan(start.x + 10);
  for (let press = 0; press < 30; press++) await page.keyboard.press("Shift+ArrowRight");
  const end = (await lens.boundingBox())!;
  expect(end.x + end.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("mouvement réduit : tout le texte est là, sans canvas", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem("visited", "true"));
  await page.goto("/#human-protocols");
  for (const text of ["J’avance avec le collectif", "Chaque outil, et là où il a servi.", "La même phrase, trois langues.", "Ce qui nourrit mon regard."]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await expect(page.locator("canvas[data-scene]")).toHaveCount(0);
  await context.close();
});
