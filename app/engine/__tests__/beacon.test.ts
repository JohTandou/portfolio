import { gsap } from "gsap";
import { afterEach, describe, expect, it } from "vitest";
import { lightTiers, rearm, resetBeacon, TIERS, transmit } from "@/engine/beacon";
import { finale } from "@/engine/journey";

/** Mène toutes les animations en cours à leur dernière image. */
const finish = () => gsap.globalTimeline.getChildren(true, true, true).forEach((tween) => tween.totalProgress(1));

afterEach(resetBeacon);

describe("l'antenne du contact", () => {
  it("allume les seuls étages dont le champ est valide", () => {
    lightTiers([true, false, true, false]);
    finish();
    expect([...finale.power]).toEqual([1, 0, 1, 0]);
  });

  it("agrandit l'abri à chaque réponse", () => {
    const reaches = TIERS.map((_, count) => {
      lightTiers(TIERS.map((__, index) => index <= count));
      finish();
      return finale.reach;
    });
    expect(reaches).toEqual([...reaches].sort((a, b) => a - b));
    expect(new Set(reaches).size).toBe(4);
  });

  it("à l'envoi, le faisceau part et l'abri couvre toute la ville", () => {
    lightTiers([true, true, true, true]);
    finish();
    const complete = finale.reach;
    transmit();
    finish();
    expect(finale.beam).toBe(1);
    expect(finale.reach).toBeGreaterThan(complete * 4);
  });

  it("un nouveau message éteint tout", () => {
    transmit();
    finish();
    rearm();
    finish();
    expect([finale.beam, finale.reach, ...finale.power]).toEqual([0, 0, 0, 0, 0, 0]);
  });
});
