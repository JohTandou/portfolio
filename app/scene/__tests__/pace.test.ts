import { describe, expect, it } from "vitest";
import { createPace, type Quality, type Verdict } from "../pace";

/** Fait tourner la scène `seconds` secondes ; `cost` donne la durée d'une image. */
function run(cost: (quality: Quality) => number, seconds = 20) {
  const pace = createPace(2);
  let quality: Quality = { density: 2, budget: 1 };
  let changes = 0;
  let last: Verdict = null;
  for (let elapsed = 0; elapsed < seconds * 1000; ) {
    const frame = cost(quality);
    elapsed += frame;
    const verdict = pace(frame);
    if (!verdict) continue;
    last = verdict;
    if (verdict === "hopeless") break;
    changes += 1;
    quality = verdict;
  }
  return { quality, changes, last };
}

describe("createPace", () => {
  it("ne touche à rien quand la scène est fluide", () => {
    expect(run(() => 16.7).changes).toBe(0);
  });

  it("baisse la densité jusqu'à retrouver la fluidité", () => {
    const { quality } = run(({ density }) => Math.max(16.7, 11 * density * density));
    expect(quality.density).toBeLessThan(2);
    expect(quality.budget).toBe(1);
  });

  it("rend toute sa qualité à un appareil plafonné à 30 images par seconde", () => {
    const { quality, changes } = run(() => 33.3);
    expect(quality).toEqual({ density: 2, budget: 1 });
    /* Un essai par levier, un retour, puis plus rien : pas d'oscillation visible */
    expect(changes).toBe(3);
  });

  it("retire des gouttes, pas de la netteté, quand ce sont elles qui coûtent", () => {
    const { quality, last } = run(({ budget }) => Math.max(16.7, 260 * budget));
    expect(last).not.toBe("hopeless");
    expect(quality.density).toBe(2);
    expect(quality.budget).toBeLessThan(0.2);
  });

  it("abandonne quand rien n'aide et que l'image est trop lente", () => {
    expect(run(() => 200).last).toBe("hopeless");
  });

  it("tente la qualité plancher avant d'abandonner, si un pic a faussé les essais", () => {
    let frames = 0;
    /* Quinze images bloquées par la machine, puis le vrai coût des gouttes */
    const { last, quality } = run(({ budget }) => (++frames <= 15 ? 200 : Math.max(16.7, 260 * budget)));
    expect(last).not.toBe("hopeless");
    expect(quality.budget).toBeLessThan(0.2);
  });

  it("ignore un retour d'onglet", () => {
    const pace = createPace(2);
    for (let i = 0; i < 20; i++) expect(pace(5000)).toBeNull();
  });
});
